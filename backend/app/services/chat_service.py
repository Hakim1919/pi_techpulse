import logging
from sqlalchemy.orm import Session
from app.core.nlp import nlp_engine
from app.services.vector_db import vector_db
from app.models.chat import Message

logger = logging.getLogger(__name__)

CANDIDATE_LABELS = [
    "technical issue", "billing question", "forgot password", 
    "bad service complaint", "greeting"
]

# Only these words trigger the apology now
ANGER_KEYWORDS = ["hate", "garbage", "trash", "stupid", "idiot", "worst", "terrible", "useless"]

def get_ai_response(user_message: str, db: Session, conversation_id: int) -> dict:
    
    # 1. FETCH CONTEXT
    last_msgs = db.query(Message).filter(Message.conversation_id == conversation_id, Message.sender_type == 'user').order_by(Message.created_at.desc()).limit(3).all()
    context_keywords = []
    for msg in last_msgs:
        if "server" in msg.content.lower(): context_keywords.append("cloud server")
        if "api" in msg.content.lower(): context_keywords.append("API")
        if "billing" in msg.content.lower(): context_keywords.append("billing")
    context_string = " ".join(list(set(context_keywords)))

    # 2. NLP ANALYSIS
    intent, confidence = nlp_engine.predict_intent(user_message, CANDIDATE_LABELS)
    entities = nlp_engine.extract_entities(user_message)
    entity_names = [e['word'] for e in entities]
    sentiment = nlp_engine.analyze_sentiment(user_message)
    
    print(f"   ---> AI: Intent='{intent}' ({confidence:.2f}) | Sentiment='{sentiment['label']}'")

    # 3. KNOWLEDGE BASE (Priority 1)
    if intent != "greeting":
        search_query = user_message
        if (len(user_message.split()) <= 3 or "it" in user_message.lower()) and context_string:
            search_query = f"{user_message} {context_string}"
        
        kb_answer = vector_db.search(search_query)
        if kb_answer:
            return {"content": f"According to documentation: {kb_answer}", "intent": "knowledge_retrieval"}

    # 4. ANGER DETECTION (Stricter)
    # Must have an insult word OR be extremely negative with NO technical context
    has_insult = any(w in user_message.lower() for w in ANGER_KEYWORDS)
    if has_insult:
         return {"content": "I apologize for the frustration. I have flagged this for a manager.", "intent": "bad service complaint"}

    # 5. INTENTS
    if confidence > 0.4:
        if intent == "technical issue":
            return {"content": "I see a technical issue. Please check logs or contact support.", "intent": intent}
        elif intent == "billing question":
            return {"content": "Please check the Finance Dashboard.", "intent": intent}
        elif intent == "greeting":
            return {"content": "Hello! How can I help?", "intent": intent}

    # 6. FALLBACK
    generated_reply = nlp_engine.generate_response(user_message)
    return {"content": generated_reply, "intent": "chitchat"}