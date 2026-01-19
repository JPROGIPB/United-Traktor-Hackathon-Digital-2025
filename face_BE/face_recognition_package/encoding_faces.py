# train_faces.py
import face_recognition
import cv2
import os
import pickle

DATASET_DIR = "data/known_faces"
ENCODINGS_FILE = "encodings.pickle"

def train():
    known_encodings = []
    known_names = []

    print("[INFO] Processing dataset...")

    for person_name in os.listdir(DATASET_DIR):
        person_dir = os.path.join(DATASET_DIR, person_name)
        if not os.path.isdir(person_dir):
            continue

        for image_name in os.listdir(person_dir):
            image_path = os.path.join(person_dir, image_name)
            image = cv2.imread(image_path)
            if image is None:
                continue

            rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            boxes = face_recognition.face_locations(rgb, model="hog")
            encodings = face_recognition.face_encodings(rgb, boxes)

            for encoding in encodings:
                known_encodings.append(encoding)
                known_names.append(person_name)

    print(f"[INFO] Serializing {len(known_names)} face encodings...")
    data = {"encodings": known_encodings, "names": known_names}
    with open(ENCODINGS_FILE, "wb") as f:
        pickle.dump(data, f)

    print(f"[INFO] Training completed. File saved to {ENCODINGS_FILE}")

if __name__ == "__main__":
    train()
