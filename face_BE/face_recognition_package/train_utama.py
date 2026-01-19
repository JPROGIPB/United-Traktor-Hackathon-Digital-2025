import cv2
import face_recognition
import pickle
import time
from datetime import datetime
import os
import numpy as np

# Firebase
import firebase_admin
from firebase_admin import credentials, db

# ===== CONFIG =====
SERVICE_ACCOUNT_JSON = "serviceAccountKey.json"
DATABASE_URL = "https://merdekateam-hackaton-default-rtdb.asia-southeast1.firebasedatabase.app/"
VIDEO_SRC = 0
THRESHOLD_FACE = 0.45   # toleransi face recognition


class FaceRecognitionSystem:
    def __init__(self):
        """Initialize the face recognition system"""
        print("[INFO] Initializing Face Recognition System...")

        # Load face encodings
        self.data = self.load_encodings()

        # Initialize Firebase
        self.init_firebase()

        print("[INFO] System initialized successfully!")

    def load_encodings(self, path="encodings.pickle"):
        """Load face encodings from pickle file"""
        print(f"[DEBUG] Checking for encoding file: {path}")
        
        if not os.path.exists(path):
            print(f"[WARN] {path} not found. Looking for alternative...")
            alt_paths = ["EncodeFile.p", "face_encodings.pickle", "encodings.p"]
            for alt in alt_paths:
                print(f"[DEBUG] Trying: {alt}")
                if os.path.exists(alt):
                    path = alt
                    print(f"[INFO] Found: {alt}")
                    break
            else:
                print(f"[ERROR] No encoding file found in current directory: {os.getcwd()}")
                print("[ERROR] Available files:", os.listdir('.'))
                raise FileNotFoundError(f"[ERROR] No encoding file found. Please run train.py first.")
        
        print(f"[INFO] Loading encodings from: {path}")
        
        try:
            with open(path, "rb") as f:
                data = pickle.load(f)
            
            # Validasi struktur data
            if not isinstance(data, dict):
                raise ValueError("Invalid encoding file format (not a dict)")
            
            if "encodings" not in data or "names" not in data:
                raise ValueError("Invalid encoding file format (missing 'encodings' or 'names')")
            
            print(f"[INFO] Loaded {len(data['encodings'])} known faces from {path}")
            return data
            
        except Exception as e:
            print(f"[ERROR] Failed to load encodings: {e}")
            raise

    def init_firebase(self):
        """Initialize Firebase connection and create root if not exists"""
        try:
            if not os.path.exists(SERVICE_ACCOUNT_JSON):
                print(f"[WARN] Service account file not found: {SERVICE_ACCOUNT_JSON}")
                print("[WARN] Running without Firebase integration")
                self.firebase_enabled = False
                return

            if not firebase_admin._apps:
                cred = credentials.Certificate(SERVICE_ACCOUNT_JSON)
                firebase_admin.initialize_app(cred, {"databaseURL": DATABASE_URL})

            ref = db.reference('/')
            root = ref.get()

            # Cek dan buat root /detections jika belum ada
            if root is None:
                print('[INFO] Root database kosong, membuat /detections...')
                db.reference('/detections').set({'created_at': datetime.utcnow().isoformat()})
            elif 'detections' not in root:
                print('[INFO] /detections belum ada, membuat...')
                db.reference('/detections').set({'created_at': datetime.utcnow().isoformat()})
            else:
                print('[INFO] Firebase connected successfully, /detections sudah ada')

            self.firebase_enabled = True

        except Exception as e:
            print(f"[WARN] Firebase initialization failed: {e}")
            print("[WARN] Running without Firebase integration")
            self.firebase_enabled = False

    def push_detection_result(self, name, is_known):
        """Push detection result to Firebase"""
        if not self.firebase_enabled:
            return
        
        try:
            detections_ref = db.reference('/detections')
            data = {
                'timestamp': datetime.utcnow().isoformat(),
                'name': name,
                'is_known': bool(is_known)
            }
            detections_ref.push(data)
        except Exception as e:
            print(f"[WARN] Failed to push to Firebase: {e}")

    def recognize_faces(self):
        """Main face recognition loop"""
        print(f"[INFO] Starting video capture from source: {VIDEO_SRC}")
        cap = cv2.VideoCapture(VIDEO_SRC)
        
        if not cap.isOpened():
            print("[ERROR] Cannot open video source")
            return
        
        last_update = 0
        frame_count = 0
        
        print("[INFO] Press 'q' to quit")
        
        while True:
            ret, frame = cap.read()
            if not ret:
                print("[ERROR] Failed to grab frame")
                break
            
            frame_count += 1
            
            # Convert to RGB for face_recognition
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Detect faces
            boxes = face_recognition.face_locations(rgb, model="hog")
            encodings = face_recognition.face_encodings(rgb, boxes)
            
            names = []
            
            for i, encoding in enumerate(encodings):
                name = "Unknown"
                
                # Face matching
                if len(self.data["encodings"]) > 0:
                    matches = face_recognition.compare_faces(
                        self.data["encodings"], encoding, tolerance=THRESHOLD_FACE
                    )
                    face_distances = face_recognition.face_distance(
                        self.data["encodings"], encoding
                    )
                    
                    if len(face_distances) > 0:
                        best_match_idx = np.argmin(face_distances)
                        if matches[best_match_idx]:
                            name = self.data["names"][best_match_idx]
                
                names.append(name)
                
                # Draw box + label
                (top, right, bottom, left) = boxes[i]
                color = (0, 255, 0)  # Hijau untuk semua wajah yang terdeteksi
                
                cv2.rectangle(frame, (left, top), (right, bottom), color, 2)
                cv2.putText(frame, name, (left, top - 10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
            
            # Display info
            info_text = f"Faces: {len(boxes)} | Frame: {frame_count}"
            cv2.putText(frame, info_text, (10, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
            
            # Update Firebase every 1 second
            now = time.time()
            if now - last_update >= 1:
                ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                
                if len(names) > 0:
                    for n in names:
                        print(f"[DETECT] {ts} | {n}")
                        self.push_detection_result(n, n != 'Unknown')
                else:
                    print(f"[DETECT] {ts} | No face detected")
                    self.push_detection_result('no_face', False)
                
                last_update = now
            
            # Show frame
            cv2.imshow("Face Recognition", frame)
            
            # Quit on 'q'
            if cv2.waitKey(1) & 0xFF == ord('q'):
                print("[INFO] Quitting...")
                break
        
        cap.release()
        cv2.destroyAllWindows()
        print("[INFO] System shutdown complete")


def main():
    """Main entry point"""
    try:
        system = FaceRecognitionSystem()
        system.recognize_faces()
    except KeyboardInterrupt:
        print("\n[INFO] Interrupted by user")
    except Exception as e:
        print(f"[FATAL ERROR] {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()