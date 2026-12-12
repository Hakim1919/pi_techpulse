# app/routes/chat.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel

from app.db import get_db
from app.models.user import User
from app.models.chat import Conversation, Message
from app.schemas.chat import ConversationOut, ConversationCreate, MessageOut, MessageCreate
from app.core.security import get_current_user
from app.services.chat_service import get_ai_response 

router = APIRouter(prefix="/api/chat", tags=["chat"])

# --- SCHEMAS ---
class ConversationUpdate(BaseModel):
    title: str

# --- ENDPOINTS ---

@router.get("/conversations", response_model=List[ConversationOut])
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Conversation).filter(Conversation.user_id == current_user.id).order_by(Conversation.updated_at.desc()).all()

@router.post("/conversations", response_model=ConversationOut)
def create_conversation(
    conv_in: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_conv = Conversation(title=conv_in.title, user_id=current_user.id)
    db.add(new_conv)
    db.commit()
    db.refresh(new_conv)
    return new_conv

@router.patch("/conversations/{conversation_id}")
def update_conversation(
    conversation_id: int,
    conv_update: ConversationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id, 
        Conversation.user_id == current_user.id
    ).first()
    
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    conv.title = conv_update.title
    db.commit()
    return {"status": "updated"}

@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id, 
        Conversation.user_id == current_user.id
    ).first()
    
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Delete messages first
    db.query(Message).filter(Message.conversation_id == conversation_id).delete()
    db.delete(conv)
    db.commit()
    return {"status": "deleted"}

@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageOut])
def get_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id, 
        Conversation.user_id == current_user.id
    ).first()
    
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    return db.query(Message).filter(Message.conversation_id == conversation_id).order_by(Message.created_at.asc()).all()

@router.post("/conversations/{conversation_id}/messages", response_model=List[MessageOut])
def send_message(
    conversation_id: int,
    msg_in: MessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 1. Verify ownership
    conv = db.query(Conversation).filter(
        Conversation.id == conversation_id, 
        Conversation.user_id == current_user.id
    ).first()
    
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # 2. Save User Message
    user_msg = Message(
        conversation_id=conversation_id,
        sender_type="user",
        content=msg_in.content
    )
    db.add(user_msg)
    db.commit() # Save user msg first so context exists
    
    # 3. Get AI Response
    # CRITICAL FIX: We pass 'db' and 'conversation_id' here
    bot_data = get_ai_response(msg_in.content, db, conversation_id)
    
    bot_msg = Message(
        conversation_id=conversation_id,
        sender_type="bot",
        content=bot_data["content"],
        intent=bot_data["intent"]
    )
    db.add(bot_msg)
    
    # Update timestamp
    from datetime import datetime
    conv.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(user_msg)
    db.refresh(bot_msg)
    
    return [user_msg, bot_msg]

@router.post("/messages/{message_id}/feedback")
def vote_message(
    message_id: int, 
    helpful: bool,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    msg = db.query(Message).filter(Message.id == message_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")
    
    msg.is_helpful = helpful
    db.commit()
    return {"status": "vote recorded"}