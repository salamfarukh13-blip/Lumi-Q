import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import cv2
import numpy as np
from bson import ObjectId
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.database import database_is_connected, get_database

router = APIRouter()
logger = logging.getLogger("lumiq.scan")
MAX_IMAGE_BYTES = 8 * 1024 * 1024


def _clamp(value: float, low: float = 0, high: float = 100) -> int:
    return int(max(low, min(high, round(float(value)))))


def _box_from_form(raw: Optional[str], width: int, height: int):
    if not raw:
        return None
    try:
        data = json.loads(raw)
        x, y = float(data["x"]), float(data["y"])
        w, h = float(data["width"]), float(data["height"])
        # Frontend normalized boxes use values between 0 and 1.
        if max(abs(x), abs(y), abs(w), abs(h)) <= 1.5:
            x, w = x * width, w * width
            y, h = y * height, h * height
        x1, y1 = max(0, int(x)), max(0, int(y))
        x2, y2 = min(width, int(x + w)), min(height, int(y + h))
        if x2 <= x1 or y2 <= y1:
            return None
        return x1, y1, x2, y2
    except (ValueError, TypeError, KeyError, json.JSONDecodeError):
        return None


def _product_payload(doc: Dict[str, Any], index: int) -> Dict[str, Any]:
    product_id = doc.get("_id")
    ingredients = doc.get("ingredients") or doc.get("key_ingredients") or []
    return {
        "id": index + 1,
        "slug": str(doc.get("slug") or product_id or f"product-{index+1}"),
        "name": str(doc.get("product_name") or doc.get("name") or "Skincare product"),
        "brand": str(doc.get("brand_name") or doc.get("brand") or "Lumi Q"),
        "category": str(doc.get("category") or "Skincare"),
        "price_inr": float(doc.get("discount_price") or doc.get("price_inr") or doc.get("price") or 0),
        "tag": str(doc.get("tag") or doc.get("clinical_purpose") or "Skincare support"),
        "desc": str(doc.get("description") or doc.get("desc") or ""),
        "ingredients": [str(x) for x in ingredients],
        "reason": str(doc.get("reason") or doc.get("clinical_purpose") or ""),
        "safety_badges": [str(x) for x in (doc.get("safety_badges") or [])],
        "is_sample": bool(doc.get("is_sample", False)),
        "image_url": doc.get("image_url"),
        "product_url": doc.get("product_url"),
    }


@router.get("/products")
def list_products():
    if not database_is_connected():
        return {"products": [], "source": "mongodb_unavailable"}
    try:
        docs = list(
            get_database().products.find({"is_active": {"$ne": False}})
            .sort("created_at", -1).limit(100)
        )
        return {"products": [_product_payload(d, i) for i, d in enumerate(docs)], "source": "mongodb"}
    except Exception:
        logger.exception("Unable to load product catalog")
        raise HTTPException(status_code=503, detail="Product catalog is temporarily unavailable")


@router.post("/analyze")
async def analyze_scan(
    image: UploadFile = File(...),
    face_box: Optional[str] = Form(default=None),
    region_boxes: Optional[str] = Form(default=None),
):
    if image.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=415, detail="Upload a JPG, PNG, or WEBP image.")

    raw = await image.read(MAX_IMAGE_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="The uploaded image is empty.")
    if len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image is too large. Maximum size is 8 MB.")

    encoded = np.frombuffer(raw, dtype=np.uint8)
    frame = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(status_code=400, detail="The image could not be decoded.")

    height, width = frame.shape[:2]
    if min(width, height) < 160:
        raise HTTPException(status_code=422, detail="Use a clearer image at least 160 pixels wide and high.")

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    contrast = float(np.std(gray))
    quality_issues: List[str] = []
    if brightness < 55:
        quality_issues.append("Image looks too dark; try brighter, even lighting.")
    elif brightness > 205:
        quality_issues.append("Image looks overexposed; avoid direct flash or strong sunlight.")
    if sharpness < 18:
        quality_issues.append("Image may be blurry; hold the camera steady.")
    if contrast < 18:
        quality_issues.append("Image has low contrast; use soft, even lighting.")

    roi = _box_from_form(face_box, width, height)
    faces_detected = 0
    method = "opencv_haar"
    if roi:
        x1, y1, x2, y2 = roi
        faces_detected = 1
        method = "mediapipe_assisted"
    else:
        cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        detector = cv2.CascadeClassifier(cascade_path)
        found = detector.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(70, 70))
        faces_detected = len(found)
        if faces_detected == 0:
            raise HTTPException(
                status_code=422,
                detail="No clear face was detected. Try a front-facing photo with your full face visible."
            )
        # Use the largest detected face.
        fx, fy, fw, fh = max(found, key=lambda b: int(b[2]) * int(b[3]))
        x1, y1, x2, y2 = int(fx), int(fy), int(fx + fw), int(fy + fh)

    face = frame[y1:y2, x1:x2]
    if face.size == 0:
        raise HTTPException(status_code=422, detail="Could not isolate the face region. Please try another image.")

    # These are image-derived appearance proxies, not direct measurements of skin biology.
    face_hsv = cv2.cvtColor(face, cv2.COLOR_BGR2HSV)
    face_gray = cv2.cvtColor(face, cv2.COLOR_BGR2GRAY)
    mean_h, mean_s, mean_v = [float(v) for v in cv2.mean(face_hsv)[:3]]
    face_sharpness = float(cv2.Laplacian(face_gray, cv2.CV_64F).var())
    red_share = float(np.mean(face[:, :, 2] / (face[:, :, 0] + face[:, :, 1] + face[:, :, 2] + 1.0)))
    texture_variation = float(np.std(face_gray))

    oiliness = _clamp((mean_s - 35) * 1.25 + (mean_v - 100) * 0.18)
    dryness = _clamp((145 - mean_v) * 0.55 + (35 - mean_s) * 0.55)
    redness = _clamp((red_share - 0.34) * 350)
    pigmentation = _clamp((125 - mean_v) * 0.65 + contrast * 0.12)
    texture = _clamp(texture_variation * 1.35 + max(0, 30 - face_sharpness) * 0.25)
    pores = _clamp(texture * 0.72 + oiliness * 0.18)
    metrics = {
        "oiliness": oiliness, "dryness": dryness, "redness": redness,
        "pigmentation": pigmentation, "texture": texture, "poreAppearance": pores,
        "underEyeContrast": _clamp(pigmentation * 0.7),
        "brightnessIndex": _clamp(mean_v / 2.55),
        "hydrationGlow": _clamp(100 - dryness),
        "tZoneBalance": _clamp(100 - oiliness * 0.45),
    }

    if oiliness > 62 and dryness > 55:
        appearance = "Combination Appearance"
    elif oiliness > 62:
        appearance = "Oil-prone Appearance"
    elif dryness > 62:
        appearance = "Dryness-prone Appearance"
    else:
        appearance = "Balanced Appearance"

    routine = [
        {"time": "AM", "category": "Cleanser", "name": "Gentle cleanser", "description": "Cleanse gently without scrubbing.", "frequency": "Every morning"},
        {"time": "AM", "category": "Moisturizer", "name": "Barrier-support moisturizer", "description": "Apply a comfortable layer to support skin comfort.", "frequency": "Every morning"},
        {"time": "AM", "category": "Sunscreen", "name": "Broad-spectrum SPF 30+", "description": "Apply as directed and reapply during outdoor exposure.", "frequency": "Every morning"},
        {"time": "PM", "category": "Cleanser", "name": "Gentle cleanser", "description": "Remove sunscreen and daily buildup.", "frequency": "Every evening"},
        {"time": "PM", "category": "Moisturizer", "name": "Barrier-support moisturizer", "description": "Use a comfortable layer overnight.", "frequency": "Every evening"},
    ]

    products = []
    if database_is_connected():
        try:
            docs = list(get_database().products.find({"is_active": {"$ne": False}}).limit(8))
            products = [_product_payload(d, i) for i, d in enumerate(docs)]
        except Exception:
            logger.exception("Product lookup failed during scan")

    confidence = _clamp(45 + (20 if not quality_issues else 0) + min(15, sharpness / 20), 0, 80)
    scan_id = str(uuid.uuid4())
    return {
        "scan_id": scan_id,
        "confidence_score": confidence,
        "image_quality_score": _clamp((min(255, brightness) / 255 * 40) + min(60, sharpness / 5)),
        "skin_type": appearance,
        "appearance_summary": appearance,
        "quality": {
            "label": "Needs better lighting" if quality_issues else "Usable lighting",
            "brightness": round(brightness, 2), "brightness_pct": _clamp(brightness / 2.55),
            "sharpness": round(sharpness, 2), "sharpness_score": _clamp(sharpness / 5),
            "contrast": round(contrast, 2), "is_valid": not quality_issues, "issues": quality_issues,
        },
        "face_detection": {
            "faces_detected": faces_detected, "method": method,
            "landmarks_used": bool(face_box), "face_box": {
                "x": x1 / width, "y": y1 / height,
                "width": (x2 - x1) / width, "height": (y2 - y1) / height,
            },
        },
        "visual_signals": {
            "red_channel_share": round(red_share * 100, 2),
            "contrast": round(contrast, 2),
            "shine_index": oiliness, "tone_variation": pigmentation,
            "texture_variation": texture,
        },
        "metrics": metrics,
        "categories": [
            {"key": "oiliness", "name": "Surface shine appearance", "score": oiliness, "level": "Elevated" if oiliness > 60 else "Moderate", "target_region": "T-zone", "summary": "Image-derived shine proxy."},
            {"key": "dryness", "name": "Dryness appearance", "score": dryness, "level": "Elevated" if dryness > 60 else "Moderate", "target_region": "Cheeks", "summary": "Image-derived visual proxy; not a hydration measurement."},
            {"key": "redness", "name": "Redness appearance", "score": redness, "level": "Elevated" if redness > 60 else "Moderate", "target_region": "Cheeks", "summary": "Color variation in the captured image."},
        ],
        "key_observations": [
            {"text": "Results are experimental visual estimates and can change with lighting, camera and makeup.", "severity": "low"},
            {"text": "Use the questionnaire and your own skin experience alongside these image observations.", "severity": "low"},
        ],
        "facial_regions": [
            {"region": "Full face", "status": "Estimated", "shine_level": oiliness, "redness_level": redness, "tone_variation": pigmentation, "texture_variation": texture, "brightness": _clamp(mean_v / 2.55), "observation": "Computer-vision appearance estimates only."}
        ],
        "routine": routine,
        "products": products,
        "ai_explanation": "Lumi Q has generated experimental image-based appearance observations. These are not clinical measurements or a medical diagnosis. Use the routine as general cosmetic guidance and consult a dermatologist for persistent or concerning symptoms.",
        "note": "Experimental computer-vision observations; not a dermatological diagnosis.",
        "disclaimer": "Not medical advice. Image-based appearance estimates are affected by lighting, camera quality, angle and makeup.",
        "dimensions": {"width": width, "height": height},
    }
