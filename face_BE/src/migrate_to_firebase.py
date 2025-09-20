#!/usr/bin/env python3
"""
Migration script to move data from PostgreSQL to Firebase Firestore
Run this script after setting up Firebase configuration
"""

import asyncio
import os
import sys
from datetime import datetime
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
from dotenv import load_dotenv

# Add src to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from firebase_service import firebase_service
from firebase_models import Person, Detection, Employee, FaceImage
from models.db_models import Person as SQLPerson, Detection as SQLDetection, Employee as SQLEmployee, FaceImage as SQLFaceImage

# Load environment variables
load_dotenv()

class DataMigrator:
    def __init__(self):
        self.db_url = os.getenv('DATABASE_URL', 'postgresql+psycopg2://postgres:postgres@127.0.0.1:5432/face_db')
        self.engine = create_engine(self.db_url)
        self.SessionLocal = sessionmaker(bind=self.engine)
        
    async def migrate_persons(self):
        """Migrate persons from PostgreSQL to Firebase"""
        print("Migrating persons...")
        db = self.SessionLocal()
        try:
            sql_persons = db.query(SQLPerson).all()
            migrated_count = 0
            
            for sql_person in sql_persons:
                try:
                    # Check if person already exists in Firebase
                    existing = await firebase_service.get_document('persons', str(sql_person.id))
                    if existing:
                        print(f"Person {sql_person.name} already exists, skipping...")
                        continue
                    
                    person = Person(
                        id=str(sql_person.id),
                        name=sql_person.name,
                        created_at=sql_person.created_at
                    )
                    
                    # Add to Firebase with specific ID
                    doc_ref = firebase_service.db.collection('persons').document(str(sql_person.id))
                    doc_ref.set(person.to_dict())
                    migrated_count += 1
                    print(f"Migrated person: {sql_person.name}")
                    
                except Exception as e:
                    print(f"Error migrating person {sql_person.name}: {e}")
            
            print(f"Successfully migrated {migrated_count} persons")
            
        finally:
            db.close()
    
    async def migrate_employees(self):
        """Migrate employees from PostgreSQL to Firebase"""
        print("Migrating employees...")
        db = self.SessionLocal()
        try:
            sql_employees = db.query(SQLEmployee).all()
            migrated_count = 0
            
            for sql_employee in sql_employees:
                try:
                    # Check if employee already exists in Firebase
                    existing = await firebase_service.get_document('employees', str(sql_employee.id))
                    if existing:
                        print(f"Employee {sql_employee.name} already exists, skipping...")
                        continue
                    
                    employee = Employee(
                        id=str(sql_employee.id),
                        name=sql_employee.name,
                        email=sql_employee.email,
                        department=sql_employee.department,
                        role=sql_employee.role,
                        phone=sql_employee.phone,
                        created_at=sql_employee.created_at
                    )
                    
                    # Add to Firebase with specific ID
                    doc_ref = firebase_service.db.collection('employees').document(str(sql_employee.id))
                    doc_ref.set(employee.to_dict())
                    migrated_count += 1
                    print(f"Migrated employee: {sql_employee.name}")
                    
                except Exception as e:
                    print(f"Error migrating employee {sql_employee.name}: {e}")
            
            print(f"Successfully migrated {migrated_count} employees")
            
        finally:
            db.close()
    
    async def migrate_detections(self):
        """Migrate detections from PostgreSQL to Firebase"""
        print("Migrating detections...")
        db = self.SessionLocal()
        try:
            sql_detections = db.query(SQLDetection).all()
            migrated_count = 0
            
            for sql_detection in sql_detections:
                try:
                    detection = Detection(
                        id=str(sql_detection.id),
                        person_id=str(sql_detection.person_id) if sql_detection.person_id else None,
                        name=sql_detection.name,
                        confidence=sql_detection.confidence,
                        liveness_score=sql_detection.liveness_score,
                        liveness_label=sql_detection.liveness_label,
                        meta=sql_detection.meta,
                        created_at=sql_detection.created_at
                    )
                    
                    # Add to Firebase with specific ID
                    doc_ref = firebase_service.db.collection('detections').document(str(sql_detection.id))
                    doc_ref.set(detection.to_dict())
                    migrated_count += 1
                    
                    if migrated_count % 100 == 0:
                        print(f"Migrated {migrated_count} detections...")
                    
                except Exception as e:
                    print(f"Error migrating detection {sql_detection.id}: {e}")
            
            print(f"Successfully migrated {migrated_count} detections")
            
        finally:
            db.close()
    
    async def migrate_face_images(self):
        """Migrate face images from PostgreSQL to Firebase"""
        print("Migrating face images...")
        db = self.SessionLocal()
        try:
            sql_face_images = db.query(SQLFaceImage).all()
            migrated_count = 0
            
            for sql_face_image in sql_face_images:
                try:
                    # Upload image to Firebase Storage
                    image_url = await firebase_service.upload_face_image(
                        sql_face_image.image_data,
                        str(sql_face_image.employee_id),
                        f"migrated_{sql_face_image.id}.jpg"
                    )
                    
                    face_image = FaceImage(
                        id=str(sql_face_image.id),
                        employee_id=str(sql_face_image.employee_id),
                        mime_type=sql_face_image.mime_type,
                        image_url=image_url,
                        created_at=sql_face_image.created_at
                    )
                    
                    # Add to Firebase with specific ID
                    doc_ref = firebase_service.db.collection('faceImages').document(str(sql_face_image.id))
                    doc_ref.set(face_image.to_dict())
                    migrated_count += 1
                    print(f"Migrated face image for employee {sql_face_image.employee_id}")
                    
                except Exception as e:
                    print(f"Error migrating face image {sql_face_image.id}: {e}")
            
            print(f"Successfully migrated {migrated_count} face images")
            
        finally:
            db.close()
    
    async def run_migration(self):
        """Run the complete migration process"""
        print("Starting migration from PostgreSQL to Firebase...")
        print("=" * 50)
        
        try:
            # Test Firebase connection
            await firebase_service.get_documents('employees', limit_count=1)
            print("Firebase connection successful")
        except Exception as e:
            print(f"Firebase connection failed: {e}")
            print("Please check your Firebase configuration")
            return
        
        # Run migrations
        await self.migrate_persons()
        await self.migrate_employees()
        await self.migrate_detections()
        await self.migrate_face_images()
        
        print("=" * 50)
        print("Migration completed!")

async def main():
    migrator = DataMigrator()
    await migrator.run_migration()

if __name__ == "__main__":
    asyncio.run(main())
