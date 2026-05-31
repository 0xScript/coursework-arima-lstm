import asyncio
import logging
import os
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.config import DATA_DIR
from app.models.schemas import DatasetInfo, PreviewResponse
from app.services.preprocessing import load_dataset, clean_data
from app.services.tuning_service import recommend

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/data", tags=["data"])


def _safe_filename(filename: str) -> str:
    name = os.path.basename(filename)
    if not name or name.startswith("."):
        raise HTTPException(status_code=400, detail="Invalid filename")
    return name


@router.get("/datasets", response_model=list[DatasetInfo])
def list_datasets():
    datasets = []
    for f in os.listdir(DATA_DIR):
        if not f.endswith(".csv"):
            continue
        try:
            df = load_dataset(f)
            df = clean_data(df)
            datasets.append(
                DatasetInfo(
                    filename=f,
                    rows=len(df),
                    columns=len(df.columns),
                    date_range=f"{df.index.min()} — {df.index.max()}",
                    column_names=list(df.columns),
                )
            )
        except Exception as e:
            logger.warning("Skipping dataset %r: %s: %s", f, type(e).__name__, e)
            continue
    return datasets


@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    if not file.filename or not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")
    safe_name = _safe_filename(file.filename)
    filepath = os.path.join(DATA_DIR, safe_name)
    if os.path.exists(filepath):
        raise HTTPException(
            status_code=409,
            detail=f"Файл '{safe_name}' уже существует. Переименуйте файл перед загрузкой.",
        )
    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)
    try:
        df = load_dataset(safe_name)
        df = clean_data(df)
        if df.select_dtypes(include=["number"]).shape[1] == 0:
            raise ValueError("В файле нет числовых колонок для прогноза")
        if len(df) < 100:
            raise ValueError(f"Слишком мало строк после очистки: {len(df)} (нужно ≥ 100)")
    except Exception as e:
        os.remove(filepath)
        msg = str(e)
        if "Datetime" in msg and "parse_dates" in msg:
            detail = "CSV должен содержать колонку 'Datetime' (см. курсовая, Таблица 1.1)."
        else:
            detail = f"Не удалось распарсить CSV: {msg}"
        raise HTTPException(status_code=400, detail=detail) from e
    return {"filename": safe_name, "message": "File uploaded successfully"}


@router.get("/preview/{filename}", response_model=PreviewResponse)
def preview_dataset(filename: str, n_rows: int = 10):
    safe_name = _safe_filename(filename)
    try:
        df = load_dataset(safe_name)
        df = clean_data(df)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Dataset not found")

    df_preview = df.head(n_rows).reset_index()
    df_preview["Datetime"] = df_preview["Datetime"].astype(str)
    first_rows = df_preview.to_dict(orient="records")

    stats_df = df.describe()
    stats = {
        col: {str(k): float(v) for k, v in stats_df[col].items()}
        for col in stats_df.columns
    }

    return PreviewResponse(first_rows=first_rows, stats=stats)


@router.get("/columns/{filename}")
def get_columns(filename: str):
    safe_name = _safe_filename(filename)
    try:
        df = load_dataset(safe_name)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Dataset not found")
    numeric_cols = list(df.select_dtypes(include=["number"]).columns)
    return {"columns": numeric_cols}


@router.get("/recommend/{filename}")
async def recommend_params(filename: str, column: str):
    safe_name = _safe_filename(filename)
    try:
        df = load_dataset(safe_name)
        df = clean_data(df)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if column not in df.columns:
        raise HTTPException(status_code=400, detail=f"Column '{column}' not found")
    series = df[column].values
    return await asyncio.to_thread(recommend, series)
