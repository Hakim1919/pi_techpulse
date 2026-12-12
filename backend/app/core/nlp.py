# app/core/nlp.py
import logging
import torch

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class NLPEngine:
    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        # Placeholders (Lazy Loading)
        self.classifier = None
        self.ner = None
        self.tokenizer = None
        self.model = None
        self.embedder = None
        self.sentiment_analyzer = None

    def _load_models(self):
        if self.classifier is not None:
            return 

        logger.info("⏳ LOADING AI MODELS (This may take a moment)...")
        
        from transformers import pipeline, AutoModelForCausalLM, AutoTokenizer
        from sentence_transformers import SentenceTransformer

        # 1. Intent Classifier (Zero-Shot)
        self.classifier = pipeline("zero-shot-classification", model="valhalla/distilbart-mnli-12-1")

        # 2. NER (Entities)
        self.ner = pipeline("ner", model="dbmdz/bert-large-cased-finetuned-conll03-english", aggregation_strategy="simple")

        # 3. Chat Generation (DialoGPT)
        self.tokenizer = AutoTokenizer.from_pretrained("microsoft/DialoGPT-medium")
        self.model = AutoModelForCausalLM.from_pretrained("microsoft/DialoGPT-medium")
        
        # 4. Semantic Search (Vectors)
        self.embedder = SentenceTransformer('all-MiniLM-L6-v2') 
        
        # 5. Sentiment Analysis
        self.sentiment_analyzer = pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")

        logger.info("✅ ALL AI MODELS LOADED!")

    def predict_intent(self, text: str, candidate_labels: list):
        self._load_models()
        result = self.classifier(text, candidate_labels)
        return result["labels"][0], result["scores"][0]

    def extract_entities(self, text: str):
        self._load_models()
        return self.ner(text)

    def analyze_sentiment(self, text: str):
        self._load_models()
        result = self.sentiment_analyzer(text)[0]
        return result

    def encode_text(self, text: str):
        self._load_models()
        return self.embedder.encode([text])[0]

    def generate_response(self, text: str):
        self._load_models()
        new_user_input_ids = self.tokenizer.encode(text + self.tokenizer.eos_token, return_tensors='pt')
        chat_history_ids = self.model.generate(
            new_user_input_ids, max_length=1000, pad_token_id=self.tokenizer.eos_token_id,
            do_sample=True, top_k=50, top_p=0.95, temperature=0.7
        )
        bot_output = self.tokenizer.decode(chat_history_ids[:, new_user_input_ids.shape[-1]:][0], skip_special_tokens=True)
        return bot_output if bot_output.strip() else "I'm listening..."

nlp_engine = NLPEngine.get_instance()