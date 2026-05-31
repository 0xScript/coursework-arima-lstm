from typing import Optional
import numpy as np
from sklearn.metrics import mean_squared_error, mean_absolute_error, r2_score


def _json_safe(x: float) -> Optional[float]:
    return round(float(x), 4) if np.isfinite(x) else None


def calculate_metrics(actual: np.ndarray, predicted: np.ndarray) -> dict:
    rmse = np.sqrt(mean_squared_error(actual, predicted))
    mae = mean_absolute_error(actual, predicted)
    r2 = r2_score(actual, predicted)
    return {"rmse": _json_safe(rmse), "mae": _json_safe(mae), "r2": _json_safe(r2)}
