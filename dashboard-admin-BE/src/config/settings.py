import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'your-secret-key')
    DATABASE_URL = os.getenv('DATABASE_URL', 'sqlite:///face_detection.db')
    FACE_DETECTION_MODEL_PATH = os.getenv('FACE_DETECTION_MODEL_PATH', 'models/face_detection_model')
    ALLOWED_CAMERA_INDEXES = [0, 1]  # 0 for internal, 1 for external camera

DEBUG = True

# API configuration
API_KEY = 'your_api_key'
API_URL = 'https://api.example.com'