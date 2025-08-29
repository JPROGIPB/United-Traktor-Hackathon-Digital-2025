from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import numpy as np
import cv2
from PIL import Image
import io
import base64
from models.face_recognition_model import FaceRecognitionModel

router = APIRouter()
face_model = FaceRecognitionModel()

class ImageRequest(BaseModel):
    image: str

@router.post("/detect-faces")
async def detect_faces(request: ImageRequest):
    try:
        image_data = request.image.split(',')[1]
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))
        frame = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        faces = face_model.process_frame(frame)
        return JSONResponse({
            "success": True,
            "faces": faces,
            "count": len(faces)
        })
    except Exception as e:
        print(f"Error processing image: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))