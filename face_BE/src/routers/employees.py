from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from db.session import get_db
from db.models import Employee, FaceImage

router = APIRouter()

# Ambil semua employees
@router.get("/employees")
def get_employees(db: Session = Depends(get_db)):
    return db.query(Employee).all()

# Tambah employee baru
@router.post("/employees")
def create_employee(emp: Employee, db: Session = Depends(get_db)):
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp

# Upload foto wajah untuk employee
@router.post("/employees/{emp_id}/faces")
async def upload_face(emp_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    emp = db.get(Employee, emp_id)
    if not emp:
        raise HTTPException(404, "employee not found")
    data = await file.read()
    rec = FaceImage(employee_id=emp_id, mime_type=file.content_type or 'image/jpeg', image_data=data)
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"id": rec.id}

# Ambil semua foto wajah employee
@router.get("/employees/{emp_id}/faces")
def list_faces(emp_id: int, db: Session = Depends(get_db)):
    return db.query(FaceImage).filter(FaceImage.employee_id == emp_id).all()
