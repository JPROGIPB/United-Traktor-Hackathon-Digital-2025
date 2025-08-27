from flask import Flask
from flask_cors import CORS
from controllers.face_detection_controller import face_detection_bp

app = Flask(__name__)
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:3000"],
        "methods": ["GET", "POST"],
        "allow_headers": ["Content-Type"]
    }
})

app.register_blueprint(face_detection_bp, url_prefix='/api/face-detection')

if __name__ == '__main__':
    app.run(debug=True, port=5000)