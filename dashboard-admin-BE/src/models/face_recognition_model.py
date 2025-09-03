import face_recognition
import numpy as np
import cv2
import os
from PIL import Image

class FaceRecognitionModel:
    def __init__(self):
        self.known_face_encodings = []
        self.known_face_names = []
        # Sesuaikan dengan struktur folder Anda
        # Jika file ini di folder models/, maka path ke data/faces adalah:
        current_dir = os.path.dirname(__file__)
        project_root = os.path.dirname(current_dir)  # Naik satu level dari models/
        self.faces_dir = os.path.join(project_root, 'data', 'faces')
        
        # Alternatif: gunakan path absolut jika relatif tidak work
        # self.faces_dir = "data/faces"
        
        print(f"Looking for faces in: {self.faces_dir}")
        self.load_known_faces()

    def reload(self):
        """Reload all known faces from disk"""
        self.known_face_encodings = []
        self.known_face_names = []
        self.load_known_faces()

    def load_known_faces(self):
        """Load all face images from faces_dir"""
        if not os.path.exists(self.faces_dir):
            os.makedirs(self.faces_dir)
            print(f"Created faces directory at {self.faces_dir}")
            return

        for image_file in os.listdir(self.faces_dir):
            if image_file.lower().endswith(('.jpg', '.jpeg', '.png')):
                image_path = os.path.join(self.faces_dir, image_file)
                name = os.path.splitext(image_file)[0]
                success = self.add_face(image_path, name)
                if success:
                    print(f"Loaded face: {name}")
                else:
                    print(f"Failed to encode face: {name}")

    def add_face(self, image_path, name):
        """Add a single face image to the model"""
        try:
            # Paksa konversi ke RGB 8-bit untuk mencegah error "unsupported image type"
            pil_image = Image.open(image_path).convert("RGB")
            image = np.array(pil_image)

            encodings = face_recognition.face_encodings(image)
            if len(encodings) > 0:
                self.known_face_encodings.append(encodings[0])
                self.known_face_names.append(name)
                return True
            else:
                print(f"No face found in {image_path}")
                return False
        except Exception as e:
            print(f"Error adding face {name}: {str(e)}")
            return False

    def process_frame(self, frame):
        """
        Detect and recognize faces in a frame.
        - Kotak hijau + nama langsung digambar pada frame
        - Return: (frame_annotated, faces)
        """
        # Resize frame untuk meningkatkan kecepatan (opsional)
        small_frame = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
        rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)
        
        # Deteksi wajah
        face_locations = face_recognition.face_locations(rgb_small_frame)
        face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)

        faces = []
        
        for (top, right, bottom, left), face_encoding in zip(face_locations, face_encodings):
            # Scale kembali ke ukuran asli
            top *= 4
            right *= 4
            bottom *= 4
            left *= 4
            
            name = "Unknown"
            confidence = 0.0

            if len(self.known_face_encodings) > 0:
                matches = face_recognition.compare_faces(self.known_face_encodings, face_encoding, tolerance=0.6)
                face_distances = face_recognition.face_distance(self.known_face_encodings, face_encoding)
                
                best_match_index = np.argmin(face_distances)
                
                if matches[best_match_index]:
                    name = self.known_face_names[best_match_index]
                    confidence = 1 - face_distances[best_match_index]

            faces.append({
                "location": {
                    "top": int(top),
                    "right": int(right),
                    "bottom": int(bottom),
                    "left": int(left)
                },
                "name": name,
                "confidence": float(confidence)
            })

            # Gambar kotak hijau dan nama
            cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
            
            # Background untuk text
            cv2.rectangle(frame, (left, bottom - 35), (right, bottom), (0, 255, 0), cv2.FILLED)
            
            # Text nama
            font = cv2.FONT_HERSHEY_DUPLEX
            cv2.putText(frame, name, (left + 6, bottom - 6), font, 0.6, (0, 0, 0), 1)

        return frame, faces


# Singleton accessor
_singleton_instance = None

def get_face_model():
    global _singleton_instance
    if _singleton_instance is None:
        _singleton_instance = FaceRecognitionModel()
    return _singleton_instance


# Main application untuk testing
def main():
    # Inisialisasi model
    face_model = get_face_model()
    
    # Buka kamera (0 untuk kamera default, bisa diganti dengan URL RTSP untuk IP camera)
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("Error: Tidak dapat membuka kamera")
        return
    
    print("Tekan 'q' untuk keluar")
    print("Tekan 'r' untuk reload faces")
    
    while True:
        ret, frame = cap.read()
        if not ret:
            print("Error: Tidak dapat membaca frame dari kamera")
            break
        
        # Proses frame
        processed_frame, faces = face_model.process_frame(frame)
        
        # Tampilkan jumlah wajah yang terdeteksi
        cv2.putText(processed_frame, f"Faces: {len(faces)}", (10, 30), 
                   cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        
        # Tampilkan frame
        cv2.imshow('CCTV Face Recognition', processed_frame)
        
        # Handle keyboard input
        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            break
        elif key == ord('r'):
            print("Reloading faces...")
            face_model.reload()
    
    # Cleanup
    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()