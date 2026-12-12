import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Get DB URL from Docker Environment, or use localhost for dev
# Format: postgresql://user:password@service_name:port/db_name
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:1@localhost:5432/chatbot_db")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()