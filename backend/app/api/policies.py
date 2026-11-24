from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.all_models import SecurityPolicy, User, UserRole
from app.schemas.schemas import SecurityPolicyResponse, SecurityPolicyUpdate
from app.security.auth import get_current_user, require_role
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/policies", tags=["Adaptive Security Policies"])

@router.get("", response_model=List[SecurityPolicyResponse])
def get_policies(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Lists active adaptive security policies for LOW, MODERATE, HIGH, and CRITICAL threat tiers."""
    policies = db.query(SecurityPolicy).all()
    return policies

@router.patch("/{policy_id}", response_model=SecurityPolicyResponse)
def update_policy(
    policy_id: int,
    data: SecurityPolicyUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_role([UserRole.ADMIN]))
):
    """Allows Administrator to dynamically adjust adaptive threat reaction thresholds."""
    policy = db.query(SecurityPolicy).filter(SecurityPolicy.id == policy_id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    if data.require_admin_approval is not None:
        policy.require_admin_approval = data.require_admin_approval
    if data.restrict_file_access is not None:
        policy.restrict_file_access = data.restrict_file_access
    if data.block_operations is not None:
        policy.block_operations = data.block_operations
    if data.generate_critical_alert is not None:
        policy.generate_critical_alert = data.generate_critical_alert
    if data.description is not None:
        policy.description = data.description

    db.commit()
    db.refresh(policy)

    audit_service.log_event(
        db=db,
        action="POLICY_UPDATED",
        user_id=admin_user.id,
        details=f"Admin {admin_user.username} modified security policy {policy.name} ({policy.risk_category.value})"
    )

    return policy
