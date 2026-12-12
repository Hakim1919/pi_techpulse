# app/routes/auth.py
import uuid
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from pydantic import EmailStr, BaseModel

from app.db import get_db
from app.models.user import User
from app.schemas.auth import UserCreate, UserOut, Token, UserUpdate
from app.core.security import (
    hash_password, verify_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES, get_current_user
)

router = APIRouter(prefix="/api/auth", tags=["auth"])

# --- EMAIL CONFIGURATION (REPLACE WITH YOUR GMAIL) ---
conf = ConnectionConfig(
    MAIL_USERNAME="ramifrija1@gmail.com",    
    MAIL_PASSWORD="lcuo gsit skhp xcht",       
    MAIL_FROM="ramifrija1@gmail.com",        
    MAIL_PORT=587,
    MAIL_SERVER="smtp.gmail.com",
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True
)

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

# 1. REGISTER
@router.post("/register", response_model=UserOut)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing: raise HTTPException(status_code=400, detail="Email already registered")
    user = User(email=user_in.email, username=user_in.username, password_hash=hash_password(user_in.password), role="USER")
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

# 2. LOGIN
@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
    
    token = create_access_token(data={"sub": user.email}, expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    return {"access_token": token, "token_type": "bearer"}

# 3. ME (PROFILE)
@router.get("/me", response_model=UserOut)
def read_me(current_user: User = Depends(get_current_user)):
    return current_user

# 4. UPDATE PROFILE
@router.put("/me", response_model=UserOut)
def update_profile(user_update: UserUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    current_user.username = user_update.username
    if user_update.password: current_user.password_hash = hash_password(user_update.password)
    db.commit()
    db.refresh(current_user)
    return current_user

# 5. FORGOT PASSWORD (SEND EMAIL)
@router.post("/forgot-password")
async def forgot_password(
    email_data: dict, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    email = email_data.get("email")
    user = db.query(User).filter(User.email == email).first()
    
    if user:
        # Generate a random token
        token = str(uuid.uuid4())
        user.reset_token = token
        db.commit()

        # Create Email
        reset_link = f"http://localhost:5173/reset-password?token={token}"
        
        message = MessageSchema(
            subject="TechPulse - Réinitialisation du mot de passe",
            recipients=[email],
            body=f"""
            <p>Bonjour {user.username},</p>
            <p>Vous avez demandé à réinitialiser votre mot de passe.</p>
            <p><a href="{reset_link}">Cliquez ici pour changer votre mot de passe</a></p>
            <p>Si vous n'avez rien demandé, ignorez cet email.</p>
            """,
            subtype=MessageType.html
        )

        fm = FastMail(conf)
        background_tasks.add_task(fm.send_message, message)

    return {"message": "Si l'email existe, un lien a été envoyé."}

# 6. RESET PASSWORD (CLICK LINK)
@router.post("/reset-password-confirm")
def reset_password_confirm(
    data: PasswordResetConfirm,
    db: Session = Depends(get_db)
):
    # Find user with this token
    user = db.query(User).filter(User.reset_token == data.token).first()
    
    if not user:
        raise HTTPException(status_code=400, detail="Token invalide ou expiré")
    
    # Update Password
    user.password_hash = hash_password(data.new_password)
    user.reset_token = None # Clear token so it can't be used twice
    db.commit()
    
    return {"message": "Mot de passe modifié avec succès"}