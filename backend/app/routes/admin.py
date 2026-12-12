import os
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, aliased
from sqlalchemy import func
from pydantic import BaseModel

from app.db import get_db
from app.models.user import User
from app.models.chat import Conversation, Message
from app.core.security import get_current_user

router = APIRouter(prefix="/api/admin", tags=["admin"])

class RoleUpdate(BaseModel):
    role: str

def get_current_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    total_users = db.query(User).count()
    total_convos = db.query(Conversation).count()
    total_msgs = db.query(Message).count()
    bad_feedback_count = db.query(Message).filter(Message.is_helpful == False).count()
    intent_counts = db.query(Message.intent, func.count(Message.intent)).filter(Message.intent != None).group_by(Message.intent).all()
    stats_intent = {intent: count for intent, count in intent_counts}
    return { "total_users": total_users, "total_conversations": total_convos, "total_messages": total_msgs, "bad_feedback_count": bad_feedback_count, "intents": stats_intent }

# --- UPDATED FEEDBACK ENDPOINT ---
@router.get("/feedback/bad")
def get_bad_feedback(db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    # Get Bad Bot Messages
    bad_bot_msgs = db.query(Message).filter(Message.is_helpful == False).order_by(Message.created_at.desc()).limit(50).all()
    
    results = []
    for bot_msg in bad_bot_msgs:
        # Find the User message that came IMMEDIATELY before this bot message
        user_msg = db.query(Message).filter(
            Message.conversation_id == bot_msg.conversation_id,
            Message.id < bot_msg.id,
            Message.sender_type == 'user'
        ).order_by(Message.id.desc()).first()
        
        results.append({
            "id": bot_msg.id,
            "bot_response": bot_msg.content,
            "user_prompt": user_msg.content if user_msg else "Unknown (Start of chat)",
            "intent": bot_msg.intent,
            "created_at": bot_msg.created_at
        })
    return results

@router.get("/knowledge")
def get_knowledge_base(current_user: User = Depends(get_current_admin)):
    file_path = os.path.join("app", "data", "knowledge_base.json")
    if os.path.exists(file_path):
        with open(file_path, "r") as f: return json.load(f)
    return []

# --- USER MANAGEMENT ENDPOINTS ---
@router.get("/users")
def get_all_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    return db.query(User).all()

@router.put("/users/{user_id}/role")
def update_user_role(user_id: int, role_data: RoleUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user: raise HTTPException(status_code=404, detail="User not found")
    user.role = role_data.role
    db.commit()
    return {"status": "updated", "new_role": user.role}