from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime
from app.db import Base
from sqlalchemy.orm import relationship # <--- YOU MUST ADD THIS IMPORT


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    username = Column(String(100), nullable=True)
    role = Column(String(20), default="USER")  # "ADMIN" ou "USER"
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow)
    conversations = relationship("Conversation", back_populates="user")
    reset_token = Column(String, nullable=True) 

