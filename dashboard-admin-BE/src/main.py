from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
import sys

# Ensure local package imports work regardless of CWD
CURRENT_DIR = os.path.dirname(__file__)
if CURRENT_DIR not in sys.path:
    sys.path.append(CURRENT_DIR)

from routers import face_detection
from routers import stream
from routers import faces
import cv2

app = FastAPI(title="Face Recognition API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(
    face_detection.router,
    prefix="/api/face-detection",
    tags=["face-detection"]
)

app.include_router(
    stream.router,
    prefix="/api",
    tags=["stream"]
)

app.include_router(
    faces.router,
    prefix="/api/faces",
    tags=["faces"]
)

def main():
    # Initialize the camera (0 is usually the default webcam)
    cap = cv2.VideoCapture(0)
    
    # Check if camera opened successfully
    if not cap.isOpened():
        print("Error: Could not open camera")
        return

    # Initialize the face detector
    detector = FaceDetector()

    print("Press 'q' to quit")
    
    while True:
        # Capture frame-by-frame
        ret, frame = cap.read()
        
        if not ret:
            print("Error: Can't receive frame")
            break

        # Detect faces in the frame
        face_coordinates = detector.detect_faces(frame)

        # Draw rectangles around detected faces
        output_frame = detector.draw_faces(frame, face_coordinates)

        # Display the output frame
        cv2.imshow('Face Detection', output_frame)

        # Break the loop if 'q' is pressed
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    # Release the camera and close windows
    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
    main()