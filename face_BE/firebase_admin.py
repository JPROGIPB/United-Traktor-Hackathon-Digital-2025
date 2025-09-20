from fastapi import APIRouter
import firebase_admin
from firebase_admin import firestore

router = APIRouter()
db = firestore.client()

@router.get("/employees")
def get_employees():
    employees_ref = db.collection("employees").stream()
    employees = []
    for doc in employees_ref:
        emp = doc.to_dict()
        emp["id"] = doc.id
        employees.append(emp)
    return employees
