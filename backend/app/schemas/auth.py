# app/schemas/auth.py
from pydantic import BaseModel, EmailStr

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    username: str | None = None

class UserOut(BaseModel):
    id: int
    email: EmailStr
    username: str | None
    role: str

    class Config:
        orm_mode = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
class UserUpdate(BaseModel):
    username: str
    password: str | None = None # Optional