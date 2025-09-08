import os
import cv2
import face_recognition
import numpy as np
from typing import List, Tuple, Dict
import pickle

class FaceUtils:
    @staticmethod
    def load_images_from_folder(folder_path: str) -> List[np.ndarray]:
        """Load semua gambar dari folder"""
        images = []
        supported_formats = ('.jpg', '.jpeg', '.png', '.bmp')
        
        if not os.path.exists(folder_path):
            return images
            
        for filename in os.listdir(folder_path):
            if filename.lower().endswith(supported_formats):
                img_path = os.path.join(folder_path, filename)
                image = cv2.imread(img_path)
                if image is not None:
                    # Convert BGR to RGB
                    image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
                    images.append(image)
        return images

    @staticmethod
    def extract_face_encodings(image: np.ndarray) -> List[np.ndarray]:
        """Extract face encodings dari gambar"""
        face_locations = face_recognition.face_locations(image, model="hog")
        if face_locations:
            face_encodings = face_recognition.face_encodings(image, face_locations)
            return face_encodings
        return []

    @staticmethod
    def prepare_dataset(dataset_path: str) -> Tuple[List[np.ndarray], List[str]]:
        """Prepare dataset dari folder structure"""
        known_encodings = []
        known_names = []
        
        print("Loading dataset...")
        
        for person_name in os.listdir(dataset_path):
            person_folder = os.path.join(dataset_path, person_name)
            
            if os.path.isdir(person_folder):
                print(f"Processing {person_name}...")
                images = FaceUtils.load_images_from_folder(person_folder)
                
                for image in images:
                    encodings = FaceUtils.extract_face_encodings(image)
                    for encoding in encodings:
                        known_encodings.append(encoding)
                        known_names.append(person_name)
                        
                print(f"Added {len([e for e in encodings if len(encodings) > 0])} face(s) for {person_name}")
        
        print(f"Dataset prepared: {len(known_encodings)} total face encodings")
        return known_encodings, known_names

    @staticmethod
    def save_model(encodings: List[np.ndarray], names: List[str], model_path: str):
        """Save trained model"""
        os.makedirs(os.path.dirname(model_path), exist_ok=True)
        model_data = {
            'encodings': encodings,
            'names': names
        }
        with open(model_path, 'wb') as f:
            pickle.dump(model_data, f)
        print(f"Model saved to {model_path}")

    @staticmethod
    def load_model(model_path: str) -> Tuple[List[np.ndarray], List[str]]:
        """Load trained model"""
        if not os.path.exists(model_path):
            return [], []
            
        with open(model_path, 'rb') as f:
            model_data = pickle.load(f)
        return model_data['encodings'], model_data['names']

    @staticmethod
    def recognize_faces(frame: np.ndarray, known_encodings: List[np.ndarray], 
                       known_names: List[str], tolerance: float = 0.5) -> List[Dict]:
        """Recognize faces dalam frame"""
        # Resize frame untuk performance (optional)
        small_frame = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
        rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)
        
        # Find faces
        face_locations = face_recognition.face_locations(rgb_small_frame, model="hog")
        face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)
        
        results = []
        
        for face_encoding, face_location in zip(face_encodings, face_locations):
            # Compare with known faces
            matches = face_recognition.compare_faces(known_encodings, face_encoding, tolerance=tolerance)
            name = "Unknown"
            confidence = 0.0
            
            if True in matches:
                # Calculate distances
                face_distances = face_recognition.face_distance(known_encodings, face_encoding)
                best_match_index = np.argmin(face_distances)
                
                if matches[best_match_index]:
                    name = known_names[best_match_index]
                    confidence = 1 - face_distances[best_match_index]
            
            # Scale back face locations
            top, right, bottom, left = face_location
            top *= 4
            right *= 4
            bottom *= 4
            left *= 4
            
            results.append({
                'name': name,
                'confidence': float(confidence),
                'location': {
                    'top': top,
                    'right': right,
                    'bottom': bottom,
                    'left': left
                }
            })
        
        return results

    @staticmethod
    def draw_face_boxes(frame: np.ndarray, results: List[Dict]) -> np.ndarray:
        """Draw bounding boxes dan labels pada frame"""
        for result in results:
            location = result['location']
            name = result['name']
            confidence = result['confidence']
            
            # Draw rectangle
            color = (0, 255, 0) if name != "Unknown" else (0, 0, 255)
            cv2.rectangle(frame, 
                         (location['left'], location['top']), 
                         (location['right'], location['bottom']), 
                         color, 2)
            
            # Draw label
            label = f"{name} ({confidence:.2f})" if name != "Unknown" else name
            cv2.rectangle(frame, 
                         (location['left'], location['bottom'] - 35), 
                         (location['right'], location['bottom']), 
                         color, cv2.FILLED)
            
            font = cv2.FONT_HERSHEY_DUPLEX
            cv2.putText(frame, label, 
                       (location['left'] + 6, location['bottom'] - 6), 
                       font, 0.5, (255, 255, 255), 1)
        
        return frame