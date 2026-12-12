# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import auth, chat, admin
from app.db import Base, engine

# 1. SUPPRIMER LE DROP_ALL (Pour garder tes données !)
# Base.metadata.drop_all(bind=engine) <--- J'ai supprimé cette ligne

# 2. Créer les tables si elles n'existent pas
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Chatbot Support Client")

# 3. Configuration CORS "Open Bar" (Pour que l'IP fonctionne)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Accepte localhost, 192.168.x.x, 10.x.x.x, etc.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(chat.router)

@app.get("/api/health")
def health():
    return {"status": "ok"}