from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
import os
import shutil
import cv2
import base64
from models.face_recognition_model import get_face_model

router = APIRouter()
model = get_face_model()

# Helper untuk konversi frame ke base64 agar bisa dikirim ke frontend
def frame_to_base64(frame):
    _, buffer = cv2.imencode('.jpg', frame)
    return base64.b64encode(buffer).decode('utf-8')


@router.post("/register")
async def register_face(name: str = Form(...), image: UploadFile = File(...)):
    if not name:
        raise HTTPException(status_code=400, detail="name is required")

    # Pastikan direktori data/faces ada
    faces_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'data', 'faces'))
    if not os.path.exists(faces_dir):
        os.makedirs(faces_dir)

    # Simpan file yang diunggah
    safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '_', '-')).rstrip()
    dest_path = os.path.join(faces_dir, f"{safe_name}.jpg")
    with open(dest_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    # Reload database wajah
    model.reload()

    return JSONResponse({
        "success": True,
        "message": f"Registered face for {safe_name}",
        "filename": os.path.basename(dest_path)
    })


@router.get("/preview")
async def preview_face():
    cap = cv2.VideoCapture(0)  # Ambil frame dari kamera default
    ret, frame = cap.read()
    cap.release()

    if not ret:
        raise HTTPException(status_code=500, detail="Tidak bisa mengambil gambar dari kamera")

    # Deteksi wajah + nama (pastikan model.process_frame mengembalikan koordinat & nama)
    faces = model.process_frame(frame)

    # Gambar kotak + nama
    for face in faces:
        x, y, w, h = face["x"], face["y"], face["w"], face["h"]
        name = face.get("name", "Unknown")
        cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
        cv2.putText(frame, name, (x, y - 10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 255, 0), 2)

    # Konversi ke base64 untuk ditampilkan di frontend
    img_b64 = frame_to_base64(frame)

    return JSONResponse({
        "success": True,
        "faces": faces,
        "image": f"data:image/jpeg;base64,{img_b64}"
    })
