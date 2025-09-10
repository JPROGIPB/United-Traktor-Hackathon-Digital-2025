from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse, JSONResponse
import cv2
from ..models.face_model import get_model

router = APIRouter()
model = get_model()

last_faces = []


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
        interval = 2  # detect every 2 frames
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
            yield (b"--frame\r\n" b"Content-Type: image/jpeg\r\n\r\n" + buf.tobytes() + b"\r\n")
    finally:
        cap.release()


@router.get('/stream')
def stream(device: int = Query(0)):
    try:
        return StreamingResponse(_mjpeg(device), media_type='multipart/x-mixed-replace; boundary=frame')
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get('/stream/status')
def status():
    return JSONResponse({
        'count': len(last_faces),
        'faces': last_faces
    })


