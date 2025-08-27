from flask import Blueprint, request, jsonify
from flask_cors import cross_origin
import cv2
import face_recognition
import numpy as np
import base64
from PIL import Image
import io

face_detection_bp = Blueprint('face_detection', __name__)

@face_detection_bp.route('/detect_faces', methods=['POST'])
@cross_origin()
def detect_faces():
    try:
        # Get image data from request
        data = request.json
        image_data = data['image'].split(',')[1]
        
        # Convert base64 to image
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))
        frame = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        # Convert to RGB for face_recognition
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        
        # Detect faces
        face_locations = face_recognition.face_locations(rgb_frame)
        print(f"Found {len(face_locations)} faces")
        
        # Return results
        faces = []
        for idx, (top, right, bottom, left) in enumerate(face_locations):
            faces.append({
                'id': idx + 1,
                'location': {
                    'top': int(top),
                    'right': int(right),
                    'bottom': int(bottom),
                    'left': int(left)
                },
                'name': f'Face {idx + 1}'
            })
        
        return jsonify({
            'success': True,
            'faces': faces,
            'count': len(faces)
        })
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500