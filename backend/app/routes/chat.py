"""AI Sidekick Chatbot routes backed by MongoDB and Gemini."""

from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from app.database import get_database
from app.models import ChatMessageIn, ChatMessageOut
from app.services.memory_service import get_or_create_memory, now_iso
from app.services.sidekick_agent import chat_with_sidekick

router = APIRouter(prefix="/api/chat", tags=["AI Chatbot"])


@router.get("", response_model=list[ChatMessageOut])
def get_chat_history(
    user_id: str = Query(default="demo_user"),
    db: Database = Depends(get_database),
) -> list[ChatMessageOut]:
    """Fetch saved AI Chatbot conversation history for a user."""
    docs = list(db["chat_messages"].find({"user_id": user_id}, {"_id": 0}))
    return [ChatMessageOut(**d) for d in docs]


@router.post("", response_model=ChatMessageOut)
def send_chat_message(
    payload: ChatMessageIn,
    db: Database = Depends(get_database),
) -> ChatMessageOut:
    """Send a message to the FocusFlow Sidekick AI Chatbot and save both turns in MongoDB."""
    memory = get_or_create_memory(db, payload.user_id)
    recent_history = list(db["chat_messages"].find({"user_id": payload.user_id}, {"_id": 0}))

    user_msg = {
        "user_id": payload.user_id,
        "role": "user",
        "content": payload.message.strip(),
        "memory_applied": [],
        "created_at": now_iso(),
    }
    db["chat_messages"].update_one(
        {"user_id": payload.user_id, "created_at": user_msg["created_at"], "role": "user"},
        {"$set": user_msg},
        upsert=True,
    )

    ai_result = chat_with_sidekick(payload.message.strip(), recent_history, memory)

    assistant_msg = {
        "user_id": payload.user_id,
        "role": "assistant",
        "content": ai_result["reply"],
        "memory_applied": ai_result["memory_applied"],
        "created_at": now_iso(),
    }
    db["chat_messages"].update_one(
        {"user_id": payload.user_id, "created_at": assistant_msg["created_at"], "role": "assistant"},
        {"$set": assistant_msg},
        upsert=True,
    )
    return ChatMessageOut(**assistant_msg)


@router.delete("")
def clear_chat_history(
    user_id: str = Query(default="demo_user"),
    db: Database = Depends(get_database),
) -> dict[str, str]:
    """Clear a user's AI Chatbot history."""
    db["chat_messages"].delete_many({"user_id": user_id})
    return {"status": "cleared", "user_id": user_id}
