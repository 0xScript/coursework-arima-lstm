import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")

ARIMA_P = 5
ARIMA_D = 1
ARIMA_Q = 0

LSTM_UNITS = 50
LSTM_EPOCHS = 50
LSTM_BATCH_SIZE = 32
LSTM_SEQ_LENGTH = 60
LSTM_LEARNING_RATE = 0.001

DEFAULT_VAL_SIZE = 0.15
DEFAULT_TEST_SIZE = 0.15
