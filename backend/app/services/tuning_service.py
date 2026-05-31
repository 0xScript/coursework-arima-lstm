import time
import warnings
import numpy as np
from statsmodels.tsa.stattools import adfuller, acf
from statsmodels.tsa.arima.model import ARIMA

ARIMA_MAX_P = 5
ARIMA_MAX_Q = 3
ARIMA_MAX_D = 2
TUNE_SUBSAMPLE = 3000


def _choose_d(series: np.ndarray, alpha: float = 0.05, max_d: int = ARIMA_MAX_D) -> int:
    data = series.astype(float)
    for d in range(max_d + 1):
        x = np.diff(data, n=d) if d > 0 else data
        if len(x) < 20:
            return d
        try:
            pvalue = adfuller(x, autolag="AIC")[1]
        except Exception:
            return d
        if pvalue < alpha:
            return d
    return max_d


def _grid_search_arima(series: np.ndarray, d: int,
                       max_p: int = ARIMA_MAX_P, max_q: int = ARIMA_MAX_Q) -> tuple[int, int, int]:
    data = series.astype(float)
    if len(data) > TUNE_SUBSAMPLE:
        data = data[-TUNE_SUBSAMPLE:]

    best = {"order": (1, d, 0), "aic": np.inf}
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        for p in range(max_p + 1):
            for q in range(max_q + 1):
                if p == 0 and q == 0:
                    continue
                try:
                    res = ARIMA(data, order=(p, d, q)).fit(method_kwargs={"warn_convergence": False})
                    if np.isfinite(res.aic) and res.aic < best["aic"]:
                        best = {"order": (p, d, q), "aic": float(res.aic)}
                except Exception:
                    continue
    return best["order"]


def _detect_seasonal_period(series: np.ndarray, min_lag: int = 12, max_lag: int = 168) -> int:
    data = series.astype(float)
    if len(data) > 10000:
        data = data[-10000:]
    nlags = min(max_lag, len(data) // 3)
    try:
        vals = acf(data, nlags=nlags, fft=True)
    except Exception:
        return 48

    candidates = [p for p in (168, 48, 24, 12, 7) if p <= nlags]
    for p in candidates:
        if vals[p] > 0.3:
            return p

    for i in range(min_lag, len(vals) - 1):
        if vals[i] > vals[i - 1] and vals[i] > vals[i + 1] and vals[i] > 0.25:
            return int(i)
    return 48


def _recommend_split(n: int) -> tuple[float, float]:
    if n < 500:
        return 0.1, 0.1
    if n < 2000:
        return 0.1, 0.15
    return 0.15, 0.15


def recommend(series: np.ndarray) -> dict:
    t0 = time.perf_counter()
    n = len(series)

    d = _choose_d(series)
    p, d_final, q = _grid_search_arima(series, d=d)

    seq_len = _detect_seasonal_period(series)
    val_size, test_size = _recommend_split(n)

    elapsed = round(time.perf_counter() - t0, 2)
    return {
        "arima": {"p": p, "d": d_final, "q": q},
        "lstm": {
            "units": 50,
            "epochs": 50,
            "batch_size": 32,
            "sequence_length": seq_len,
            "learning_rate": 0.001,
        },
        "split": {"val_size": val_size, "test_size": test_size},
        "elapsed_seconds": elapsed,
    }
