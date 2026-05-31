from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import data, models

app = FastAPI(title="Time Series Forecasting API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(data.router)
app.include_router(models.router)


@app.get("/")
def health_check():
    return {"status": "ok"}
