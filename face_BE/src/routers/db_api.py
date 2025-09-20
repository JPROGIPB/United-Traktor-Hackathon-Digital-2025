from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from src.config.database import get_db
from src.models.db_models import Employee, FaceImage  # pastikan import sesuai struktur project

router = APIRouter(prefix="/employees", tags=["employees"])


# --- Get Employees ---
@router.get("/")
def get_employees(db: Session = Depends(get_db)):
    employees = db.query(Employee).all()
    return employees


# --- Upload Face for Employee ---
@router.post("/{emp_id}/faces")
async def upload_face(
    emp_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    emp = db.get(Employee, emp_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    data = await file.read()
    rec = FaceImage(
        employee_id=emp_id,
        mime_type=file.content_type or "image/jpeg",
        image_data=data
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"id": rec.id, "employee_id": emp_id}


# --- List Faces for Employee ---
@router.get("/{emp_id}/faces")
def list_faces(emp_id: int, db: Session = Depends(get_db)):
    faces = db.query(FaceImage).filter(FaceImage.employee_id == emp_id).all()
    return faces
