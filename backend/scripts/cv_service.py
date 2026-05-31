import numpy as np
from sklearn.model_selection import TimeSeriesSplit
from sklearn.preprocessing import MinMaxScaler

from app.services.arima_service import train_arima, predict_arima
from app.services.lstm_service import build_lstm, predict_lstm
from app.services.preprocessing import create_sequences
from app.services.metrics_service import calculate_metrics


def _aggregate(folds: list[dict]) -> dict:
    keys = ("rmse", "mae", "r2")
    out = {}
    for k in keys:
        all_folds = [None if f[k] is None else float(f[k]) for f in folds]
        vals = [v for v in all_folds if v is not None]
        if not vals:
            out[k] = {"mean": None, "std": None, "folds": all_folds}
        else:
            out[k] = {
                "mean": float(np.mean(vals)),
                "std": float(np.std(vals)),
                "folds": all_folds,
            }
    return out


def cross_validate_arima(series: np.ndarray, order: tuple, n_splits: int = 5) -> dict:
    np.random.seed(42)
    tscv = TimeSeriesSplit(n_splits=n_splits)
    fold_metrics = []
    for fold_idx, (train_idx, val_idx) in enumerate(tscv.split(series), start=1):
        train = series[train_idx]
        val = series[val_idx]
        try:
            model = train_arima(train, order=order)
            preds = predict_arima(model, n_steps=len(val), actuals=val)
            m = calculate_metrics(val, preds)
        except Exception as e:
            print(f"[ARIMA CV] fold {fold_idx} failed: {e}")
            m = {"rmse": None, "mae": None, "r2": None}
        print(f"[ARIMA CV] fold {fold_idx}: {m}")
        fold_metrics.append(m)
    return _aggregate(fold_metrics)


def cross_validate_lstm(
    series: np.ndarray,
    seq_length: int,
    units: int,
    epochs: int = 20,
    batch_size: int = 32,
    lr: float = 0.001,
    n_splits: int = 5,
) -> dict:
    import tensorflow as tf
    np.random.seed(42)
    tf.random.set_seed(42)

    tscv = TimeSeriesSplit(n_splits=n_splits)
    fold_metrics = []
    for fold_idx, (train_idx, val_idx) in enumerate(tscv.split(series), start=1):
        train_raw = series[train_idx]
        val_raw = series[val_idx]

        scaler = MinMaxScaler(feature_range=(0, 1))
        train_scaled = scaler.fit_transform(train_raw.reshape(-1, 1)).flatten()
        val_scaled = scaler.transform(val_raw.reshape(-1, 1)).flatten()

        X_train, y_train = create_sequences(train_scaled, seq_length)
        X_val, y_val = create_sequences(val_scaled, seq_length)
        if len(X_train) < 1 or len(X_val) < 1:
            print(f"[LSTM CV] fold {fold_idx}: skipped (not enough data)")
            continue
        X_train = X_train.reshape(-1, seq_length, 1)
        X_val = X_val.reshape(-1, seq_length, 1)

        model = build_lstm(seq_length, units, lr)
        model.fit(X_train, y_train, epochs=epochs, batch_size=batch_size, verbose=0)

        preds = predict_lstm(model, X_val, scaler)
        actual = scaler.inverse_transform(y_val.reshape(-1, 1)).flatten()
        m = calculate_metrics(actual, preds)
        print(f"[LSTM CV] fold {fold_idx}: {m}")
        fold_metrics.append(m)
    return _aggregate(fold_metrics)
