from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse, JSONResponse
import cv2
from models.face_recognition_model import get_face_model

router = APIRouter()
face_model = get_face_model()

# Shared state for simple status reporting
last_faces = []


def _open_camera(device_index: int = 0, backend: str | None = None):
    # Optional explicit backend
    if backend:
        backend_map = {
            'dshow': cv2.CAP_DSHOW,
            'msmf': cv2.CAP_MSMF,
            'any': cv2.CAP_ANY,
        }
        cap = cv2.VideoCapture(device_index, backend_map.get(backend.lower(), cv2.CAP_ANY))
        if cap.isOpened():
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            cap.set(cv2.CAP_PROP_FPS, 30)
            return cap
        cap.release()

    # Try multiple backends for better Windows compatibility
    candidates = [
        (device_index, cv2.CAP_DSHOW),
        (device_index, cv2.CAP_MSMF),
        (device_index, cv2.CAP_ANY),
    ]
    for index, backend in candidates:
        cap = cv2.VideoCapture(index, backend)
        if cap.isOpened():
            # Set a modest resolution to reduce backend issues
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            cap.set(cv2.CAP_PROP_FPS, 30)
            return cap
        cap.release()
    # Final attempt without specifying backend
    cap = cv2.VideoCapture(device_index)
    if cap.isOpened():
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        cap.set(cv2.CAP_PROP_FPS, 30)
        return cap
    return None


def _generate_mjpeg_frames(device_index: int = 0, backend: str | None = None):
    video_capture = _open_camera(device_index, backend)
    if video_capture is None:
        raise RuntimeError(f"Could not open camera index {device_index} for streaming")

    try:
        consecutive_failures = 0
        while True:
            success, frame = video_capture.read()
            if not success:
                consecutive_failures += 1
                if consecutive_failures >= 10:
                    # Try to reopen the camera if repeated failures
                    video_capture.release()
                    video_capture = _open_camera(device_index, backend)
                    if video_capture is None:
                        raise RuntimeError("Camera read failure and reopen attempt failed")
                    consecutive_failures = 0
                continue
            else:
                consecutive_failures = 0

            # Run detection
            try:
                faces = face_model.process_frame(frame)
                # Update shared state
                global last_faces
                last_faces = faces
                for face in faces:
                    top = face["location"]["top"]
                    right = face["location"]["right"]
                    bottom = face["location"]["bottom"]
                    left = face["location"]["left"]
                    name = face.get("name", "Unknown")
                    confidence = face.get("confidence", 0.0)

                    # Green bounding box
                    box_color = (0, 255, 0)
                    cv2.rectangle(frame, (left, top), (right, bottom), box_color, 2)

                    # Label with filled background above the box
                    label = f"{name} ({confidence:.2f})"
                    (text_w, text_h), baseline = cv2.getTextSize(
                        label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 2
                    )
                    label_top = max(top - text_h - baseline - 6, 0)
                    label_left = left
                    cv2.rectangle(
                        frame,
                        (label_left, label_top),
                        (label_left + text_w + 6, label_top + text_h + baseline + 6),
                        box_color,
                        thickness=-1
                    )
                    cv2.putText(
                        frame,
                        label,
                        (label_left + 3, label_top + text_h + 2),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.5,
                        (0, 0, 0),
                        2
                    )
            except Exception:
                pass

            success, encoded_image = cv2.imencode('.jpg', frame)
            if not success:
                continue

            frame_bytes = encoded_image.tobytes()
            yield (b"--frame\r\n"
                   b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n")
    finally:
        video_capture.release()


@router.get("/stream")
def stream_video(
    device: int = Query(0, description="Camera device index"),
    backend: str | None = Query(None, description="Camera backend: dshow|msmf|any")
):
    try:
        return StreamingResponse(
            _generate_mjpeg_frames(device_index=device, backend=backend),
            media_type='multipart/x-mixed-replace; boundary=frame'
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/stream/status")
def stream_status():
    # Return a lightweight snapshot of the last detections
    response = {
        "count": len(last_faces),
        "faces": [
            {
                "name": f.get("name", "Unknown"),
                "confidence": f.get("confidence", 0.0)
            }
            for f in last_faces
        ]
    }
    return JSONResponse(response)
