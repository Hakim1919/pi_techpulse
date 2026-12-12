# app/services/vector_db.py
import json
import faiss
import numpy as np
import os
from app.core.nlp import nlp_engine

class VectorDB:
    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        self.documents = []
        self.index = None
        self.load_knowledge_base()

    def load_knowledge_base(self):
        # Correct path to app/data/knowledge_base.json
        file_path = os.path.join("app", "data", "knowledge_base.json")
        
        if not os.path.exists(file_path):
            print(f"⚠️ WARNING: Knowledge base not found at {file_path}")
            return

        try:
            with open(file_path, "r") as f:
                self.documents = json.load(f)
            
            print(f"📚 Knowledge Base: Loaded {len(self.documents)} articles.")
            
            # Initialize FAISS Index
            # Trigger model load to get dimension size
            sample = nlp_engine.encode_text("test") 
            d = len(sample)
            self.index = faiss.IndexFlatL2(d)
            
            print("⚙️ Indexing documents...")
            vectors = []
            for doc in self.documents:
                vec = nlp_engine.encode_text(doc["content"])
                vectors.append(vec)
            
            vectors_np = np.array(vectors).astype('float32')
            self.index.add(vectors_np)
            print("✅ Vector Index Ready!")
            
        except Exception as e:
            print(f"❌ Error loading KB: {e}")

    def search(self, query: str):
        if not self.index or not self.documents:
            return None

        query_vec = nlp_engine.encode_text(query)
        query_np = np.array([query_vec]).astype('float32')

        distances, indices = self.index.search(query_np, k=1)
        
        best_idx = indices[0][0]
        best_dist = distances[0][0]

        print(f"🔍 RAG Search: DocID={best_idx}, Distance={best_dist:.4f}")

        # Threshold: Lower is better. < 1.4 is usually a good match for MiniLM
        if best_dist < 1.4:
            return self.documents[best_idx]["content"]
        return None

vector_db = VectorDB.get_instance()