from fastapi import APIRouter, UploadFile, File, HTTPException, Form
import os
import face_recognition
from PIL import Image
import numpy as np
from src.models.face_model import FaceRecognitionModel
import json
from datetime import datetime

# Try to import firebase_service, but make it optional
try:
    from src.firebase_service import firebase_service
    FIREBASE_AVAILABLE = True
except Exception as e:
    print(f"Firebase not available: {e}")
    FIREBASE_AVAILABLE = False

router = APIRouter()
UPLOAD_DIR = "dataset"
METADATA_FILE = "training_metadata.json"

def save_metadata_locally(name: str, save_path: str):
    """Save training metadata to local JSON file as fallback"""
    try:
        metadata = {}
        if os.path.exists(METADATA_FILE):
            with open(METADATA_FILE, 'r') as f:
                metadata = json.load(f)
        
        if 'persons' not in metadata:
            metadata['persons'] = []
        
        # Add new person record
        person_record = {
            "name": name,
            "image_path": save_path,
            "trained": True,
            "created_at": datetime.now().isoformat()
        }
        metadata['persons'].append(person_record)
        
        # Save back to file
        with open(METADATA_FILE, 'w') as f:
            json.dump(metadata, f, indent=2)
        
        print(f"Metadata saved locally for {name}")
        return True
    except Exception as e:
        print(f"Error saving metadata locally: {e}")
        return False

def save_to_firebase_or_fallback(name: str, save_path: str):
    """Try to save to Firebase, fallback to local storage"""
    if FIREBASE_AVAILABLE:
        try:
            person_doc_id = firebase_service.add_document("persons", {
                "name": name,
                "image_path": save_path,
                "trained": False,
            })
            if person_doc_id:
                firebase_service.update_document("persons", person_doc_id, {"trained": True})
            return True, "firebase"
        except Exception as e:
            print(f"Firebase save failed: {e}")
            # Fallback to local
            return save_metadata_locally(name, save_path), "local"
    else:
        # Use local storage
        return save_metadata_locally(name, save_path), "local"

@router.post("/")   # <- perhatikan, HARUS "/"
async def train_model(name: str = Form(...), file: UploadFile = File(...)):
    try:
        # Ensure base and person-specific directories exist
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        person_dir = os.path.join(UPLOAD_DIR, name)
        os.makedirs(person_dir, exist_ok=True)

        # Save uploaded file into person's folder
        save_path = os.path.join(person_dir, file.filename)
        with open(save_path, "wb") as f:
            f.write(await file.read())

        # Save metadata (Firebase or local fallback)
        metadata_saved, storage_type = save_to_firebase_or_fallback(name, save_path)
        if not metadata_saved:
            print(f"Warning: Could not save metadata for {name}")

        # Extract face encoding from the new image
        try:
            # Load and process the image
            image = Image.open(save_path).convert("RGB")
            image_array = np.array(image)
            
            # Get face encodings
            face_encodings = face_recognition.face_encodings(image_array)
            
            if not face_encodings:
                raise HTTPException(status_code=400, detail="No face found in the uploaded image")
            
            # Use the first face found
            new_encoding = face_encodings[0]
            
            # Load existing model or create new one
            model_path = "src/models/face_model.pkl"
            model = FaceRecognitionModel(model_path=model_path)
            
            # Try to load existing model
            if not model.load_model():
                print("No existing model found, creating new one...")
                # If no model exists, train from scratch with current dataset
                success = model.train(UPLOAD_DIR)
                if not success:
                    raise HTTPException(status_code=500, detail="Initial training failed")
            else:
                # Add new person to existing model (incremental training)
                model.add_person_encoding(name, new_encoding)
                
                # Save updated model
                from src.utils.face_utils import FaceUtils
                FaceUtils.save_model(model.known_encodings, model.known_names, model_path)
                print(f"Added {name} to existing model")

        except Exception as encoding_error:
            print(f"Error processing face encoding: {encoding_error}")
            # Fallback to full retraining
            model_path = "src/models/face_model.pkl"
            model = FaceRecognitionModel(model_path=model_path)
            success = model.train(UPLOAD_DIR)
            if not success:
                raise HTTPException(status_code=500, detail="Training failed")

        # Metadata already marked as trained in save_to_firebase_or_fallback function

        info = model.get_model_info()
        return {
            "message": f"Incremental training completed for {name}. File {file.filename} uploaded",
            "name": name,
            "file_saved": save_path,
            "total_encodings": info["total_encodings"],
            "known_persons": info["known_persons"],
            "training_type": "incremental" if len(info["known_persons"]) > 1 else "initial",
            "storage_type": storage_type
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/incremental")
async def incremental_train(name: str = Form(...), file: UploadFile = File(...)):
    """Incremental training - hanya tambah wajah baru tanpa retrain semua"""
    try:
        # Ensure base and person-specific directories exist
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        person_dir = os.path.join(UPLOAD_DIR, name)
        os.makedirs(person_dir, exist_ok=True)

        # Save uploaded file into person's folder
        save_path = os.path.join(person_dir, file.filename)
        with open(save_path, "wb") as f:
            f.write(await file.read())

        # Save metadata (Firebase or local fallback)
        metadata_saved, storage_type = save_to_firebase_or_fallback(name, save_path)
        if not metadata_saved:
            print(f"Warning: Could not save metadata for {name}")

        # Load and process the new image
        image = Image.open(save_path).convert("RGB")
        image_array = np.array(image)
        
        # Get face encodings
        face_encodings = face_recognition.face_encodings(image_array)
        
        if not face_encodings:
            raise HTTPException(status_code=400, detail="No face found in the uploaded image")
        
        # Use the first face found
        new_encoding = face_encodings[0]
        
        # Load existing model
        model_path = "src/models/face_model.pkl"
        model = FaceRecognitionModel(model_path=model_path)
        
        if not model.load_model():
            raise HTTPException(status_code=400, detail="No existing model found. Please train initial model first.")
        
        # Add new person to existing model (incremental training)
        model.add_person_encoding(name, new_encoding)
        
        # Save updated model
        from src.utils.face_utils import FaceUtils
        FaceUtils.save_model(model.known_encodings, model.known_names, model_path)
        print(f"Added {name} to existing model (incremental)")

        # Metadata already marked as trained in save_to_firebase_or_fallback function

        info = model.get_model_info()
        return {
            "message": f"Incremental training completed for {name}",
            "name": name,
            "file_saved": save_path,
            "total_encodings": info["total_encodings"],
            "known_persons": info["known_persons"],
            "training_type": "incremental",
            "storage_type": storage_type
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/full-retrain")
async def full_retrain():
    """Full retrain dari semua data di dataset"""
    try:
        model_path = "src/models/face_model.pkl"
        model = FaceRecognitionModel(model_path=model_path)
        
        success = model.train(UPLOAD_DIR)
        if not success:
            raise HTTPException(status_code=500, detail="Full retraining failed")

        info = model.get_model_info()
        return {
            "message": "Full retraining completed successfully",
            "total_encodings": info["total_encodings"],
            "known_persons": info["known_persons"],
            "training_type": "full_retrain"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))