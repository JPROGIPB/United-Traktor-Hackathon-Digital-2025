import cv2
import face_recognition
import numpy as np

class FaceDetectionService:
    def __init__(self):
        self.known_face_encodings = []
        self.known_face_names = []
    
    def add_face(self, image, employee_name):
        face_encoding = face_recognition.face_encodings(image)[0]
        self.known_face_encodings.append(face_encoding)
        self.known_face_names.append(employee_name)
        return face_encoding
    
    def detect_faces(self, frame):
        face_locations = face_recognition.face_locations(frame)
        face_encodings = face_recognition.face_encodings(frame, face_locations)
        
        face_names = []
        for face_encoding in face_encodings:
            matches = face_recognition.compare_faces(self.known_face_encodings, face_encoding)
            name = "Unknown"
            
            if True in matches:
                first_match_index = matches.index(True)
                name = self.known_face_names[first_match_index]
                
            face_names.append(name)
            
        return face_locations, face_names