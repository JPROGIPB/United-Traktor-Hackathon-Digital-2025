import firebase_admin
from firebase_admin import credentials, db
import time

_app = None  # biar initialize sekali aja

def init_firebase(service_account: str, database_url: str):
    global _app
    if not _app:
        cred = credentials.Certificate(service_account)
        _app = firebase_admin.initialize_app(cred, {
            'databaseURL': database_url
        })

def push_detection_result(label: str, is_known: bool):
    ref = db.reference('/detections')
    payload = {
        'timestamp': int(time.time()),
        'label': label,
        'known': bool(is_known)
    }
    ref.push(payload)

def set_subject_presence(label: str, present: bool):
    ref = db.reference(f'/presence/{label}')
    ref.set(bool(present))
