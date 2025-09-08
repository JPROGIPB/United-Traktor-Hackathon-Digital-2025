from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse
import cv2
import numpy as np
from models.face_recognition_model import get_face_model
import base64
from pydantic import BaseModel
from typing import Optional

router = APIRouter()
model = get_face_model()

# Model untuk menerima base64 image data
class ImageRequest(BaseModel):
    image: str  # base64 encoded image

# Helper function to convert base64 to cv2 image
def base64_to_cv2_image(base64_string):
    try:
        # Remove data:image/jpeg;base64, prefix if exists
        if 'base64,' in base64_string:
            base64_string = base64_string.split('base64,')[1]
        
        # Decode base64
        img_data = base64.b64decode(base64_string)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image data: {str(e)}")

@router.post("/detect-faces")
async def detect_faces_from_file(image: UploadFile = File(...)):
    """
    Detect faces from uploaded image file
    """
    try:
        # Read uploaded file
        contents = await image.read()
        nparr = np.frombuffer(contents, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            raise HTTPException(status_code=400, detail="Invalid image format")
        
        # Process frame with face recognition model
        faces = model.process_frame(frame)
        
        return JSONResponse({
            "success": True,
            "faces": faces,
            "count": len(faces),
            "message": f"Detected {len(faces)} face(s)"
        })
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Face detection failed: {str(e)}")

@router.post("/detect-faces-base64")
async def detect_faces_from_base64(request: ImageRequest):
    """
    Detect faces from base64 encoded image
    This matches MLService.detectFaces() method
    """
    try:
        # Convert base64 to cv2 image
        frame = base64_to_cv2_image(request.image)
        
        if frame is None:
            raise HTTPException(status_code=400, detail="Invalid image data")
        
        # Process frame with face recognition model
        faces = model.process_frame(frame)
        
        return JSONResponse({
            "success": True,
            "faces": faces,
            "count": len(faces),
            "message": f"Detected {len(faces)} face(s)"
        })
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Face detection failed: {str(e)}")