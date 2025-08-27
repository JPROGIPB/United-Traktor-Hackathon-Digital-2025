from flask import Blueprint, jsonify, Response
import cv2
from services.face_detection_service import FaceDetectionService
from services.camera_service import CameraService

face_detection_bp = Blueprint('face_detection', __name__)
face_detector = FaceDetectionService()
camera = CameraService()

def generate_frames():
    while True:
        success, frame = camera.get_frame()
        if not success:
            break
        
        face_locations, face_names = face_detector.detect_faces(frame)
        
        # Gambar kotak di sekitar wajah
        for (top, right, bottom, left), name in zip(face_locations, face_names):
            cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
            cv2.putText(frame, name, (left, top - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (0, 255, 0), 2)
        
        ret, buffer = cv2.imencode('.jpg', frame)
        frame = buffer.tobytes()
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')

@face_detection_bp.route('/video_feed')
def video_feed():
    return Response(generate_frames(),
                   mimetype='multipart/x-mixed-replace; boundary=frame')

class FaceDetectionController:
    def __init__(self, face_detection_service):
        self.face_detection_service = face_detection_service

    def process_image(self, image):
        # Process the image for face detection
        results = self.face_detection_service.detect_faces(image)
        return results

    def get_face_detection_results(self, request):
        # Handle the request for face detection
        image = request.files['image']
        results = self.process_image(image)
        return {
            'success': True,
            'data': results
        }