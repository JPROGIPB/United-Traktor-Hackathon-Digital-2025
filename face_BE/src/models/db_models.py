from datetime import datetime
from sqlalchemy import Integer, String, Float, DateTime, JSON, ForeignKey, LargeBinary
from sqlalchemy.orm import Mapped, mapped_column, relationship
from ..db import Base


class Person(Base):
    __tablename__ = 'persons'
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    detections: Mapped[list['Detection']] = relationship(back_populates='person')


class Detection(Base):
    __tablename__ = 'detections'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    person_id: Mapped[int | None] = mapped_column(ForeignKey('persons.id'), nullable=True)
    name: Mapped[str] = mapped_column(String(100))
    confidence: Mapped[float] = mapped_column(Float)
    liveness_score: Mapped[float] = mapped_column(Float)
    liveness_label: Mapped[str] = mapped_column(String(16))
    meta: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)
    person: Mapped[Person | None] = relationship(back_populates='detections')


class Employee(Base):
    __tablename__ = 'employees'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(120), index=True)
    email: Mapped[str | None] = mapped_column(String(120), nullable=True)
    department: Mapped[str | None] = mapped_column(String(80), nullable=True)
    role: Mapped[str | None] = mapped_column(String(80), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    faces: Mapped[list['FaceImage']] = relationship(back_populates='employee', cascade="all, delete-orphan")


class FaceImage(Base):
    __tablename__ = 'face_images'
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    employee_id: Mapped[int] = mapped_column(ForeignKey('employees.id'), index=True)
    mime_type: Mapped[str] = mapped_column(String(50), default='image/jpeg')
    image_data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    employee: Mapped[Employee] = relationship(back_populates='faces')


