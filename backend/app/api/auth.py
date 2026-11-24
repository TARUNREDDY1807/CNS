from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.config import settings
from app.database.session import get_db
from app.models.all_models import User
from app.schemas.schemas import Token, UserResponse, UserLogin
from app.security.auth import verify_password, create_access_token, get_current_user
from app.audit.audit_service import audit_service

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """Authenticates user credentials and issues a JWT token."""
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        audit_service.log_event(
            db=db,
            action="LOGIN_FAILED",
            details=f"Failed login attempt for username: {form_data.username}"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user account")

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=user.username,
        role=user.role.value,
        expires_delta=access_token_expires
    )

    audit_service.log_event(
        db=db,
        action="USER_LOGIN",
        user_id=user.id,
        details=f"User {user.username} successfully authenticated with role {user.role.value}"
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Logs out user and records session termination in audit log."""
    audit_service.log_event(
        db=db,
        action="USER_LOGOUT",
        user_id=current_user.id,
        details=f"User {current_user.username} logged out."
    )
    return {"message": "Successfully logged out"}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Returns the authenticated profile of the current user."""
    return current_user
