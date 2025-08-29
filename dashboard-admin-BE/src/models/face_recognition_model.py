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
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        face_locations = face_recognition.face_locations(rgb_frame)
        face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)
        faces = []
        for (top, right, bottom, left), face_encoding in zip(face_locations, face_encodings):
            matches = face_recognition.compare_faces(self.known_face_encodings, face_encoding, tolerance=0.6)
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