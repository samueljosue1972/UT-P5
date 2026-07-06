from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import requests
import uuid
from datetime import datetime

app = FastAPI(title="UT-P5 Core API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    history: Optional[List[dict]] = None

class ChatResponse(BaseModel):
    session_id: str
    response: str
    timestamp: str

conversations = {}

@app.post("/api/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    session_id = request.session_id or str(uuid.uuid4())
    
    messages = []
    
    if request.history:
        for msg in request.history[-10:]:
            if msg.get("role") in ["user", "assistant"]:
                messages.append({"role": msg["role"], "content": msg["content"]})
    
    messages.append({"role": "user", "content": request.message})
    
    ollama_url = "http://localhost:11434/api/chat"
    payload = {
        "model": "ut-p5-lite",
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": 0.3,
            "num_predict": 60,
            "top_p": 0.85
        }

    }
    
    try:
        response = requests.post(ollama_url, json=payload, timeout=300)
        response.raise_for_status()
        data = response.json()
        reply = data.get("message", {}).get("content", "").strip()
        
        if not reply:
            reply = "Entendido, compañero. Estoy aquí para ayudarte."
        
        if session_id not in conversations:
            conversations[session_id] = []
        conversations[session_id].append({
            "user": request.message,
            "assistant": reply,
            "timestamp": datetime.now().isoformat()
        })
        
        return ChatResponse(
            session_id=session_id,
            response=reply,
            timestamp=datetime.now().isoformat()
        )
    except requests.exceptions.ConnectionError:
        raise HTTPException(status_code=503, detail="Ollama no está corriendo")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def health():
    return {"status": "online", "version": "3.0.0"}

@app.get("/api/conversations")
def get_conversations():
    return {"total": len(conversations), "sessions": conversations}

@app.delete("/api/conversations")
def clear_conversations():
    conversations.clear()
    return {"status": "ok", "message": "Todas las sesiones eliminadas"}