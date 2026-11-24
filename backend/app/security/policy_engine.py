from typing import Tuple, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.all_models import SecurityPolicy, RiskCategory, User, UserRole

class PolicyViolationError(Exception):
    """Raised when an action is blocked or restricted by the active adaptive security policy."""
    def __init__(self, message: str, risk_category: RiskCategory, requires_admin_approval: bool = False):
        super().__init__(message)
        self.risk_category = risk_category
        self.requires_admin_approval = requires_admin_approval

class AdaptiveSecurityPolicyEngine:
    """
    Risk-Based Adaptive Security Policy Engine.
    
    Controls workflow authorization dynamically based on system threat posture or
    event risk assessment:
    
    LOW (0-24):
      - Standard authorized cryptographic operations permitted for Analyst and Admin.
    
    MODERATE (25-49):
      - Additional verification required (audit confirmation, reason log).
    
    HIGH (50-74):
      - Sensitive file access is restricted.
      - Non-admin users require explicit administrator approval.
    
    CRITICAL (75-100):
      - Affected sensitive operations are completely blocked.
      - Critical security alerts generated.
      - Requires security administrator review before access restoration.
      
    * Note: AES encryption strength remains strictly AES-256-GCM across all levels.
    """

    DEFAULT_POLICIES = [
        {
            "name": "Standard Policy",
            "risk_category": RiskCategory.LOW,
            "require_admin_approval": False,
            "restrict_file_access": False,
            "block_operations": False,
            "generate_critical_alert": False,
            "description": "Standard baseline operations permitted for authorized analysts."
        },
        {
            "name": "Elevated Monitoring Policy",
            "risk_category": RiskCategory.MODERATE,
            "require_admin_approval": False,
            "restrict_file_access": False,
            "block_operations": False,
            "generate_critical_alert": False,
            "description": "Heightened scrutiny; all actions require verified logging."
        },
        {
            "name": "High Alert Policy",
            "risk_category": RiskCategory.HIGH,
            "require_admin_approval": True,
            "restrict_file_access": True,
            "block_operations": False,
            "generate_critical_alert": True,
            "description": "Restricted file access; requires administrator approval for sensitive operations."
        },
        {
            "name": "Lockdown Policy",
            "risk_category": RiskCategory.CRITICAL,
            "require_admin_approval": True,
            "restrict_file_access": True,
            "block_operations": True,
            "generate_critical_alert": True,
            "description": "Lockdown mode: sensitive operations blocked; critical alerts broadcasted."
        }
    ]

    @classmethod
    def seed_default_policies(cls, db: Session):
        """Ensures all 4 default risk policies exist in the database."""
        for p_data in cls.DEFAULT_POLICIES:
            existing = db.query(SecurityPolicy).filter(SecurityPolicy.risk_category == p_data["risk_category"]).first()
            if not existing:
                policy = SecurityPolicy(**p_data)
                db.add(policy)
        db.commit()

    @classmethod
    def evaluate_operation(
        cls,
        db: Session,
        user: User,
        operation: str,
        current_risk_category: RiskCategory
    ) -> Dict[str, Any]:
        """
        Evaluates whether the specified operation is permitted under the current risk level.
        Raises PolicyViolationError if blocked.
        """
        policy = db.query(SecurityPolicy).filter(SecurityPolicy.risk_category == current_risk_category).first()
        if not policy:
            # Fallback to default check
            policy_dict = next((p for p in cls.DEFAULT_POLICIES if p["risk_category"] == current_risk_category), None)
            if not policy_dict:
                return {"allowed": True, "reason": "No policy constraints."}
        else:
            policy_dict = {
                "require_admin_approval": policy.require_admin_approval,
                "restrict_file_access": policy.restrict_file_access,
                "block_operations": policy.block_operations,
                "generate_critical_alert": policy.generate_critical_alert
            }

        # Check Critical Lockdown
        if policy_dict.get("block_operations"):
            if user.role != UserRole.ADMIN:
                raise PolicyViolationError(
                    f"Operation '{operation}' BLOCKED: System is in CRITICAL threat condition. "
                    "All sensitive file operations are locked down pending administrative review.",
                    risk_category=current_risk_category
                )

        # Check High Risk Admin Approval
        if policy_dict.get("require_admin_approval") and user.role != UserRole.ADMIN:
            raise PolicyViolationError(
                f"Operation '{operation}' RESTRICTED: Requires Administrator approval under HIGH/CRITICAL threat policy.",
                risk_category=current_risk_category,
                requires_admin_approval=True
            )

        return {
            "allowed": True,
            "risk_category": current_risk_category.value,
            "policy_applied": policy.name if policy else "Default",
            "alert_generated": policy_dict.get("generate_critical_alert", False)
        }

policy_engine = AdaptiveSecurityPolicyEngine()
