from typing import Dict, Any
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import get_db
from app.models.all_models import RiskAssessment, RiskCategory, User
from app.services.risk_engine import risk_engine
from app.security.auth import get_current_user

router = APIRouter(prefix="/risk", tags=["Risk Assessment"])

@router.get("/distribution")
def get_risk_distribution(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Returns risk distribution statistics across LOW, MODERATE, HIGH, and CRITICAL categories."""
    counts = db.query(RiskAssessment.risk_category, func.count(RiskAssessment.id)).group_by(RiskAssessment.risk_category).all()
    dist = {cat.value: 0 for cat in RiskCategory}
    total = 0
    for cat, count in counts:
        if cat:
            dist[cat.value] = count
            total += count

    avg_score = db.query(func.avg(RiskAssessment.risk_score)).scalar() or 0.0

    return {
        "total_assessed": total,
        "average_risk_score": round(float(avg_score), 2),
        "distribution": dist,
        "thresholds": {
            "LOW": "0 - 24",
            "MODERATE": "25 - 49",
            "HIGH": "50 - 74",
            "CRITICAL": "75 - 100"
        }
    }
