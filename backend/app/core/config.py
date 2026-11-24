import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent.parent  # Points to c:\CNS\backend

class Settings(BaseSettings):
    PROJECT_NAME: str = "CipherShield AI"
    API_V1_STR: str = "/api"
    SECRET_KEY: str = "ciphershield-ai-production-super-secret-jwt-key-2026-cns"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    # SQLite Database absolute path
    DATABASE_URL: str = f"sqlite:///{BASE_DIR / 'storage' / 'ciphershield.db'}"

    # Master KEK (32-byte Base64 key for Envelope Encryption)
    MASTER_KEK: str = "gP9s0V8b3K1h4F7y2M6w5Q0e9R8t7Y6u5I4o3P2a1S0="

    # Absolute storage paths
    STORAGE_PATH: str = str(BASE_DIR / "storage")
    ENCRYPTED_FILES_PATH: str = str(BASE_DIR / "storage" / "encrypted")
    DECRYPTED_FILES_PATH: str = str(BASE_DIR / "storage" / "decrypted")
    DATASET_PATH: str = str(BASE_DIR / "datasets")
    MODEL_PATH: str = str(BASE_DIR / "trained_models")

    # Security & Policy Thresholds
    ANOMALY_CONTAMINATION: float = 0.10
    RISK_THRESHOLD_MODERATE: int = 25
    RISK_THRESHOLD_HIGH: int = 50
    RISK_THRESHOLD_CRITICAL: int = 75
    MAX_UPLOAD_SIZE_MB: int = 50

    # Network Capture
    DEFAULT_CAPTURE_INTERFACE: str = ""
    MAX_PACKET_COUNT: int = 500
    CAPTURE_TIMEOUT_SECONDS: int = 60

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()

# Force absolute directories
for path_str in [
    settings.STORAGE_PATH,
    settings.ENCRYPTED_FILES_PATH,
    settings.DECRYPTED_FILES_PATH,
    settings.DATASET_PATH,
    settings.MODEL_PATH,
]:
    Path(path_str).mkdir(parents=True, exist_ok=True)
