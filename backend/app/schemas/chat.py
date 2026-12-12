# app/schemas/chat.py
from pydantic import BaseModel
from typing import List, Optional, Any
from datetime import datetime

class ConversationBase(BaseModel):
    title: str

class ConversationCreate(ConversationBase):
    pass

class ConversationOut(ConversationBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class MessageBase(BaseModel):
    content: str

class MessageCreate(MessageBase):
    pass

class MessageOut(MessageBase):
    id: int
    sender_type: str
    intent: Optional[str] = None
    is_helpful: Optional[bool] = None # <--- Added this
    created_at: datetime

    class Config:
        from_attributes = True