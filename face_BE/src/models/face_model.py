import cv2
import numpy as np
from typing import List, Dict, Optional, Tuple
from src.utils.face_utils import FaceUtils
import threading
import time

class FaceRecognitionModel:
    def __init__(self, model_path: str = "src/models/face_model.pkl"):
        self.model_path = model_path
        self.known_encodings = []
        self.known_names = []
        self.is_loaded = False
        self.last_recognition_time = 0
        self.recognition_interval = 0.1  # Process every 100ms untuk anti lag
        self._lock = threading.Lock()
        
    def load_model(self) -> bool:
        """Load pre-trained model"""
        try:
            with self._lock:
                encodings, names = FaceUtils.load_model(self.model_path)
                if encodings and names:
                    self.known_encodings = encodings
                    self.known_names = names
                    self.is_loaded = True
                    print(f"Model loaded successfully with {len(encodings)} face encodings")
                    return True
                else:
                    print("No model found or model is empty")
                    return False
        except Exception as e:
            print(f"Error loading model: {e}")
            return False
    
    def train(self, dataset_path: str) -> bool:
        """Train model dari dataset"""
        try:
            print("Starting training...")
            encodings, names = FaceUtils.prepare_dataset(dataset_path)
            
            if not encodings:
                print("No faces found in dataset")
                return False
            
            with self._lock:
                self.known_encodings = encodings
                self.known_names = names
                self.is_loaded = True
            
            # Save model
            FaceUtils.save_model(encodings, names, self.model_path)
            print("Training completed successfully")
            return True
            
        except Exception as e:
            print(f"Error during training: {e}")
            return False
    
    def predict(self, frame: np.ndarray, skip_frame: bool = False) -> Tuple[np.ndarray, List[Dict]]:
        """Predict faces dalam frame dengan optimasi performance"""
        if not self.is_loaded:
            return frame, []
        
        current_time = time.time()
        results = []
        
        # Skip frame processing untuk performance jika belum waktunya
        if not skip_frame and (current_time - self.last_recognition_time) > self.recognition_interval:
            try:
                with self._lock:
                    results = FaceUtils.recognize_faces(
                        frame, self.known_encodings, self.known_names, tolerance=0.5
                    )
                self.last_recognition_time = current_time
                self._last_results = results  # Cache hasil terakhir
            except Exception as e:
                print(f"Error in prediction: {e}")
                results = getattr(self, '_last_results', [])
        else:
            # Gunakan hasil terakhir jika skip frame
            results = getattr(self, '_last_results', [])
        
        # Draw bounding boxes
        try:
            output_frame = FaceUtils.draw_face_boxes(frame.copy(), results)
        except Exception as e:
            print(f"Error drawing boxes: {e}")
            output_frame = frame
        
        return output_frame, results
    
    def get_known_persons(self) -> List[str]:
        """Get list nama orang yang dikenal model"""
        if not self.is_loaded:
            return []
        return list(set(self.known_names))
    
    def add_person_encoding(self, name: str, encoding: np.ndarray):
        """Tambah encoding baru untuk person tertentu"""
        with self._lock:
            self.known_encodings.append(encoding)
            self.known_names.append(name)
    
    def get_model_info(self) -> Dict:
        """Get informasi model"""
        return {
            'is_loaded': self.is_loaded,
            'total_encodings': len(self.known_encodings),
            'known_persons': self.get_known_persons(),
            'model_path': self.model_path
        }
    
    def optimize_for_streaming(self, enable: bool = True):
        """Optimize model untuk streaming"""
        if enable:
            self.recognition_interval = 0.2  # Process setiap 200ms
        else:
            self.recognition_interval = 0.05  # Process setiap 50ms