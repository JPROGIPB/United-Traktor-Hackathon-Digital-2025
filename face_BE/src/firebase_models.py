from datetime import datetime
from typing import Optional, Dict, Any, List
from dataclasses import dataclass, asdict
from .firebase_config import firebase_config

@dataclass
class Person:
    id: Optional[str] = None
    name: str = ""
    created_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.created_at:
            data['created_at'] = self.created_at
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Person':
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        return cls(**data)

@dataclass
class Detection:
    id: Optional[str] = None
    person_id: Optional[str] = None
    name: str = ""
    confidence: float = 0.0
    liveness_score: float = 0.0
    liveness_label: str = ""
    meta: Optional[Dict[str, Any]] = None
    created_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.created_at:
            data['created_at'] = self.created_at
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Detection':
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        return cls(**data)

@dataclass
class Employee:
    id: Optional[str] = None
    name: str = ""
    email: Optional[str] = None
    department: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    access_level: str = "authorized"
    status: str = "active"
    employee_id: Optional[str] = None
    join_date: Optional[datetime] = None
    created_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.join_date:
            data['join_date'] = self.join_date
        if self.created_at:
            data['created_at'] = self.created_at
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Employee':
        if 'join_date' in data and data['join_date']:
            data['join_date'] = data['join_date'].to_datetime()
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        return cls(**data)

@dataclass
class FaceImage:
    id: Optional[str] = None
    employee_id: str = ""
    mime_type: str = "image/jpeg"
    image_url: Optional[str] = None
    image_data: Optional[bytes] = None
    created_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.created_at:
            data['created_at'] = self.created_at
        # Don't include image_data in dict for Firestore
        if 'image_data' in data:
            del data['image_data']
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'FaceImage':
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        return cls(**data)

@dataclass
class Analytics:
    id: Optional[str] = None
    total_detections: int = 0
    face_recognitions: int = 0
    object_detections: int = 0
    accuracy: float = 0.0
    processing_time: float = 0.0
    alerts: int = 0
    false_positives: int = 0
    system_uptime: float = 0.0
    created_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.created_at:
            data['created_at'] = self.created_at
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Analytics':
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        return cls(**data)

@dataclass
class Notification:
    id: Optional[str] = None
    title: str = ""
    message: str = ""
    type: str = "info"  # info, warning, error, success
    is_read: bool = False
    created_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.created_at:
            data['created_at'] = self.created_at
        if self.read_at:
            data['read_at'] = self.read_at
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Notification':
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        if 'read_at' in data and data['read_at']:
            data['read_at'] = data['read_at'].to_datetime()
        return cls(**data)

@dataclass
class SecurityAccess:
    id: Optional[str] = None
    employee_id: str = ""
    access_type: str = "entry"  # entry, exit, restricted
    location: str = ""
    timestamp: Optional[datetime] = None
    authorized: bool = True
    confidence: float = 0.0
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.timestamp:
            data['timestamp'] = self.timestamp
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'SecurityAccess':
        if 'timestamp' in data and data['timestamp']:
            data['timestamp'] = data['timestamp'].to_datetime()
        return cls(**data)

@dataclass
class VisitorRequest:
    id: Optional[str] = None
    visitor_name: str = ""
    visitor_email: str = ""
    visitor_phone: str = ""
    host_employee_id: str = ""
    purpose: str = ""
    status: str = "pending"  # pending, approved, rejected, completed
    visit_date: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    
    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        if self.visit_date:
            data['visit_date'] = self.visit_date
        if self.created_at:
            data['created_at'] = self.created_at
        if self.updated_at:
            data['updated_at'] = self.updated_at
        return data
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'VisitorRequest':
        if 'visit_date' in data and data['visit_date']:
            data['visit_date'] = data['visit_date'].to_datetime()
        if 'created_at' in data and data['created_at']:
            data['created_at'] = data['created_at'].to_datetime()
        if 'updated_at' in data and data['updated_at']:
            data['updated_at'] = data['updated_at'].to_datetime()
        return cls(**data)
