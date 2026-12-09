"""
Server-side OCR fallback endpoint for meter reading images.
Uses OpenCV (deskew, CLAHE contrast, morphological cleanup) + pytesseract.
"""

from __future__ import annotations

import io
import re
from typing import Optional

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile
from PIL import Image
from pydantic import BaseModel

try:
    import cv2
except ImportError:  # pragma: no cover
    cv2 = None

try:
    import pytesseract
except ImportError:  # pragma: no cover
    pytesseract = None

router = APIRouter(prefix="/ocr", tags=["OCR"])


class MeterOcrResponse(BaseModel):
    reading: Optional[float]
    raw_text: str
    confidence: str
    engine: str


def _preprocess_meter_image(image_bytes: bytes) -> np.ndarray:
    """Apply grayscale, CLAHE contrast, deskew, and morphological cleanup."""
    pil_img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = np.array(pil_img)

    if cv2 is None:
        return img

    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

    # CLAHE contrast enhancement for uneven meter lighting
    clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)

    # Denoise slightly before thresholding
    blurred = cv2.GaussianBlur(enhanced, (3, 3), 0)

    # Adaptive threshold
    thresh = cv2.adaptiveThreshold(
        blurred,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        10,
    )

    # Deskew using non-zero pixel orientation
    coords = np.column_stack(np.where(thresh > 0))
    if len(coords) > 0:
        angle = cv2.minAreaRect(coords)[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
        if abs(angle) > 0.5 and abs(angle) < 15:
            h, w = thresh.shape[:2]
            center = (w // 2, h // 2)
            matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
            thresh = cv2.warpAffine(
                thresh,
                matrix,
                (w, h),
                flags=cv2.INTER_CUBIC,
                borderMode=cv2.BORDER_REPLICATE,
            )

    # Morphological opening to remove small speckles
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (2, 2))
    cleaned = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)
    return cleaned


@router.post("/meter", response_model=MeterOcrResponse)
async def extract_meter_reading(file: UploadFile = File(...)) -> MeterOcrResponse:
    """Extract numeric meter reading from an uploaded image."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image file.")

    if pytesseract is None:
        raise HTTPException(
            status_code=503,
            detail="pytesseract is not installed on the server.",
        )

    processed = _preprocess_meter_image(image_bytes)
    pil_processed = Image.fromarray(processed)

    raw_text = pytesseract.image_to_string(
        pil_processed,
        config="--psm 7 -c tessedit_char_whitelist=0123456789.",
    ).strip()

    match = re.search(r"\d+(?:\.\d+)?", raw_text)
    reading = float(match.group(0)) if match else None

    return MeterOcrResponse(
        reading=reading,
        raw_text=raw_text,
        confidence="high" if reading is not None else "low",
        engine="opencv+pytesseract" if cv2 is not None else "pytesseract",
    )
