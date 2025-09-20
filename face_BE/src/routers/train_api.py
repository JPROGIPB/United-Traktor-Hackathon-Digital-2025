from fastapi import APIRouter, UploadFile, File
from fastapi.responses import JSONResponse
import os
from src.models.face_model import FaceRecognitionModel

router = APIRouter()

MODEL_PATH = "src/models/face_model.pkl"
DATASET_DIR = "dataset"

os.makedirs(DATASET_DIR, exist_ok=True)

@router.post("/train")
async def train_model(file: UploadFile = File(...), person_name: str = "unknown"):
    person_folder = os.path.join(DATASET_DIR, person_name)
    os.makedirs(person_folder, exist_ok=True)

    save_path = os.path.join(person_folder, file.filename)
    with open(save_path, "wb") as f:
        f.write(await file.read())

    # Train ulang
    model = FaceRecognitionModel(model_path=MODEL_PATH)
    success = model.train(DATASET_DIR)

    if success:
        info = model.get_model_info()
        return {
            "message": f"Training selesai dengan {file.filename}",
            "total_encodings": info["total_encodings"],
            "known_persons": info["known_persons"]
        }
    else:
        return JSONResponse({"error": "Training gagal"}, status_code=500)
