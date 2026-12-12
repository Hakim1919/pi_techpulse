# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import auth, chat,admin # Import chat
from app.db import Base, engine
Base.metadata.drop_all(bind=engine)
# créer les tables au démarrage (simple pour le dev)
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Chatbot Support Client")

origins = [
    "http://localhost:5173",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(chat.router) # Add this


@app.get("/api/health")
def health():
    return {"status": "ok"}
