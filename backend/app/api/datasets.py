import os
import shutil
import uuid
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.session import get_db
from app.models.all_models import User
from app.ml.dataset_loader import dataset_loader
from app.security.auth import get_current_user
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/datasets", tags=["Reference Datasets"])

@router.get("")
def list_datasets(current_user: User = Depends(get_current_user)):
    """Lists available reference benchmark datasets."""
    files = []
    dataset_dir = settings.DATASET_PATH
    if os.path.exists(dataset_dir):
        for f in os.listdir(dataset_dir):
            if f.endswith(".csv"):
                fpath = os.path.join(dataset_dir, f)
                files.append({
                    "id": f,
                    "filename": f,
                    "size_bytes": os.path.getsize(fpath),
                    "path": fpath,
                    "is_default": (f == "reference_traffic.csv")
                })
    return files

@router.get("/{dataset_id}/summary")
def get_dataset_summary(dataset_id: str, current_user: User = Depends(get_current_user)):
    """Inspects and returns structural metadata and class distributions for a dataset."""
    target_path = os.path.join(settings.DATASET_PATH, dataset_id)
    if not os.path.exists(target_path):
        raise HTTPException(status_code=404, detail="Dataset not found")

    try:
        summary = dataset_loader.load_and_inspect(target_path)
        return summary
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to inspect dataset: {str(e)}")

@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Uploads a new reference dataset CSV conforming to the CipherShield flow schema."""
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV dataset files are supported.")

    unique_filename = f"{uuid.uuid4().hex[:8]}_{file.filename}"
    dest_path = os.path.join(settings.DATASET_PATH, unique_filename)

    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        summary = dataset_loader.load_and_inspect(dest_path)
        audit_service.log_event(
            db=db,
            action="DATASET_UPLOAD",
            user_id=current_user.id,
            details=f"Uploaded reference dataset {file.filename} with {summary['total_records']} records."
        )
        return {
            "status": "success",
            "filename": unique_filename,
            "summary": summary
        }
    except Exception as e:
        if os.path.exists(dest_path):
            os.remove(dest_path)
        raise HTTPException(status_code=400, detail=f"Invalid dataset schema: {str(e)}")
