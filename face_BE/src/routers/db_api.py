from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..db import get_db, Base, engine
from ..models.db_models import Person, Detection, Employee, FaceImage

router = APIRouter()


@router.post('/db/init')
def db_init():
    Base.metadata.create_all(bind=engine)
    return {"success": True}


@router.get('/db/health')
def db_health(db: Session = Depends(get_db)):
    try:
        db.execute("SELECT 1")
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post('/persons')
def create_person(name: str, db: Session = Depends(get_db)):
    if db.query(Person).filter(Person.name == name).first():
        raise HTTPException(400, 'name exists')
    p = Person(name=name)
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


@router.get('/persons')
def list_persons(db: Session = Depends(get_db)):
    return db.query(Person).all()


# === Employees CRUD ===
@router.post('/employees')
def create_employee(name: str, email: str | None = None, department: str | None = None, role: str | None = None, phone: str | None = None, db: Session = Depends(get_db)):
    emp = Employee(name=name, email=email, department=department, role=role, phone=phone)
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp

@router.get('/employees')
def list_employees(db: Session = Depends(get_db)):
    return db.query(Employee).all()

@router.delete('/employees/{emp_id}')
def delete_employee(emp_id: int, db: Session = Depends(get_db)):
    emp = db.get(Employee, emp_id)
    if not emp:
        raise HTTPException(404, 'not found')
    db.delete(emp)
    db.commit()
    return {"success": True}


# === Face images upload ===
from fastapi import UploadFile, File

@router.post('/employees/{emp_id}/faces')
async def upload_face(emp_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    emp = db.get(Employee, emp_id)
    if not emp:
        raise HTTPException(404, 'employee not found')
    data = await file.read()
    rec = FaceImage(employee_id=emp_id, mime_type=file.content_type or 'image/jpeg', image_data=data)
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return {"id": rec.id}

@router.get('/employees/{emp_id}/faces')
def list_faces(emp_id: int, db: Session = Depends(get_db)):
    return db.query(FaceImage).filter(FaceImage.employee_id == emp_id).all()


