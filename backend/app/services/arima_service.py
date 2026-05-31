import numpy as np
from statsmodels.tsa.arima.model import ARIMA


def train_arima(train_data: np.ndarray, order: tuple[int, int, int]):
    model = ARIMA(train_data, order=order)
    fitted = model.fit()
    return fitted


def predict_arima_iter(model, n_steps: int, actuals: np.ndarray):
    current = model
    for i in range(n_steps):
        yield float(np.asarray(current.forecast(steps=1))[0])
        current = current.append([actuals[i]], refit=False)


def predict_arima(model, n_steps: int, actuals: np.ndarray) -> np.ndarray:
    return np.asarray(list(predict_arima_iter(model, n_steps, actuals)))
