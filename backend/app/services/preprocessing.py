import pandas as pd
import numpy as np
from app.config import DATA_DIR
import os


def load_dataset(filename: str) -> pd.DataFrame:
    filepath = os.path.join(DATA_DIR, filename)
    df = pd.read_csv(filepath, parse_dates=["Datetime"])
    df.set_index("Datetime", inplace=True)
    df.sort_index(inplace=True)
    return df


def clean_data(df: pd.DataFrame) -> pd.DataFrame:
    df = df.drop_duplicates()
    df = df[~df.index.duplicated(keep="first")]
    df = df.ffill()
    df = df.dropna()
    return df


def split_train_val_test(
    data: np.ndarray, val_size: float = 0.15, test_size: float = 0.15
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    n = len(data)
    test_n = int(n * test_size)
    val_n = int(n * val_size)
    train_n = n - val_n - test_n
    train = data[:train_n]
    val = data[train_n : train_n + val_n]
    test = data[train_n + val_n :]
    return train, val, test


def create_sequences(data: np.ndarray, seq_length: int) -> tuple[np.ndarray, np.ndarray]:
    X, y = [], []
    for i in range(len(data) - seq_length):
        X.append(data[i : i + seq_length])
        y.append(data[i + seq_length])
    return np.array(X), np.array(y)
