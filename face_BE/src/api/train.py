from flask import Flask, request, jsonify
import os
import firebase_admin
from firebase_admin import credentials, firestore

app = Flask(__name__)

# Inisialisasi Firebase
cred = credentials.Certificate("serviceAccountKey.json")
firebase_admin.initialize_app(cred)
db = firestore.client()

@app.route("/api/train", methods=["POST"])
def train_model():
    file = request.files.get("file")
    name = request.form.get("name")

    if not file or not name:
        return jsonify({"detail": "File dan nama harus diisi"}), 400

    # Simpan file ke dataset lokal
    person_dir = os.path.join("dataset", name)
    os.makedirs(person_dir, exist_ok=True)
    file_path = os.path.join(person_dir, file.filename)
    file.save(file_path)

    # Simpan metadata ke Firestore
    doc_ref = db.collection("persons").document()
    doc_ref.set({
        "name": name,
        "image_path": file_path,
        "trained": False,
        "created_at": firestore.SERVER_TIMESTAMP,
    })

    return jsonify({
        "message": f"Training data ditambahkan untuk {name}",
        "file_saved": file_path
    })
