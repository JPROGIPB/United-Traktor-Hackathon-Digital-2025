import os
import cv2
import numpy as np
from PIL import Image
import face_recognition
from ..db import SessionLocal
from .db_models import FaceImage, Employee


class FaceModel:
    def __init__(self):
        self.known_face_encodings = []
        self.known_face_names = []
        self.faces_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'faces')
        os.makedirs(self.faces_dir, exist_ok=True)
        # Prefer DB faces; fallback to folder
        loaded = self.load_known_faces_from_db()
        if not loaded:
            self.load_known_faces()

    def load_known_faces(self):
        for image_file in os.listdir(self.faces_dir):
            if image_file.lower().endswith((".jpg", ".jpeg", ".png")):
                path = os.path.join(self.faces_dir, image_file)
                try:
                    img = Image.open(path).convert("RGB")
                    arr = np.array(img)
                    enc = face_recognition.face_encodings(arr)
                    if enc:
                        self.known_face_encodings.append(enc[0])
                        self.known_face_names.append(os.path.splitext(image_file)[0])
                except Exception:
                    pass

    def load_known_faces_from_db(self):
        try:
            db = SessionLocal()
            records = db.query(FaceImage, Employee).join(Employee, FaceImage.employee_id == Employee.id).all()
            self.known_face_encodings = []
            self.known_face_names = []
            for face, emp in records:
                try:
                    arr = np.frombuffer(face.image_data, np.uint8)
                    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
                    if img is None:
                        continue
                    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
                    enc = face_recognition.face_encodings(rgb)
                    if enc:
                        self.known_face_encodings.append(enc[0])
                        self.known_face_names.append(emp.name)
                except Exception:
                    continue
            return len(self.known_face_encodings) > 0
        except Exception:
            return False
        finally:
            try:
                db.close()
            except Exception:
                pass

    def process_frame(self, frame):
        small = cv2.resize(frame, (0, 0), fx=0.5, fy=0.5)
        rgb = cv2.cvtColor(small, cv2.COLOR_BGR2RGB)
        locs = face_recognition.face_locations(rgb)
        encs = face_recognition.face_encodings(rgb, locs)
        faces = []

        for (top, right, bottom, left), enc in zip(locs, encs):
            top, right, bottom, left = top * 2, right * 2, bottom * 2, left * 2

            name = "Unknown"
            conf = 0.0
            if self.known_face_encodings:
                matches = face_recognition.compare_faces(self.known_face_encodings, enc, tolerance=0.6)
                dists = face_recognition.face_distance(self.known_face_encodings, enc)
                i = int(np.argmin(dists))
                if matches[i]:
                    name = self.known_face_names[i]
                    conf = 1 - float(dists[i])

            live_score, live_label = self._liveness(frame, top, right, bottom, left)
            is_live = live_label == 'live' and live_score >= 0.65
            if not is_live:
                name = 'Spoof'
                conf = 0.0

            # Draw
            color = (0, 255, 0) if is_live else (0, 0, 255)
            cv2.rectangle(frame, (left, top), (right, bottom), color, 2)
            cv2.rectangle(frame, (left, bottom - 22), (right, bottom), color, -1)
            cv2.putText(frame, f"{name}", (left + 6, bottom - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 0), 2)
            cv2.rectangle(frame, (left, max(0, top - 20)), (left + 110, top), color, -1)
            cv2.putText(frame, f"{live_label}:{live_score:.2f}", (left + 4, top - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)

            faces.append({
                'location': {'top': int(top), 'right': int(right), 'bottom': int(bottom), 'left': int(left)},
                'name': name,
                'confidence': conf,
                'liveness': { 'score': float(live_score), 'label': live_label }
            })

        return frame, faces

    def _liveness(self, frame, top, right, bottom, left):
        try:
            h, w = frame.shape[:2]
            top = max(0, top); left = max(0, left)
            bottom = min(h - 1, bottom); right = min(w - 1, right)
            roi = frame[top:bottom, left:right]
            if roi.size == 0:
                return 0.5, 'unknown'

            gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
            gray = cv2.resize(gray, (96, 96))

            lap = cv2.Laplacian(gray, cv2.CV_64F).var()
            edges = cv2.Canny(gray, 60, 120)
            edge_density = float(np.count_nonzero(edges)) / float(edges.size)

            hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
            sat_std = float(np.std(hsv[:, :, 1])) / 255.0
            val_std = float(np.std(hsv[:, :, 2])) / 255.0

            f = np.fft.fft2(gray)
            fshift = np.fft.fftshift(f)
            mag = np.abs(fshift)
            H, W = gray.shape
            cy, cx = H // 2, W // 2
            Y, X = np.ogrid[:H, :W]
            dist = np.sqrt((Y - cy) ** 2 + (X - cx) ** 2)
            r0 = min(H, W) * 0.12
            high = mag[dist > r0].sum() + 1e-6
            total = mag.sum() + 1e-6
            highfreq_ratio = float(high / total)

            lap_score = min(lap / 160.0, 1.0)
            edge_score = min(edge_density / 0.22, 1.0)
            sat_score = min(sat_std / 0.20, 1.0)
            val_score = min(val_std / 0.25, 1.0)
            freq_score = min(highfreq_ratio / 0.65, 1.0)

            score = 0.35 * lap_score + 0.25 * edge_score + 0.15 * sat_score + 0.10 * val_score + 0.15 * freq_score
            label = 'live' if score >= 0.65 else 'spoof'
            return score, label
        except Exception:
            return 0.5, 'unknown'

# singleton
_instance = None

def get_model():
    global _instance
    if _instance is None:
        _instance = FaceModel()
    return _instance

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