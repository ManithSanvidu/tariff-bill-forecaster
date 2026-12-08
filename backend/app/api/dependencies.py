"""
Shared authentication and RBAC dependencies for Member 2 platform APIs.
"""

from typing import Iterable, Optional
from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import User


def extract_user_id_from_headers(
    authorization: Optional[str] = None,
    x_user_id: Optional[str] = None,
) -> Optional[str]:
    """Extract user_id from Bearer mock_jwt_token_<user_id> or X-User-Id header."""
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
        if token.startswith("mock_jwt_token_"):
            return token[len("mock_jwt_token_"):]
        return token
    if x_user_id:
        return x_user_id.strip()
    return None


def get_current_user(
    authorization: Optional[str] = Header(default=None),
    x_user_id: Optional[str] = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    """Resolve authenticated User from request headers."""
    user_id = extract_user_id_from_headers(authorization, x_user_id)
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authentication credentials (Bearer token or X-User-Id).",
        )
    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or unknown user credentials.",
        )
    return user


def require_roles(*allowed_roles: str):
    """FastAPI dependency factory enforcing user role membership."""
    allowed: Iterable[str] = set(allowed_roles)

    def _checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' lacks permission. Required: {sorted(allowed)}",
            )
        return user

    return _checker
