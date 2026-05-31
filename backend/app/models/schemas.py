from pydantic import BaseModel, Field, model_validator
from typing import Any, Literal

from app.config import (
    ARIMA_P, ARIMA_D, ARIMA_Q,
    LSTM_UNITS, LSTM_EPOCHS, LSTM_BATCH_SIZE, LSTM_SEQ_LENGTH, LSTM_LEARNING_RATE,
    DEFAULT_VAL_SIZE, DEFAULT_TEST_SIZE,
)


class DatasetInfo(BaseModel):
    filename: str
    rows: int
    columns: int
    date_range: str
    column_names: list[str]


class PreviewResponse(BaseModel):
    first_rows: list[dict]
    stats: dict


class ArimaParams(BaseModel):
    p: int = Field(default=ARIMA_P, ge=0, le=20)
    d: int = Field(default=ARIMA_D, ge=0, le=3)
    q: int = Field(default=ARIMA_Q, ge=0, le=20)
    val_size: float = Field(default=DEFAULT_VAL_SIZE, ge=0.05, le=0.5)
    test_size: float = Field(default=DEFAULT_TEST_SIZE, ge=0.05, le=0.5)


class LstmParams(BaseModel):
    units: int = Field(default=LSTM_UNITS, ge=1, le=1024)
    epochs: int = Field(default=LSTM_EPOCHS, ge=1, le=500)
    batch_size: int = Field(default=LSTM_BATCH_SIZE, ge=1, le=2048)
    sequence_length: int = Field(default=LSTM_SEQ_LENGTH, ge=1, le=720)
    learning_rate: float = Field(default=LSTM_LEARNING_RATE, gt=0, le=1)
    val_size: float = Field(default=DEFAULT_VAL_SIZE, ge=0.05, le=0.5)
    test_size: float = Field(default=DEFAULT_TEST_SIZE, ge=0.05, le=0.5)


class TrainRequest(BaseModel):
    model_type: Literal["arima", "lstm"]
    dataset: str = "energy_consumption.csv"
    target_column: str
    params: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def _validate_params(self) -> "TrainRequest":
        schema = ArimaParams if self.model_type == "arima" else LstmParams
        self.params = schema(**self.params).model_dump()
        return self
