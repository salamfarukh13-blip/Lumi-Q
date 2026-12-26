import logging
import os
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from app.api.auth import router as auth_router
from app.api.scan import router as scan_router
from app.database import close_database, connect_database, database_is_connected

load_dotenv()
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO").upper())
logger = logging.getLogger("lumiq.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Local UI/API development can run without Atlas. Set MONGODB_REQUIRED=true
    # in deployed environments where persistent data is mandatory.
    try:
        connect_database()
        logger.info("Connected to MongoDB Atlas.")
    except Exception as exc:
        if os.getenv("MONGODB_REQUIRED", "false").lower() == "true":
            raise
        logger.warning("MongoDB is not connected; database-backed features are unavailable: %s", exc)
    yield
    close_database()


app = FastAPI(title="Lumi Q API", version="2.0.0", lifespan=lifespan)

raw_origins = os.getenv(
    "LUMIQ_CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
)
origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(scan_router, prefix="/api/v1/scan", tags=["scan"])
app.include_router(auth_router, prefix="/api/v1/auth", tags=["authentication"])

@app.get("/")
def root():
    return {
        "status": "ok",
        "service": "Lumi Q API",
        "version": app.version,
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "lumiq-backend",
        "database": "connected" if database_is_connected() else "disconnected",
    }


class ChatRequest(BaseModel):
    message: str
    skin_type: Optional[str] = None
    metrics: Optional[Dict[str, Any]] = None
    routine: Optional[List[Any]] = None


def _prototype_skincare_reply(req: ChatRequest) -> str:
    q = req.message.strip().lower()
    context_note = ""
    if req.skin_type and req.skin_type.lower() not in ("unknown", ""):
        context_note = f" (Context from your recent check: {req.skin_type}.)"

    if any(k in q for k in ("niacinamide", "vitamin b3")):
        return (
            "Niacinamide (commonly 2%–5% for gentle daily use) helps support the skin barrier "
            "and balance visible surface shine or uneven tone. Introduce one active at a time "
            f"and patch test first.{context_note}"
        )
    if any(k in q for k in ("retinol", "retinoid", "tretinoin")):
        return (
            "Retinoids can cause dryness or peeling when starting. Use a pea-sized amount at night "
            "2–3 times per week, buffer with moisturizer, and wear broad-spectrum SPF 30+ daily. "
            "Avoid retinoids during pregnancy unless advised by a clinician."
        )
    if any(k in q for k in ("sunscreen", "spf", "sun")):
        return (
            "Choose a broad-spectrum SPF 30 or SPF 50 sunscreen that feels comfortable enough to "
            "apply generously every morning and reapply every 2–3 hours during outdoor exposure."
        )
    if any(k in q for k in ("salicylic", "bha", "acne", "pimple", "breakout", "pore")):
        return (
            "For blemish- or shine-prone areas, keep cleansing gentle and avoid harsh physical scrubs "
            "or picking. Mild leave-on BHA (salicylic acid) a few nights a week can help unclog pores, "
            "while painful, cystic, or scarring acne should be evaluated by a dermatologist."
        )
    if any(k in q for k in ("dry", "flaky", "tight", "barrier", "ceramide", "hyaluronic")):
        return (
            "For dry-feeling skin, pair a non-stripping cleanser with humectants (like glycerin or "
            "hyaluronic acid) on damp skin, sealed in with a ceramide/panthenol moisturizer. "
            f"Avoid very hot water.{context_note}"
        )
    if any(k in q for k in ("red", "sensitive", "irritat", "sting", "burn")):
        return (
            "If skin looks flushed or feels reactive, simplify to a fragrance-free gentle cleanser, "
            "a soothing barrier moisturizer, and mineral or gentle sunscreen. Pause strong exfoliants "
            f"until comfort returns, and seek medical care if irritation persists.{context_note}"
        )
    if any(k in q for k in ("vitamin c", "dark spot", "pigment", "bright")):
        return (
            "Vitamin C derivatives, niacinamide, and consistent daily sunscreen are commonly paired "
            "to support a more even-looking skin tone. Introduce brighteners gradually to avoid "
            "sensitizing the barrier."
        )
    if any(k in q for k in ("routine", "order", "step", "morning", "night", "am", "pm")):
        return (
            "A reliable core routine is simple: Morning = Gentle Cleanser → Optional Serum → "
            "Moisturizer → Broad-Spectrum Sunscreen. Evening = Cleanser → Targeted Treatment (if "
            f"needed) → Barrier Moisturizer.{context_note}"
        )

    return (
        "For everyday skincare, focus on three fundamentals: a gentle cleanser, a barrier-supporting "
        "moisturizer, and daily broad-spectrum SPF 30+. Introduce one new product at a time and "
        "patch test. For persistent rashes, painful acne, or medical concerns, consult a qualified "
        f"dermatologist.{context_note}"
    )


@app.post("/api/v1/chat/ask")
def ask_lumi_ai(payload: ChatRequest):
    if not payload.message.strip():
        return {
            "reply": "Please enter a skincare question about ingredients, routines, or your recent image check.",
            "is_prototype": True,
            "source": "prototype_assistant",
        }

    reply = _prototype_skincare_reply(payload)
    return {
        "reply": reply,
        "is_prototype": True,
        "source": "prototype_assistant",
        "disclaimer": "Prototype skincare companion only. Not medical or dermatological advice.",
    }
