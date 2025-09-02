import face_recognition
import numpy as np
import cv2
import os

class FaceRecognitionModel:
    def __init__(self):
        self.known_face_encodings = []
        self.known_face_names = []
        self.faces_dir = os.path.join(os.path.dirname(__file__), '..', 'data', 'faces')
        self.load_known_faces()

    def reload(self):
        self.known_face_encodings = []
        self.known_face_names = []
        self.load_known_faces()

    def load_known_faces(self):
        if not os.path.exists(self.faces_dir):
            os.makedirs(self.faces_dir)
            print(f"Created faces directory at {self.faces_dir}")
            return

        for image_file in os.listdir(self.faces_dir):
            if image_file.lower().endswith(('.jpg', '.jpeg', '.png')):
                image_path = os.path.join(self.faces_dir, image_file)
                name = os.path.splitext(image_file)[0]
                self.add_face(image_path, name)
                print(f"Loaded face: {name}")

    def add_face(self, image_path, name):
        try:
            image = face_recognition.load_image_file(image_path)
            encodings = face_recognition.face_encodings(image)
            if len(encodings) > 0:
                self.known_face_encodings.append(encodings[0])
                self.known_face_names.append(name)
                return True
            return False
        except Exception as e:
            print(f"Error adding face {name}: {str(e)}")
            return False

    def process_frame(self, frame):
        # Prefer Haar first for robust face boxes; then try to recognize
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        rgb_full = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        cascade_path = os.path.join(cv2.data.haarcascades, 'haarcascade_frontalface_default.xml')
        detector = cv2.CascadeClassifier(cascade_path)
        rects = detector.detectMultiScale(gray, scaleFactor=1.05, minNeighbors=3, minSize=(30, 30))

        locations = []
        encodings = []
        if len(rects) > 0:
            for (x, y, w, h) in rects:
                top, right, bottom, left = y, x + w, y + h, x
                locations.append((top, right, bottom, left))
                enc = face_recognition.face_encodings(rgb_full, [(top, right, bottom, left)])
                if len(enc) > 0:
                    encodings.append(enc[0])
                else:
                    encodings.append(None)
        else:
            # Fallback to face_recognition detector
            fr_locations = face_recognition.face_locations(
                rgb_full,
                number_of_times_to_upsample=2,
                model="hog"
            )
            locations = [(int(t), int(r), int(b), int(l)) for (t, r, b, l) in fr_locations]
            if len(fr_locations) > 0:
                encodings = face_recognition.face_encodings(rgb_full, fr_locations)
            else:
                encodings = []

        faces = []
        for (top, right, bottom, left), face_encoding in zip(locations, encodings):
            if face_encoding is None:
                name = "Unknown"
                confidence = 0.0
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
                continue

            matches = face_recognition.compare_faces(self.known_face_encodings, face_encoding, tolerance=0.5)
            name = "Unknown"
            confidence = 0.0
            if True in matches:
                face_distances = face_recognition.face_distance(self.known_face_encodings, face_encoding)
                best_match_index = np.argmin(face_distances)
                confidence = 1 - face_distances[best_match_index]
                if matches[best_match_index]:
                    name = self.known_face_names[best_match_index]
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
        return faces


# Singleton accessor
_singleton_instance = None

def get_face_model():
    global _singleton_instance
    if _singleton_instance is None:
        _singleton_instance = FaceRecognitionModel()
    return _singleton_instance