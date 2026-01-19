import os
import pickle
import face_recognition
import cv2

DATASET_DIR = "dataset"
ENCODING_FILE = "encodings.pickle"

def train_new_faces():
    known_encodings = []
    known_names = []

    # kalau file lama ada → load dulu
    if os.path.exists(ENCODING_FILE):
        with open(ENCODING_FILE, "rb") as f:
            data = pickle.load(f)
            known_encodings = data["encodings"]
            known_names = data["names"]

    # scan semua folder user
    for user_name in os.listdir(DATASET_DIR):
        user_folder = os.path.join(DATASET_DIR, user_name)
        if not os.path.isdir(user_folder):
            continue

        # cek apakah user sudah pernah di-train
        if user_name in known_names:
            print(f"[INFO] {user_name} sudah ada, skip...")
            continue

        print(f"[INFO] Training wajah baru: {user_name}")
        for img_file in os.listdir(user_folder):
            img_path = os.path.join(user_folder, img_file)
            image = cv2.imread(img_path)
            rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

            boxes = face_recognition.face_locations(rgb, model="hog")
            encodings = face_recognition.face_encodings(rgb, boxes)

            for encoding in encodings:
                known_encodings.append(encoding)
                known_names.append(user_name)

    # simpan ke file
    data = {"encodings": known_encodings, "names": known_names}
    with open(ENCODING_FILE, "wb") as f:
        pickle.dump(data, f)

    print(f"[INFO] Training selesai. Total users: {len(set(known_names))}")

if __name__ == "__main__":
    train_new_faces()
