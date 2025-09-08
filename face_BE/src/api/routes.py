from fastapi import APIRouter, HTTPException, Response, Request
from fastapi.responses import StreamingResponse
import cv2
import numpy as np
from typing import Dict, List
import json
import base64
from src.models.face_model import FaceRecognitionModel
import asyncio
import time

router = APIRouter()

# Global model instance
face_model = FaceRecognitionModel()

class FaceRecognitionStream:
    def __init__(self):
        self.is_streaming = False
        self.current_frame = None
        self.current_results = []
        self.frame_count = 0
        
    def start_camera(self):
        """Start camera capture"""
        self.cap = cv2.VideoCapture(0)
        if not self.cap.isOpened():
            raise RuntimeError("Cannot open camera")
        
        # Set camera properties untuk performance
        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        self.cap.set(cv2.CAP_PROP_FPS, 30)
        
        self.is_streaming = True
        return True
    
    def stop_camera(self):
        """Stop camera capture"""
        self.is_streaming = False
        if hasattr(self, 'cap'):
            self.cap.release()
    
    def generate_frames(self):
        """Generate frames untuk streaming"""
        while self.is_streaming:
            try:
                success, frame = self.cap.read()
                if not success:
                    break
                
                # Process setiap N frame untuk performance
                process_frame = (self.frame_count % 3 == 0)  # Process every 3rd frame
                
                # Face recognition
                if face_model.is_loaded:
                    processed_frame, results = face_model.predict(frame, skip_frame=not process_frame)
                    self.current_results = results
                else:
                    processed_frame = frame
                    self.current_results = []
                
                self.current_frame = processed_frame
                self.frame_count += 1
                
                # Encode frame
                ret, buffer = cv2.imencode('.jpg', processed_frame, 
                                         [cv2.IMWRITE_JPEG_QUALITY, 85])
                if not ret:
                    continue
                
                frame_data = buffer.tobytes()
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame_data + b'\r\n')
                
                # Small delay untuk control FPS
                time.sleep(0.033)  # ~30 FPS
                
            except Exception as e:
                print(f"Error in frame generation: {e}")
                break
    
    def get_current_results(self):
        """Get current recognition results"""
        return self.current_results

# Global stream instance
stream = FaceRecognitionStream()

@router.on_event("startup")
async def startup_event():
    """Load model saat startup"""
    print("Loading face recognition model...")
    success = face_model.load_model()
    if success:
        print("Model loaded successfully!")
        face_model.optimize_for_streaming(True)
    else:
        print("Warning: Model not found. Please train the model first.")

@router.on_event("shutdown")
async def shutdown_event():
    """Cleanup saat shutdown"""
    stream.stop_camera()

@router.get("/")
async def root():
    """Health check endpoint"""
    return {"message": "Face Recognition API is running", "status": "healthy"}

@router.get("/model/info")
async def get_model_info():
    """Get model information"""
    return face_model.get_model_info()

@router.post("/model/retrain")
async def retrain_model(dataset_path: str = "dataset"):
    """Retrain model dengan dataset baru"""
    try:
        # Stop streaming saat retrain
        was_streaming = stream.is_streaming
        if was_streaming:
            stream.stop_camera()
        
        success = face_model.train(dataset_path)
        
        # Restart streaming jika sebelumnya aktif
        if was_streaming:
            stream.start_camera()
        
        if success:
            return {"message": "Model retrained successfully", "success": True}
        else:
            raise HTTPException(status_code=400, detail="Training failed")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retraining error: {str(e)}")

@router.get("/stream/start")
async def start_stream():
    """Start video stream"""
    try:
        if not face_model.is_loaded:
            raise HTTPException(status_code=400, detail="Model not loaded. Please train the model first.")
        
        if stream.is_streaming:
            return {"message": "Stream already running", "status": "active"}
        
        stream.start_camera()
        return {"message": "Stream started", "status": "active"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start stream: {str(e)}")

@router.get("/stream/stop")
async def stop_stream():
    """Stop video stream"""
    stream.stop_camera()
    return {"message": "Stream stopped", "status": "inactive"}

@router.get("/stream/status")
async def get_stream_status():
    """Get stream status"""
    return {
        "is_streaming": stream.is_streaming,
        "model_loaded": face_model.is_loaded,
        "frame_count": stream.frame_count
    }

@router.get("/stream/video")
async def video_stream():
    """Video stream endpoint untuk web"""
    if not face_model.is_loaded:
        raise HTTPException(status_code=400, detail="Model not loaded")
    
    if not stream.is_streaming:
        try:
            stream.start_camera()
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Cannot start camera: {str(e)}")
    
    return StreamingResponse(
        stream.generate_frames(),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

@router.get("/recognition/results")
async def get_recognition_results():
    """Get current recognition results"""
    if not stream.is_streaming:
        return {"results": [], "message": "Stream not active"}
    
    results = stream.get_current_results()
    return {
        "results": results,
        "count": len(results),
        "timestamp": time.time()
    }

@router.post("/recognition/analyze_frame")
async def analyze_frame(frame_data: dict):
    """Analyze single frame (base64 encoded)"""
    try:
        if not face_model.is_loaded:
            raise HTTPException(status_code=400, detail="Model not loaded")
        
        # Decode base64 image
        image_data = base64.b64decode(frame_data["image"])
        nparr = np.frombuffer(image_data, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            raise HTTPException(status_code=400, detail="Invalid image data")
        
        # Process frame
        processed_frame, results = face_model.predict(frame)
        
        # Encode processed frame back to base64
        ret, buffer = cv2.imencode('.jpg', processed_frame)
        if ret:
            processed_image_b64 = base64.b64encode(buffer).decode('utf-8')
        else:
            processed_image_b64 = None
        
        return {
            "results": results,
            "processed_image": processed_image_b64,
            "success": True
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis error: {str(e)}")

@router.get("/persons/known")
async def get_known_persons():
    """Get list of known persons"""
    if not face_model.is_loaded:
        return {"persons": [], "message": "Model not loaded"}
    
    persons = face_model.get_known_persons()
    return {
        "persons": persons,
        "count": len(persons)
    }