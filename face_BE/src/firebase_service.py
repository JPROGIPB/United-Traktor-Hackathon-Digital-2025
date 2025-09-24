from typing import List, Optional, Dict, Any
from datetime import datetime
from .firebase_config import firebase_config
from .firebase_models import (
    Person, Detection, Employee, FaceImage, 
    Analytics, Notification, SecurityAccess, VisitorRequest
)

class FirebaseService:
    def __init__(self):
        self.db = firebase_config.db
        self.bucket = firebase_config.bucket
        
    # Generic CRUD operations
    async def add_document(self, collection_name: str, data: Dict[str, Any]) -> str:
        """Add document to Firestore collection"""
        try:
            data['created_at'] = datetime.utcnow()
            data['updated_at'] = datetime.utcnow()
            
            doc_ref = self.db.collection(collection_name).document()
            doc_ref.set(data)
            return doc_ref.id
        except Exception as e:
            print(f"Error adding document to {collection_name}: {e}")
            raise e

    async def update_document(self, collection_name: str, doc_id: str, data: Dict[str, Any]) -> bool:
        """Update document in Firestore collection"""
        try:
            data['updated_at'] = datetime.utcnow()
            
            doc_ref = self.db.collection(collection_name).document(doc_id)
            doc_ref.update(data)
            return True
        except Exception as e:
            print(f"Error updating document {doc_id} in {collection_name}: {e}")
            raise e

    async def delete_document(self, collection_name: str, doc_id: str) -> bool:
        """Delete document from Firestore collection"""
        try:
            self.db.collection(collection_name).document(doc_id).delete()
            return True
        except Exception as e:
            print(f"Error deleting document {doc_id} from {collection_name}: {e}")
            raise e

    async def get_document(self, collection_name: str, doc_id: str) -> Optional[Dict[str, Any]]:
        """Get document from Firestore collection"""
        try:
            doc_ref = self.db.collection(collection_name).document(doc_id)
            doc = doc_ref.get()
            
            if doc.exists:
                data = doc.to_dict()
                data['id'] = doc.id
                return data
            return None
        except Exception as e:
            print(f"Error getting document {doc_id} from {collection_name}: {e}")
            raise e

    async def get_documents(self, collection_name: str, filters: List = None, order_by: str = None, limit_count: int = None) -> List[Dict[str, Any]]:
        """Get documents from Firestore collection with optional filters"""
        try:
            query = self.db.collection(collection_name)
            
            if filters:
                for filter_condition in filters:
                    query = query.where(*filter_condition)
            
            if order_by:
                query = query.order_by(order_by)
            
            if limit_count:
                query = query.limit(limit_count)
            
            docs = query.stream()
            documents = []
            
            for doc in docs:
                data = doc.to_dict()
                data['id'] = doc.id
                documents.append(data)
            
            return documents
        except Exception as e:
            print(f"Error getting documents from {collection_name}: {e}")
            raise e

    # Person operations
    async def add_person(self, person: Person) -> str:
        """Add person to Firestore"""
        return await self.add_document('persons', person.to_dict())

    async def get_person(self, person_id: str) -> Optional[Person]:
        """Get person by ID"""
        data = await self.get_document('persons', person_id)
        return Person.from_dict(data) if data else None

    async def get_persons(self) -> List[Person]:
        """Get all persons"""
        data_list = await self.get_documents('persons', order_by='created_at')
        return [Person.from_dict(data) for data in data_list]

    # Detection operations
    async def add_detection(self, detection: Detection) -> str:
        """Add detection to Firestore"""
        return await self.add_document('detections', detection.to_dict())

    async def get_detections(self, limit_count: int = 100) -> List[Detection]:
        """Get recent detections"""
        data_list = await self.get_documents('detections', order_by='created_at', limit_count=limit_count)
        return [Detection.from_dict(data) for data in data_list]

    async def get_detections_by_person(self, person_id: str) -> List[Detection]:
        """Get detections by person ID"""
        data_list = await self.get_documents('detections', 
                                           filters=[('person_id', '==', person_id)],
                                           order_by='created_at')
        return [Detection.from_dict(data) for data in data_list]

    # Employee operations
    async def add_employee(self, employee: Employee) -> str:
        """Add employee to Firestore"""
        return await self.add_document('employees', employee.to_dict())

    async def update_employee(self, employee_id: str, employee: Employee) -> bool:
        """Update employee in Firestore"""
        return await self.update_document('employees', employee_id, employee.to_dict())

    async def delete_employee(self, employee_id: str) -> bool:
        """Delete employee from Firestore"""
        return await self.delete_document('employees', employee_id)

    async def get_employee(self, employee_id: str) -> Optional[Employee]:
        """Get employee by ID"""
        data = await self.get_document('employees', employee_id)
        return Employee.from_dict(data) if data else None

    async def get_employees(self) -> List[Employee]:
        """Get all employees"""
        data_list = await self.get_documents('employees', order_by='created_at')
        return [Employee.from_dict(data) for data in data_list]

    async def search_employees(self, search_term: str) -> List[Employee]:
        """Search employees by name"""
        data_list = await self.get_documents('employees', 
                                           filters=[('name', '>=', search_term),
                                                   ('name', '<=', search_term + '\uf8ff')])
        return [Employee.from_dict(data) for data in data_list]

    # Face Image operations
    async def add_face_image(self, face_image: FaceImage) -> str:
        """Add face image to Firestore"""
        return await self.add_document('faceImages', face_image.to_dict())

    async def get_face_images_by_employee(self, employee_id: str) -> List[FaceImage]:
        """Get face images by employee ID"""
        data_list = await self.get_documents('faceImages', 
                                           filters=[('employee_id', '==', employee_id)],
                                           order_by='created_at')
        return [FaceImage.from_dict(data) for data in data_list]

    async def delete_face_image(self, face_image_id: str) -> bool:
        """Delete face image from Firestore"""
        return await self.delete_document('faceImages', face_image_id)

    # Analytics operations
    async def add_analytics(self, analytics: Analytics) -> str:
        """Add analytics data to Firestore"""
        return await self.add_document('analytics', analytics.to_dict())

    async def get_analytics(self, time_range: str = '24h') -> List[Analytics]:
        """Get analytics data for specified time range"""
        now = datetime.utcnow()
        start_time = now
        
        if time_range == '1h':
            start_time = datetime(now.year, now.month, now.day, now.hour - 1, now.minute, now.second)
        elif time_range == '24h':
            start_time = datetime(now.year, now.month, now.day - 1, now.hour, now.minute, now.second)
        elif time_range == '7d':
            start_time = datetime(now.year, now.month, now.day - 7, now.hour, now.minute, now.second)
        elif time_range == '30d':
            start_time = datetime(now.year, now.month, now.day - 30, now.hour, now.minute, now.second)
        
        data_list = await self.get_documents('analytics', 
                                           filters=[('created_at', '>=', start_time)],
                                           order_by='created_at')
        return [Analytics.from_dict(data) for data in data_list]

    # Notification operations
    async def add_notification(self, notification: Notification) -> str:
        """Add notification to Firestore"""
        return await self.add_document('notifications', notification.to_dict())

    async def get_notifications(self) -> List[Notification]:
        """Get all notifications"""
        data_list = await self.get_documents('notifications', order_by='created_at', limit_count=50)
        return [Notification.from_dict(data) for data in data_list]

    async def mark_notification_as_read(self, notification_id: str) -> bool:
        """Mark notification as read"""
        return await self.update_document('notifications', notification_id, {
            'is_read': True,
            'read_at': datetime.utcnow()
        })

    # Security Access operations
    async def add_security_access(self, security_access: SecurityAccess) -> str:
        """Add security access record to Firestore"""
        return await self.add_document('securityAccess', security_access.to_dict())

    async def get_security_access(self) -> List[SecurityAccess]:
        """Get all security access records"""
        data_list = await self.get_documents('securityAccess', order_by='timestamp')
        return [SecurityAccess.from_dict(data) for data in data_list]

    # Visitor Request operations
    async def add_visitor_request(self, visitor_request: VisitorRequest) -> str:
        """Add visitor request to Firestore"""
        return await self.add_document('visitorRequests', visitor_request.to_dict())

    async def get_visitor_requests(self) -> List[VisitorRequest]:
        """Get all visitor requests"""
        data_list = await self.get_documents('visitorRequests', order_by='created_at')
        return [VisitorRequest.from_dict(data) for data in data_list]

    async def update_visitor_request_status(self, request_id: str, status: str) -> bool:
        """Update visitor request status"""
        return await self.update_document('visitorRequests', request_id, {
            'status': status,
            'updated_at': datetime.utcnow()
        })

    # File operations
    async def upload_face_image(self, image_bytes: bytes, employee_id: str, filename: str) -> str:
        """Upload face image to Firebase Storage"""
        try:
            destination_path = f"face_images/{employee_id}/{filename}"
            return firebase_config.upload_bytes(image_bytes, destination_path, 'image/jpeg')
        except Exception as e:
            print(f"Error uploading face image: {e}")
            raise e

    async def delete_face_image(self, image_url: str) -> bool:
        """Delete face image from Firebase Storage"""
        try:
            # Extract path from URL
            path = image_url.split('/o/')[1].split('?')[0] if '/o/' in image_url else image_url
            return firebase_config.delete_file(path)
        except Exception as e:
            print(f"Error deleting face image: {e}")
            return False

# Global Firebase service instance
firebase_service = FirebaseService()
