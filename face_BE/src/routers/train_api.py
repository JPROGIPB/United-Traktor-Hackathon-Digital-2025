import os
from fastapi import APIRouter, UploadFile, File, HTTPException
from src.models.face_model import FaceRecognitionModel

router = APIRouter()

UPLOAD_DIR = "dataset"  # simpan file di folder dataset

@router.post("/")
async def train_model(file: UploadFile = File(...)):
    try:
        # Pastikan folder dataset ada
        os.makedirs(UPLOAD_DIR, exist_ok=True)

        # Simpan file ke dataset (1 file = 1 person, bisa di-custom)
        save_path = os.path.join(UPLOAD_DIR, file.filename)
        with open(save_path, "wb") as f:
            f.write(await file.read())

        # Inisialisasi dan train model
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
