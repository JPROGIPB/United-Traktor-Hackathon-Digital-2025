from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import base64
import numpy as np
import cv2
from ..models.face_model import get_model
from ..models.db_models import Detection, Employee
from ..db import get_db
from sqlalchemy.orm import Session

router = APIRouter()
model = get_model()


class ImageRequest(BaseModel):
    image: str  # base64 (with or without data: prefix)


def _b64_to_img(data: str):
    if 'base64,' in data:
        data = data.split('base64,')[1]
    raw = base64.b64decode(data)
    arr = np.frombuffer(raw, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    return img


@router.post('/anti-spoof/check')
def anti_spoof_check(req: ImageRequest, db: Session = Depends(get_db)):
    try:
        img = _b64_to_img(req.image)
        if img is None:
            raise HTTPException(status_code=400, detail='invalid image')
        _, faces = model.process_frame(img)
        if not faces:
            return JSONResponse({'success': True, 'count': 0, 'liveness': None})
        best = max(faces, key=lambda f: f.get('liveness', {}).get('score', 0.0))

        # Optional: log detection
        try:
            name = best.get('name', 'Unknown')
            person = db.query(Employee).filter(Employee.name == name).first()
            rec = Detection(
                person_id=person.id if person else None,
                name=name,
                confidence=float(best.get('confidence', 0.0)),
                liveness_score=float(best['liveness']['score']),
                liveness_label=str(best['liveness']['label']),
                meta={}
            )
            db.add(rec)
            db.commit()
        except Exception:
            pass

        return JSONResponse({'success': True, 'count': len(faces), 'liveness': best['liveness'], 'faces': faces})
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


