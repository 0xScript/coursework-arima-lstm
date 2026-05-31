import numpy as np
from sklearn.preprocessing import MinMaxScaler

import os
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense
from tensorflow.keras.optimizers import Adam


def build_lstm(seq_length: int, units: int, lr: float) -> Sequential:
    model = Sequential([
        LSTM(units, input_shape=(seq_length, 1)),
        Dense(1),
    ])
    model.compile(optimizer=Adam(learning_rate=lr), loss="mse")
    return model


def predict_lstm(
    model: Sequential,
    X_test: np.ndarray,
    scaler: MinMaxScaler,
) -> np.ndarray:
    predictions_scaled = model.predict(X_test, verbose=0)
    predictions = scaler.inverse_transform(predictions_scaled)
    return predictions.flatten()
