import hashlib
import json
import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session
from app.models.all_models import AuditLog

GENESIS_HASH = "0" * 64

class AuditService:
    """
    Tamper-Evident Hash-Chained Security Audit Logging Service.
    
    Each record's hash is computed as:
    current_hash = SHA-256(prev_hash || audit_id || iso_timestamp || user_id || action || details)
    
    Tampering with any historical record or modifying fields in SQLite breaks the
    subsequent hash chain, which the audit verification function immediately flags.
    """

    @staticmethod
    def _compute_hash(prev_hash: str, audit_id: str, timestamp_str: str, user_id: Optional[int], action: str, details: str) -> str:
        payload = f"{prev_hash}|{audit_id}|{timestamp_str}|{user_id or 'SYSTEM'}|{action}|{details}"
        return hashlib.sha256(payload.encode('utf-8')).hexdigest()

    @classmethod
    def log_event(
        cls,
        db: Session,
        action: str,
        user_id: Optional[int] = None,
        event_id: Optional[str] = None,
        details: Any = None,
        ip_address: Optional[str] = None
    ) -> AuditLog:
        """Appends a new verified audit record to the hash chain."""
        # Get the latest audit log to establish the previous hash
        last_log = db.query(AuditLog).order_by(AuditLog.id.desc()).first()
        prev_hash = last_log.current_hash if last_log else GENESIS_HASH

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        audit_id = f"AUDIT-{now.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:8].upper()}"
        timestamp_str = now.isoformat()

        # Serialize details
        if isinstance(details, (dict, list)):
            details_str = json.dumps(details, sort_keys=True)
        else:
            details_str = str(details or "")

        current_hash = cls._compute_hash(
            prev_hash=prev_hash,
            audit_id=audit_id,
            timestamp_str=timestamp_str,
            user_id=user_id,
            action=action,
            details=details_str
        )

        audit_record = AuditLog(
            audit_id=audit_id,
            timestamp=now,
            user_id=user_id,
            action=action,
            event_id=event_id,
            details=details_str,
            ip_address=ip_address,
            prev_hash=prev_hash,
            current_hash=current_hash
        )

        db.add(audit_record)
        db.commit()
        db.refresh(audit_record)
        return audit_record

    @classmethod
    def verify_integrity(cls, db: Session) -> Dict[str, Any]:
        """
        Verifies the cryptographic integrity of the entire audit log chain.
        Returns validation status, total count, and any compromised audit IDs.
        """
        records = db.query(AuditLog).order_by(AuditLog.id.asc()).all()
        if not records:
            return {
                "is_valid": True,
                "total_records": 0,
                "tampered_records": [],
                "message": "Audit log is empty. Integrity intact."
            }

        tampered_records: List[str] = []
        expected_prev_hash = GENESIS_HASH

        for record in records:
            # Check 1: does the record's prev_hash match expected_prev_hash?
            if record.prev_hash != expected_prev_hash:
                tampered_records.append(record.audit_id)

            # Check 2: recompute current_hash
            ts = record.timestamp.replace(tzinfo=None) if hasattr(record.timestamp, 'tzinfo') and record.timestamp.tzinfo else record.timestamp
            recomputed = cls._compute_hash(
                prev_hash=record.prev_hash,
                audit_id=record.audit_id,
                timestamp_str=ts.isoformat(),
                user_id=record.user_id,
                action=record.action,
                details=record.details
            )

            if recomputed != record.current_hash:
                if record.audit_id not in tampered_records:
                    tampered_records.append(record.audit_id)

            expected_prev_hash = record.current_hash

        is_valid = len(tampered_records) == 0
        message = (
            f"Audit chain verification successful. All {len(records)} records are cryptographically verified."
            if is_valid else
            f"CRITICAL INTEGRITY FAILURE: Detected {len(tampered_records)} tampered audit records!"
        )

        return {
            "is_valid": is_valid,
            "total_records": len(records),
            "tampered_records": tampered_records,
            "message": message
        }

audit_service = AuditService()
