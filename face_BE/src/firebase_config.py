import os
import firebase_admin
from firebase_admin import credentials, firestore, storage
from fastapi import APIRouter
from typing import List, Dict, Any

# ===============================
# Firebase Config Class
# ===============================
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

            # Option 1: Use service account key file
            service_account_path = os.getenv("FIREBASE_SERVICE_ACCOUNT_PATH")
            if service_account_path and os.path.exists(service_account_path):
                cred = credentials.Certificate(service_account_path)
                firebase_admin.initialize_app(
                    cred, {"storageBucket": os.getenv("FIREBASE_STORAGE_BUCKET")}
                )
            else:
                # Option 2: Use environment variables for service account
                service_account_info = {
                    "type": "service_account",
                    "project_id": "merdekateam-hackaton",
                    "private_key_id": os.getenv("FIREBASE_PRIVATE_KEY_ID"),
                    "private_key": os.getenv("FIREBASE_PRIVATE_KEY").replace("\\n", "\n"),
                    "client_email": os.getenv("FIREBASE_CLIENT_EMAIL"),
                    "client_id": os.getenv("FIREBASE_CLIENT_ID"),
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
                    "client_x509_cert_url": os.getenv("FIREBASE_CLIENT_CERT_URL"),
                    "universe_domain": "googleapis.com",
                }

                if all(service_account_info.values()):
                    cred = credentials.Certificate(service_account_info)
                    firebase_admin.initialize_app(
                        cred, {"storageBucket": os.getenv("FIREBASE_STORAGE_BUCKET")}
                    )
                else:
                    # Option 3: Use default credentials
                    firebase_admin.initialize_app()

            self.db = firestore.client()
            self.bucket = storage.bucket()
            self.initialized = True
            print("✅ Firebase initialized successfully")

        except Exception as e:
            print(f"❌ Error initializing Firebase: {e}")
            self.initialized = False

    # ===============================
    # Firestore Helpers
    # ===============================
    def get_collection(self, collection_name: str):
        if not self.initialized:
            raise Exception("Firebase not initialized")
        return self.db.collection(collection_name)

    def get_document(self, collection_name: str, doc_id: str):
        if not self.initialized:
            raise Exception("Firebase not initialized")
        return self.db.collection(collection_name).document(doc_id)

    # ===============================
    # Storage Helpers
    # ===============================
    def upload_file(self, file_path: str, destination_path: str) -> str:
        if not self.initialized:
            raise Exception("Firebase not initialized")
        blob = self.bucket.blob(destination_path)
        blob.upload_from_filename(file_path)
        blob.make_public()
        return blob.public_url

    def upload_bytes(self, file_bytes: bytes, destination_path: str, content_type: str = "image/jpeg") -> str:
        if not self.initialized:
            raise Exception("Firebase not initialized")
        blob = self.bucket.blob(destination_path)
        blob.upload_from_string(file_bytes, content_type=content_type)
        blob.make_public()
        return blob.public_url

    def delete_file(self, file_path: str) -> bool:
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


# ===============================
# FastAPI Router for Employees
# ===============================
router = APIRouter()

@router.get("/employees")
def get_employees() -> List[Dict[str, Any]]:
    if not firebase_config.initialized:
        return {"error": "Firebase not initialized"}

    employees_ref = firebase_config.get_collection("employees").stream()
    employees = []
    for doc in employees_ref:
        emp = doc.to_dict()
        emp["id"] = doc.id
        employees.append(emp)
    return employees
