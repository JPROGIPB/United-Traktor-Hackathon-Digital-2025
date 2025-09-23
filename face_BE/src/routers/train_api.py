from fastapi import APIRouter, UploadFile, File, HTTPException
import os
from src.models.face_model import FaceRecognitionModel

router = APIRouter()
UPLOAD_DIR = "dataset"

@router.post("/")   # <- perhatikan, HARUS "/"
async def train_model(file: UploadFile = File(...)):
    try:
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        save_path = os.path.join(UPLOAD_DIR, file.filename)
        with open(save_path, "wb") as f:
            f.write(await file.read())

        model_path = "src/models/face_model.pkl"
        model = FaceRecognitionModel(model_path=model_path)
        success = model.train(UPLOAD_DIR)

        if not success:
            raise HTTPException(status_code=500, detail="Training failed")

        info = model.get_model_info()
        return {
            "message": f"Training completed. File {file.filename} uploaded",
            "total_encodings": info["total_encodings"],
            "known_persons": info["known_persons"],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
