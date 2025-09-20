import os
import firebase_admin
from firebase_admin import credentials, firestore, storage
from google.cloud import firestore as firestore_client
from datetime import datetime
from typing import Optional, Dict, Any, List
import json

class FirebaseConfig:
    def __init__(self):
        self.db = None
        self.bucket = None
        self.initialized = False
        self._initialize_firebase()

    def _initialize_firebase(self):
        """Initialize Firebase Admin SDK"""
        try:
            # Check if Firebase is already initialized
            if firebase_admin._apps:
                self.db = firestore.client()
                self.bucket = storage.bucket()
                self.initialized = True
                return

            # Initialize Firebase Admin SDK
            # Option 1: Use service account key file
            service_account_path = os.getenv('FIREBASE_SERVICE_ACCOUNT_PATH')
            if service_account_path and os.path.exists(service_account_path):
                cred = credentials.Certificate(service_account_path)
                firebase_admin.initialize_app(cred, {
                    'storageBucket': os.getenv('FIREBASE_STORAGE_BUCKET')
                })
            else:
                # Option 2: Use environment variables for service account
                service_account_info = {
                    "type": "service_account",
                    "project_id": "merdekateam-hackaton",
                    "private_key_id": "0784dc950edf46205ef5aa1d3b56f0f7b76079f4",
                    "private_key": "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDOqnLEduRdCcVT\niSzOHRdD6uFiYos1tdDtb7T9/88pBi8FM1OtmWDVfGfZ31WImhodT/brYhaZ5pYa\nmTRaxizMk24+IJHlvQ6IQlqYHbGGIhxwPnjsdVi9ij/JH0KGt9RxSqwpA+DTmppK\niJ037Sz0mzEsH0lxhpE7R6ArWLKtND7EfrsuXFPwBFuNw6PxkQZb+KGZWSlma0xc\n8+G21jOsLCqD5cNvPpi5A/ldX+Sa7EdQnDcl163OB4xJBjuDOPB1FfK8ZM54zzpg\nESUWss5u/0cSZBmvJ9RMFqBGzlZphlNZ4An+33auvV1I2xEGYn0zf3+tSGw3MD9n\nUktFUqaNAgMBAAECggEAL3AOEH027Yk+324rF/OzAa7CRe5XRICjwMCls7D6mRDX\njbLKqBw/Dznzb54VWNoAmQ5gIAcfp3t3pIraquR2542G3mFlA+5JzeqnN2gHdgHR\n88zPPn2wHS/E9PJFN72uGMQ6cN64RnIkLOwfZHU/XrVZy+Yxmkq4fvoxsIl3WAyu\nMOYVuOiITBTu4hdM6zjwOW3jyEe/ZjEqocdqDc3IvbIHkmC3Z7HUniBRWtD4KJsL\nne4xL0363fAbHjCoyAPKDCJcwSt7frY+0ZYiPqmwFWcGIwpqlKQzVgpf40tssP6p\nP1hizyOUg7yhg7wDZINiKkC378WK5oM/YAlBPb3vCQKBgQD9Dzi8fTmmpX3eWzJy\n5of1xIHxB4Eegrt49Zj7eElxkLtX9qyAn7wWAt+m8a7ReNlO2PAwl5/nW/HJhCRD\nDOWKbPzxbY3JX1I/yrBQcmbNlBTNQuwbHmrgPV2IM4mlOH72mSO3EfOEAPyDQsH6\nyVAb8wznpNMwOIAoKYLKVWI1RQKBgQDRETgUuKlSJ9ox6UgwrlwojOkoxUdzDzVN\nVN1a2o2MfUUxfGSCudenICmhu7CvCvXykSi5b6OBpRdqMikmwoeFvJnDHML4awuS\nsrwCcaDNVkqr4AakcYXlxXnG63IyjERRygd72R6MFBcm8hbN6c75ckKXrzFGoUNS\nCWPPw0lMqQKBgQDJbv9jkm58h0js4T0EFxrsd/JTMP0Hk1q1SxHuQe58No/Z0iG3\n9O5buwfaNJFKbl7UE30FwPvoxths5wGSWcaxbFXfu6vcOkMXQjkcoCPSymfQh8+3\nOnwqaM5150hOuuzdUEMMq35iegKGXXJZNTvOM6b3EM2GmcLxtTFF67dT3QKBgAN8\nmwfVcJV7LqtobZjKP6U5fGX+rEth9IyenrZ2MKgoKrBBl9eKS+twoOEepTq2HxX1\nj81P7FUsMLDHt2H7GpGDbLkRULsd5eqDaplL1de22bX2HYY+knIbkgVcReJL7pPC\nn89T9qt1ZlFy9ihm/tmwKyYmeNbpt5q1p2F+q0lJAoGAZsvsJW+OxSZTEffPz5Ib\nPiK9KLzuCS5WScnbmP4irP1lyP/Q/iGkqZbo6oabNxO60V+iWvxgcgN9DvGgL/bM\nb8O0AY5w2DVH+KOB/OZOdcZVVDSex/JVpJ6NbDM5QnIutVCYOd9J0+B+6L5hGCcJ\niPtg2vY3sL+42MSGo+l6CCU=\n-----END PRIVATE KEY-----\n",
                    "client_email": "firebase-adminsdk-fbsvc@merdekateam-hackaton.iam.gserviceaccount.com",
                    "client_id": "115625178757771923280",
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
                    "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40merdekateam-hackaton.iam.gserviceaccount.com",
                    "universe_domain": "googleapis.com"
                }
                
                if all(service_account_info.values()):
                    cred = credentials.Certificate(service_account_info)
                    firebase_admin.initialize_app(cred, {
                        'storageBucket': os.getenv('FIREBASE_STORAGE_BUCKET')
                    })
                else:
                    # Option 3: Use default credentials (for production with proper IAM)
                    firebase_admin.initialize_app()

            self.db = firestore.client()
            self.bucket = storage.bucket()
            self.initialized = True
            print("Firebase initialized successfully")
            
        except Exception as e:
            print(f"Error initializing Firebase: {e}")
            self.initialized = False

    def get_collection(self, collection_name: str):
        """Get Firestore collection reference"""
        if not self.initialized:
            raise Exception("Firebase not initialized")
        return self.db.collection(collection_name)

    def get_document(self, collection_name: str, doc_id: str):
        """Get Firestore document reference"""
        if not self.initialized:
            raise Exception("Firebase not initialized")
        return self.db.collection(collection_name).document(doc_id)

    def upload_file(self, file_path: str, destination_path: str) -> str:
        """Upload file to Firebase Storage and return download URL"""
        if not self.initialized:
            raise Exception("Firebase not initialized")
        
        blob = self.bucket.blob(destination_path)
        blob.upload_from_filename(file_path)
        blob.make_public()
        return blob.public_url

    def upload_bytes(self, file_bytes: bytes, destination_path: str, content_type: str = 'image/jpeg') -> str:
        """Upload bytes to Firebase Storage and return download URL"""
        if not self.initialized:
            raise Exception("Firebase not initialized")
        
        blob = self.bucket.blob(destination_path)
        blob.upload_from_string(file_bytes, content_type=content_type)
        blob.make_public()
        return blob.public_url

    def delete_file(self, file_path: str) -> bool:
        """Delete file from Firebase Storage"""
        if not self.initialized:
            raise Exception("Firebase not initialized")
        
        try:
            blob = self.bucket.blob(file_path)
            blob.delete()
            return True
        except Exception as e:
            print(f"Error deleting file: {e}")
            return False

# Global Firebase instance
firebase_config = FirebaseConfig()
