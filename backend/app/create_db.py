# app/create_db.py
from app.db import Base, engine
from app.models.user import User 

print("Creating tables...")
Base.metadata.create_all(bind=engine)
print("Done.")
