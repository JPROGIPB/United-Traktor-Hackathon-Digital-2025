from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from typing import Optional, List
from datetime import datetime
from ..firebase_service import firebase_service
from ..firebase_models import (
    Person, Detection, Employee, FaceImage, 
    Analytics, Notification, SecurityAccess, VisitorRequest
)

router = APIRouter()

# === Health Check ===
@router.get('/firebase/health')
async def firebase_health():
    try:
        # Test Firebase connection
        await firebase_service.get_documents('employees', limit_count=1)
        return {"status": "ok", "message": "Firebase connected successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Firebase connection error: {str(e)}")

# === Person Operations ===
@router.post('/persons')
async def create_person(name: str):
    try:
        person = Person(name=name)
        person_id = await firebase_service.add_person(person)
        return {"id": person_id, "name": name, "message": "Person created successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/persons')
async def list_persons():
    try:
        persons = await firebase_service.get_persons()
        return persons
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/persons/{person_id}')
async def get_person(person_id: str):
    try:
        person = await firebase_service.get_person(person_id)
        if not person:
            raise HTTPException(status_code=404, detail="Person not found")
        return person
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Employee Operations ===
@router.post('/employees')
async def create_employee(
    name: str,
    email: Optional[str] = None,
    department: Optional[str] = None,
    role: Optional[str] = None,
    phone: Optional[str] = None,
    access_level: str = "authorized",
    status: str = "active",
    employee_id: Optional[str] = None
):
    try:
        employee = Employee(
            name=name,
            email=email,
            department=department,
            role=role,
            phone=phone,
            access_level=access_level,
            status=status,
            employee_id=employee_id
        )
        emp_id = await firebase_service.add_employee(employee)
        return {"id": emp_id, "message": "Employee created successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/employees')
async def list_employees():
    try:
        employees = await firebase_service.get_employees()
        return employees
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/employees/{emp_id}')
async def get_employee(emp_id: str):
    try:
        employee = await firebase_service.get_employee(emp_id)
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        return employee
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put('/employees/{emp_id}')
async def update_employee(
    emp_id: str,
    name: Optional[str] = None,
    email: Optional[str] = None,
    department: Optional[str] = None,
    role: Optional[str] = None,
    phone: Optional[str] = None,
    access_level: Optional[str] = None,
    status: Optional[str] = None
):
    try:
        employee = await firebase_service.get_employee(emp_id)
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        # Update only provided fields
        update_data = {}
        if name is not None:
            update_data['name'] = name
        if email is not None:
            update_data['email'] = email
        if department is not None:
            update_data['department'] = department
        if role is not None:
            update_data['role'] = role
        if phone is not None:
            update_data['phone'] = phone
        if access_level is not None:
            update_data['access_level'] = access_level
        if status is not None:
            update_data['status'] = status
        
        success = await firebase_service.update_employee(emp_id, Employee(**update_data))
        if success:
            return {"message": "Employee updated successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to update employee")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete('/employees/{emp_id}')
async def delete_employee(emp_id: str):
    try:
        success = await firebase_service.delete_employee(emp_id)
        if success:
            return {"message": "Employee deleted successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to delete employee")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/employees/search/{search_term}')
async def search_employees(search_term: str):
    try:
        employees = await firebase_service.search_employees(search_term)
        return employees
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Face Image Operations ===
@router.post('/employees/{emp_id}/faces')
async def upload_face(emp_id: str, file: UploadFile = File(...)):
    try:
        # Check if employee exists
        employee = await firebase_service.get_employee(emp_id)
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        # Read file data
        file_data = await file.read()
        
        # Upload to Firebase Storage
        filename = f"{emp_id}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.jpg"
        image_url = await firebase_service.upload_face_image(file_data, emp_id, filename)
        
        # Save face image record to Firestore
        face_image = FaceImage(
            employee_id=emp_id,
            mime_type=file.content_type or 'image/jpeg',
            image_url=image_url
        )
        face_id = await firebase_service.add_face_image(face_image)
        
        return {"id": face_id, "image_url": image_url, "message": "Face image uploaded successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/employees/{emp_id}/faces')
async def list_faces(emp_id: str):
    try:
        face_images = await firebase_service.get_face_images_by_employee(emp_id)
        return face_images
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete('/faces/{face_id}')
async def delete_face(face_id: str):
    try:
        success = await firebase_service.delete_face_image(face_id)
        if success:
            return {"message": "Face image deleted successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to delete face image")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Detection Operations ===
@router.post('/detections')
async def create_detection(
    person_id: Optional[str] = None,
    name: str = "",
    confidence: float = 0.0,
    liveness_score: float = 0.0,
    liveness_label: str = "",
    meta: Optional[dict] = None
):
    try:
        detection = Detection(
            person_id=person_id,
            name=name,
            confidence=confidence,
            liveness_score=liveness_score,
            liveness_label=liveness_label,
            meta=meta
        )
        detection_id = await firebase_service.add_detection(detection)
        return {"id": detection_id, "message": "Detection recorded successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/detections')
async def list_detections(limit: int = 100):
    try:
        detections = await firebase_service.get_detections(limit)
        return detections
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/detections/person/{person_id}')
async def get_detections_by_person(person_id: str):
    try:
        detections = await firebase_service.get_detections_by_person(person_id)
        return detections
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Analytics Operations ===
@router.post('/analytics')
async def create_analytics(
    total_detections: int = 0,
    face_recognitions: int = 0,
    object_detections: int = 0,
    accuracy: float = 0.0,
    processing_time: float = 0.0,
    alerts: int = 0,
    false_positives: int = 0,
    system_uptime: float = 0.0
):
    try:
        analytics = Analytics(
            total_detections=total_detections,
            face_recognitions=face_recognitions,
            object_detections=object_detections,
            accuracy=accuracy,
            processing_time=processing_time,
            alerts=alerts,
            false_positives=false_positives,
            system_uptime=system_uptime
        )
        analytics_id = await firebase_service.add_analytics(analytics)
        return {"id": analytics_id, "message": "Analytics data recorded successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/analytics')
async def get_analytics(time_range: str = '24h'):
    try:
        analytics = await firebase_service.get_analytics(time_range)
        return analytics
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Notification Operations ===
@router.post('/notifications')
async def create_notification(
    title: str,
    message: str,
    type: str = "info"
):
    try:
        notification = Notification(
            title=title,
            message=message,
            type=type
        )
        notification_id = await firebase_service.add_notification(notification)
        return {"id": notification_id, "message": "Notification created successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/notifications')
async def list_notifications():
    try:
        notifications = await firebase_service.get_notifications()
        return notifications
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put('/notifications/{notification_id}/read')
async def mark_notification_read(notification_id: str):
    try:
        success = await firebase_service.mark_notification_as_read(notification_id)
        if success:
            return {"message": "Notification marked as read"}
        else:
            raise HTTPException(status_code=500, detail="Failed to mark notification as read")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Security Access Operations ===
@router.post('/security-access')
async def create_security_access(
    employee_id: str,
    access_type: str = "entry",
    location: str = "",
    authorized: bool = True,
    confidence: float = 0.0
):
    try:
        security_access = SecurityAccess(
            employee_id=employee_id,
            access_type=access_type,
            location=location,
            authorized=authorized,
            confidence=confidence
        )
        access_id = await firebase_service.add_security_access(security_access)
        return {"id": access_id, "message": "Security access recorded successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/security-access')
async def list_security_access():
    try:
        access_records = await firebase_service.get_security_access()
        return access_records
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# === Visitor Request Operations ===
@router.post('/visitor-requests')
async def create_visitor_request(
    visitor_name: str,
    visitor_email: str,
    visitor_phone: str,
    host_employee_id: str,
    purpose: str,
    visit_date: Optional[datetime] = None
):
    try:
        visitor_request = VisitorRequest(
            visitor_name=visitor_name,
            visitor_email=visitor_email,
            visitor_phone=visitor_phone,
            host_employee_id=host_employee_id,
            purpose=purpose,
            visit_date=visit_date or datetime.utcnow()
        )
        request_id = await firebase_service.add_visitor_request(visitor_request)
        return {"id": request_id, "message": "Visitor request created successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/visitor-requests')
async def list_visitor_requests():
    try:
        requests = await firebase_service.get_visitor_requests()
        return requests
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.put('/visitor-requests/{request_id}/status')
async def update_visitor_request_status(request_id: str, status: str):
    try:
        success = await firebase_service.update_visitor_request_status(request_id, status)
        if success:
            return {"message": f"Visitor request status updated to {status}"}
        else:
            raise HTTPException(status_code=500, detail="Failed to update visitor request status")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
