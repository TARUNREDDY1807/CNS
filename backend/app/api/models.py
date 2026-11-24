import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import ModelVersion, User
from app.ml.random_forest.rf_classifier import rf_classifier
from app.ml.isolation_forest.if_detector import if_detector
from app.security.auth import get_current_user

router = APIRouter(prefix="/models", tags=["Model Performance & Evaluation"])

@router.get("/status")
def get_models_status(current_user: User = Depends(get_current_user)):
    """Returns the operational status and serialization state of ML models."""
    rf_ready = rf_classifier.is_loaded or rf_classifier.load_model()
    if_ready = if_detector.is_loaded or if_detector.load_model()

    return {
        "random_forest_ready": rf_ready,
        "isolation_forest_ready": if_ready,
        "rf_version": "v1.0",
        "if_version": "v1.0",
        "classes": rf_classifier.classes_ if rf_ready else []
    }

@router.get("/metrics")
def get_models_metrics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Returns authentic empirical evaluation metrics:
    - Random Forest: accuracy, precision, recall, f1-score, confusion matrix, classification report
    - Isolation Forest: total records, anomaly percentage, contamination, decision threshold
    """
    rf_classifier.load_model()
    if_detector.load_model()

    return {
        "random_forest": rf_classifier.metrics,
        "isolation_forest": if_detector.metrics
    }
