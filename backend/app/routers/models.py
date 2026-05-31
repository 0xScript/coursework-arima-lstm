import json
import logging
import os
import time
import numpy as np
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from app.models.schemas import TrainRequest
from sklearn.preprocessing import MinMaxScaler
from app.services.preprocessing import (
    load_dataset, clean_data, create_sequences, split_train_val_test,
)
from app.services.arima_service import train_arima, predict_arima_iter
from app.services.lstm_service import build_lstm, predict_lstm
from app.services.metrics_service import calculate_metrics

router = APIRouter(prefix="/api/models", tags=["models"])
logger = logging.getLogger(__name__)


def _to_python(val):
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        return float(val)
    if isinstance(val, np.ndarray):
        return [_to_python(v) for v in val]
    return val


def _sse(data: dict) -> str:
    return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"


def _train_generator(request: TrainRequest):
    dataset = os.path.basename(request.dataset) if request.dataset else "energy_consumption.csv"
    try:
        df = load_dataset(dataset)
        df = clean_data(df)
    except FileNotFoundError:
        yield _sse({"type": "error", "detail": f"Dataset '{dataset}' not found"})
        return

    if request.target_column not in df.columns:
        yield _sse({"type": "error", "detail": f"Column '{request.target_column}' not found"})
        return

    series = df[request.target_column].values
    dates = df.index
    params = request.params
    val_size = float(params["val_size"])
    test_size = float(params["test_size"])

    if request.model_type == "arima":
        p = int(params["p"])
        d = int(params["d"])
        q = int(params["q"])

        train_arr, val_arr, test_arr = split_train_val_test(series, val_size, test_size)
        fit_data = np.concatenate([train_arr, val_arr])
        split_idx = len(fit_data)

        yield _sse({"type": "progress", "message": "Обучение ARIMA...", "epoch": 0, "total_epochs": 1})
        fit_start = time.perf_counter()
        model = train_arima(fit_data, order=(p, d, q))
        train_time = round(time.perf_counter() - fit_start, 2)

        n_steps = len(test_arr)
        progress_every = max(1, n_steps // 20)
        preds = []
        roll_start = time.perf_counter()
        for i, pred in enumerate(predict_arima_iter(model, n_steps, test_arr)):
            preds.append(pred)
            if (i + 1) % progress_every == 0 or (i + 1) == n_steps:
                elapsed = time.perf_counter() - roll_start
                remaining = elapsed / (i + 1) * (n_steps - (i + 1))
                yield _sse({
                    "type": "progress",
                    "label": "Шаг",
                    "epoch": i + 1,
                    "total_epochs": n_steps,
                    "elapsed_seconds": round(elapsed, 1),
                    "remaining_seconds": round(remaining, 1),
                })
        predictions = np.asarray(preds)
        actual = test_arr
        predicted = predictions
        test_dates = dates[split_idx:]
        logger.info("ARIMA trained: N_train=%d N_val=%d N_test=%d train_time=%.2fs",
                    len(train_arr), len(val_arr), len(test_arr), train_time)

    elif request.model_type == "lstm":
        units = int(params["units"])
        epochs = int(params["epochs"])
        batch_size = int(params["batch_size"])
        seq_length = int(params["sequence_length"])
        lr = float(params["learning_rate"])

        start_time = time.perf_counter()

        import tensorflow as tf
        tf.keras.utils.set_random_seed(42)

        train_raw, val_raw, test_raw = split_train_val_test(series, val_size, test_size)
        scaler = MinMaxScaler(feature_range=(0, 1))
        train_scaled = scaler.fit_transform(train_raw.reshape(-1, 1)).flatten()
        val_scaled = scaler.transform(val_raw.reshape(-1, 1)).flatten()
        test_scaled = scaler.transform(test_raw.reshape(-1, 1)).flatten()

        X_train, y_train = create_sequences(train_scaled, seq_length)
        X_val, y_val = create_sequences(val_scaled, seq_length)
        test_context = np.concatenate([train_scaled, val_scaled])[-seq_length:]
        X_test, y_test = create_sequences(np.concatenate([test_context, test_scaled]), seq_length)

        if len(X_train) < 1 or len(X_val) < 1 or len(X_test) < 1:
            yield _sse({"type": "error", "detail": "Not enough data for seq_length"})
            return

        X_train = X_train.reshape(-1, seq_length, 1)
        X_val = X_val.reshape(-1, seq_length, 1)
        X_test = X_test.reshape(-1, seq_length, 1)

        model = build_lstm(seq_length, units, lr)

        fit_start = time.perf_counter()
        epoch_times = []
        for epoch in range(1, epochs + 1):
            epoch_start = time.perf_counter()
            model.fit(X_train, y_train, epochs=1, batch_size=batch_size,
                      validation_data=(X_val, y_val), verbose=0)
            epoch_dur = time.perf_counter() - epoch_start
            epoch_times.append(epoch_dur)

            avg_epoch = sum(epoch_times) / len(epoch_times)
            remaining = avg_epoch * (epochs - epoch)

            yield _sse({
                "type": "progress",
                "epoch": epoch,
                "total_epochs": epochs,
                "epoch_time": round(epoch_dur, 1),
                "remaining_seconds": round(remaining, 1),
                "elapsed_seconds": round(time.perf_counter() - start_time, 1),
            })
        train_time = round(time.perf_counter() - fit_start, 2)

        predicted = predict_lstm(model, X_test, scaler)
        actual = scaler.inverse_transform(y_test.reshape(-1, 1)).flatten()
        test_start_idx = len(train_raw) + len(val_raw)
        test_dates = dates[test_start_idx : test_start_idx + len(actual)]
        logger.info("LSTM trained: N_train=%d N_val=%d N_test=%d train_time=%.2fs",
                    len(train_raw), len(val_raw), len(test_raw), train_time)
    else:
        yield _sse({"type": "error", "detail": "Invalid model type"})
        return

    metrics = calculate_metrics(actual, predicted)

    dates_list = [str(d) for d in test_dates]
    actual_list = [_to_python(v) for v in actual]
    predicted_list = [_to_python(v) for v in predicted]

    result = {
        "model_type": request.model_type,
        "metrics": metrics,
        "train_time": train_time,
        "dates": dates_list,
        "actual": actual_list,
        "predicted": predicted_list,
    }
    yield _sse({"type": "result", **result})


@router.post("/train")
def train_model(request: TrainRequest):
    return StreamingResponse(
        _train_generator(request),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
