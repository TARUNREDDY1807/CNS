from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.database.session import Base, engine
from app.api import (
    auth, dashboard, datasets, network, threats, anomalies,
    risk, encryption, investigations, audit, reports, models,
    policies, users
)
from app.ml.random_forest.rf_classifier import rf_classifier
from app.ml.isolation_forest.if_detector import if_detector

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure DB tables exist and load ML models
    Base.metadata.create_all(bind=engine)
    rf_classifier.load_model()
    if_detector.load_model()
    yield
    # Shutdown

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="CipherShield AI – AI-Driven Cyber Threat Detection Using Random Forest & Isolation Forest with AES-256-GCM Adaptive Encryption",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API Routers under /api
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(dashboard.router, prefix=settings.API_V1_STR)
app.include_router(datasets.router, prefix=settings.API_V1_STR)
app.include_router(network.router, prefix=settings.API_V1_STR)
app.include_router(threats.router, prefix=settings.API_V1_STR)
app.include_router(anomalies.router, prefix=settings.API_V1_STR)
app.include_router(risk.router, prefix=settings.API_V1_STR)
app.include_router(encryption.router, prefix=settings.API_V1_STR)
app.include_router(investigations.router, prefix=settings.API_V1_STR)
app.include_router(audit.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(models.router, prefix=settings.API_V1_STR)
app.include_router(policies.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "CipherShield AI API",
        "version": "1.0.0"
    }
