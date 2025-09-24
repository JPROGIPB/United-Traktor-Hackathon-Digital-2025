from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from db.session import get_db
from db.models import FaceImage
from core.firebase_config import firebase_config

router = APIRouter()

# -------------------- Employees dari Firestore --------------------

# Ambil semua employees dari Firestore
@router.get("/employees")
def get_employees():
    employees_ref = firebase_config.get_collection("employees").stream()
    employees = []
    for doc in employees_ref:
        emp = doc.to_dict()
        emp["id"] = doc.id
        employees.append(emp)
    return employees

# Tambah employee baru ke Firestore
@router.post("/employees")
def create_employee(emp: dict):
    doc_ref = firebase_config.get_collection("employees").document()
    doc_ref.set(emp)
    return {"id": doc_ref.id, **emp}

# -------------------- Faces disimpan di DB Lokal --------------------

# Upload foto wajah untuk employee (metadata Firestore, foto lokal DB)
@router.post("/employees/{emp_id}/faces")
async def upload_face(emp_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Pastikan employee ada di Firestore
    emp_ref = firebase_config.get_document("employees", emp_id)
    if not emp_ref.get().exists:
        raise HTTPException(404, "employee not found")

    # Simpan foto ke lokal DB
    file_bytes = await file.read()
    rec = FaceImage(
        employee_id=emp_id,  # foreign key pakai Firestore id
        mime_type=file.content_type or "image/jpeg",
        image_data=file_bytes
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)

    return {"id": rec.id, "employee_id": emp_id}

# Ambil semua foto wajah employee dari lokal DB
@router.get("/employees/{emp_id}/faces")
def list_faces(emp_id: str, db: Session = Depends(get_db)):
    return db.query(FaceImage).filter(FaceImage.employee_id == emp_id).all()
