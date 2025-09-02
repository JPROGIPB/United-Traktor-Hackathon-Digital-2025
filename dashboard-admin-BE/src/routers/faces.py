from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
import os
import shutil
from models.face_recognition_model import get_face_model


router = APIRouter()


@router.post("/register")
async def register_face(name: str = Form(...), image: UploadFile = File(...)):
    if not name:
        raise HTTPException(status_code=400, detail="name is required")

    # Ensure faces directory exists
    model = get_face_model()
    faces_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'data', 'faces'))
    if not os.path.exists(faces_dir):
        os.makedirs(faces_dir)

    # Save the uploaded file
    safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '_', '-')).rstrip()
    dest_path = os.path.join(faces_dir, f"{safe_name}.jpg")
    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    # Reload model database
    model.reload()

    return JSONResponse({
        "success": True,
        "message": f"Registered face for {safe_name}",
        "filename": os.path.basename(dest_path)
    })


