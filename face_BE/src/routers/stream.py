from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse, JSONResponse
import cv2

# --- Face model handling ---
# biasanya dipanggil dari models/face_model.py, 
# di sini kita langsung buat fungsi get_model() agar mandiri.
import face_recognition

class FaceModel:
    def __init__(self):
        self.known_face_encodings = []
        self.known_face_names = []

    def process_frame(self, frame):
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        face_locations = face_recognition.face_locations(rgb_frame)
        face_encodings = face_recognition.face_encodings(rgb_frame, face_locations)

        faces = []
        for (top, right, bottom, left), face_encoding in zip(face_locations, face_encodings):
            name = "Unknown"
            matches = face_recognition.compare_faces(self.known_face_encodings, face_encoding)
            if True in matches:
                first_match_index = matches.index(True)
                name = self.known_face_names[first_match_index]

            # gambar kotak di wajah
            cv2.rectangle(frame, (left, top), (right, bottom), (0, 255, 0), 2)
            cv2.putText(frame, name, (left, top - 10), cv2.FONT_HERSHEY_SIMPLEX, 
                        0.8, (0, 255, 0), 2)

            faces.append({"name": name, "box": [top, right, bottom, left]})

        return frame, faces


# --- Inisialisasi router + model ---
router = APIRouter()
model = FaceModel()
last_faces = []


# --- Camera Handling ---
def _open_camera(index: int = 0):
    for backend in (cv2.CAP_DSHOW, cv2.CAP_MSMF, cv2.CAP_ANY):
        cap = cv2.VideoCapture(index, backend)
        if cap.isOpened():
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            cap.set(cv2.CAP_PROP_FPS, 30)
            return cap
        cap.release()
    cap = cv2.VideoCapture(index)
    return cap if cap.isOpened() else None


def _mjpeg(device: int = 0):
    cap = _open_camera(device)
    if cap is None:
        raise RuntimeError("Cannot open camera")
    try:
        i = 0
        interval = 5
        while True:
            ok, frame = cap.read()
            if not ok:
                continue
            if i % interval == 0:
                processed, faces = model.process_frame(frame)
                frame = processed
                global last_faces
                last_faces = faces
            i += 1

            ok, buf = cv2.imencode('.jpg', frame)
            if not ok:
                continue
            yield (b"--frame\r\n"
                   b"Content-Type: image/jpeg\r\n\r\n" + buf.tobytes() + b"\r\n")
    finally:
        cap.release()


# --- Routes ---
@router.get('/stream')
def stream(device: int = Query(0)):
    try:
        return StreamingResponse(
            _mjpeg(device),
            media_type='multipart/x-mixed-replace; boundary=frame'
        )
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get('/stream/status')
def status():
    return JSONResponse({
        'count': len(last_faces),
        'faces': last_faces
    })
