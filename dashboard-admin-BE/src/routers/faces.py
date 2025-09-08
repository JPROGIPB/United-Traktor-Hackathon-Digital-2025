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

    # FIXED: Gunakan format data yang konsisten dengan stream.py
    for face in faces:
        # Cek apakah menggunakan format "location" seperti di stream.py
        if "location" in face:
            top = face["location"]["top"]
            right = face["location"]["right"]
            bottom = face["location"]["bottom"]
            left = face["location"]["left"]
            cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
        else:
            # Fallback ke format lama jika ada
            x = face.get("x", 0)
            y = face.get("y", 0) 
            w = face.get("w", 0)
            h = face.get("h", 0)
            cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)
            
        name = face.get("name", "Unknown")
        confidence = face.get("confidence", 0.0)
        
        # Label dengan background
        label = f"{name} ({confidence:.2f})"
        label_y = face["location"]["top"] - 10 if "location" in face else face.get("y", 0) - 10
        label_x = face["location"]["left"] if "location" in face else face.get("x", 0)
        
        cv2.putText(frame, label, (label_x, max(label_y, 15)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)

    # Konversi ke base64 untuk ditampilkan di frontend
    img_b64 = frame_to_base64(frame)

    return JSONResponse({
        "success": True,
        "faces": faces,
        "count": len(faces),
        "image": f"data:image/jpeg;base64,{img_b64}"
    })

# BONUS: Endpoint untuk mendapatkan daftar wajah yang terdaftar
@router.get("/list")
async def list_registered_faces():
    """
    Get list of all registered faces
    """
    try:
        faces_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'data', 'faces'))
        if not os.path.exists(faces_dir):
            return JSONResponse({
                "success": True,
                "faces": [],
                "count": 0
            })
        
        face_files = [f for f in os.listdir(faces_dir) if f.endswith(('.jpg', '.jpeg', '.png'))]
        face_names = [os.path.splitext(f)[0] for f in face_files]
        
        return JSONResponse({
            "success": True,
            "faces": face_names,
            "count": len(face_names)
        })
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list faces: {str(e)}")

# BONUS: Endpoint untuk menghapus wajah terdaftar  
@router.delete("/delete/{name}")
async def delete_registered_face(name: str):
    """
    Delete a registered face
    """
    try:
        faces_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'data', 'faces'))
        safe_name = "".join(c for c in name if c.isalnum() or c in (' ', '_', '-')).rstrip()
        file_path = os.path.join(faces_dir, f"{safe_name}.jpg")
        
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail=f"Face '{name}' not found")
        
        os.remove(file_path)
        model.reload()  # Reload model after deletion
        
        return JSONResponse({
            "success": True,
            "message": f"Face '{name}' deleted successfully"
        })
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete face: {str(e)}")