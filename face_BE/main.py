import cv2
import threading
import time
import pickle
import os
import numpy as np
from datetime import datetime
from flask import Flask, Response, request, jsonify
from flask import send_file, send_from_directory, abort
try:
    from flask_cors import CORS
except Exception:
    CORS = None
from ultralytics import YOLO
import face_recognition

# Firebase
import firebase_admin
from firebase_admin import credentials, db

# ==========================
# CONFIG
# ==========================
YOLO_MODEL_PATH = "runs/obb/yolov8_obb_training/weights/best.pt"
# Use absolute paths based on this script's directory so file writes/read occur
BASE_DIR = os.path.dirname(__file__)
FACE_ENCODING_PATH = os.path.join(BASE_DIR, "encodings.pickle")
SERVICE_ACCOUNT_JSON = "serviceAccountKey.json"
DATABASE_URL = "https://merdekateam-hackaton-default-rtdb.asia-southeast1.firebasedatabase.app/"
VIDEO_SRC = 0
THRESHOLD_FACE = 0.45
# Recognition/runtime tuning
SAMPLE_TIMEOUT = 4.0  # seconds to sample frames while waiting flag is true
SAMPLE_INTERVAL = 0.7  # seconds between samples
MIN_SAMPLES = 3
MIN_AGREE = 2
CONFIDENCE_THRESHOLD = 0.3  # derived confidence threshold (0..1) - lowered as requested

# ==========================
# INIT YOLO
# ==========================
print("[INFO] Loading YOLO spoof model...")
yolo_model = YOLO(YOLO_MODEL_PATH)

# ==========================
# LOAD FACE ENCODINGS
# ==========================
print("[INFO] Loading face encodings...")
if not os.path.exists(FACE_ENCODING_PATH):
    print("[WARN] Face encoding file not found! Initializing empty store.")
    face_data = {"encodings": [], "names": []}
    try:
        with open(FACE_ENCODING_PATH, "wb") as f:
            pickle.dump(face_data, f)
    except Exception as _:
        pass
else:
    with open(FACE_ENCODING_PATH, "rb") as f:
        face_data = pickle.load(f)

# ==========================
# INIT FIREBASE
# ==========================
firebase_enabled = False
try:
    if os.path.exists(SERVICE_ACCOUNT_JSON):
        cred = credentials.Certificate(SERVICE_ACCOUNT_JSON)
        if not firebase_admin._apps:
            firebase_admin.initialize_app(cred, {"databaseURL": DATABASE_URL})
        ref = db.reference("/")
        root = ref.get()
        if root is None or "detections" not in root:
            db.reference("/detections").set({"created_at": datetime.utcnow().isoformat()})
        firebase_enabled = True
        print("[INFO] Firebase connected")
    else:
        print("[WARN] Service account file not found, Firebase disabled")
except Exception as e:
    print(f"[WARN] Firebase init failed: {e}")

# ==========================
# FIREBASE HELPER
# ==========================
def _owner_node_name(name):
    if not name or name.lower() in ["unknown", "no_face", "none"]:
        return "unknown"
    return "".join(c for c in name if c.isalnum() or c in ("-", "_")).strip()

def update_owner_detection(owner_name, is_known, spoof, extra=None):
    if not firebase_enabled:
        return False

    owner_node = _owner_node_name(owner_name if is_known else "unknown")
    timestamp = datetime.utcnow().isoformat()

    payload = {
        "timestamp": timestamp,
        "name": owner_name if is_known else "unknown",
        "is_known": bool(is_known),
        "spoof": bool(spoof)
    }
    if extra and isinstance(extra, dict):
        payload.update(extra)

    try:
        ref = db.reference(f"/detections/{owner_node}")
        ref.set(payload)  # overwrite node (update)
        print(f"[FIREBASE] updated /detections/{owner_node}")
        return True
    except Exception as e:
        print(f"[WARN] update_owner_detection failed: {e}")
        return False


def write_face_result(validated, face_name, confidence, spoof, extra=None):
    """Write standardized face recognition result to /logic_tables/face_recognition"""
    if not firebase_enabled:
        return False
    try:
        ts = datetime.utcnow().isoformat()
        payload = {
            "validated": bool(validated),
            "face_name": face_name or "",
            "confidence": float(confidence) if confidence is not None else 0.0,
            "spoof": bool(spoof),
            "ts": ts,
        }
        if extra and isinstance(extra, dict):
            payload.update(extra)
        db.reference('/logic_tables/face_recognition').set(payload)
        print(f"[FIREBASE] wrote /logic_tables/face_recognition -> {payload}")
        return True
    except Exception as e:
        print(f"[WARN] write_face_result failed: {e}")
        return False


def monitor_rfid_and_recognize():
    """Background thread: watch /logic_tables/rfid_validation for waiting flag and run robust recognition."""
    if not firebase_enabled:
        print("[MONITOR] Firebase disabled, skipping RFID monitor")
        return

    last_seen_request_ts = None
    while True:
        try:
            node = db.reference('/logic_tables/rfid_validation').get()
            if not node:
                time.sleep(0.5)
                continue

            waiting = bool(node.get('waiting'))
            rfid_uid = node.get('rfid_uid') or ''
            rfid_name = node.get('rfid_name') or ''

            if waiting and rfid_uid and rfid_name:
                print(f"[MONITOR] Detected waiting RFID={rfid_uid} name={rfid_name}")
                start = time.time()
                samples = 0
                agree_count = 0
                confidences = []
                any_spoof = False
                best_face_name = None

                # sample loop
                while time.time() - start < SAMPLE_TIMEOUT and samples < (MIN_SAMPLES * 2):
                    with frame_lock:
                        if current_frame is None:
                            time.sleep(0.1)
                            continue
                        frame = current_frame.copy()

                    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    boxes = face_recognition.face_locations(rgb, model='hog')
                    encs = face_recognition.face_encodings(rgb, boxes)

                    # spoof detection (YOLO) on the same frame
                    spoof_result = yolo_model(frame, conf=0.5, iou=0.5, verbose=False)[0]
                    is_spoof = (spoof_result.obb is not None and len(spoof_result.obb) > 0)
                    if is_spoof:
                        any_spoof = True

                    # evaluate encodings
                    if len(encs) > 0:
                        # pick first face (closest to camera) as candidate
                        enc = encs[0]
                        if len(face_data.get('encodings', [])) > 0:
                            distances = face_recognition.face_distance(face_data['encodings'], enc)
                            best_idx = int(np.argmin(distances))
                            best_distance = float(distances[best_idx])
                            # derive confidence from distance (smaller distance -> higher confidence)
                            conf = max(0.0, min(1.0, 1.0 - (best_distance / 0.6)))
                            matched_name = face_data['names'][best_idx]
                            print(f"[SAMPLE] found face {matched_name} dist={best_distance:.3f} conf={conf:.2f} spoof={is_spoof}")
                            samples += 1
                            confidences.append(conf)
                            # consider it an agree if names equal and distance within THRESHOLD_FACE
                            if matched_name and matched_name == rfid_name and best_distance <= THRESHOLD_FACE:
                                agree_count += 1
                                best_face_name = matched_name
                        else:
                            print('[SAMPLE] No stored face encodings available')
                    else:
                        print('[SAMPLE] No face detected in this frame')

                    # early exit if we already have strong agreement
                    if samples >= MIN_SAMPLES and agree_count >= MIN_AGREE and not any_spoof:
                        break

                    time.sleep(SAMPLE_INTERVAL)

                # decide
                avg_conf = float(np.mean(confidences)) if len(confidences) > 0 else 0.0
                validated = (agree_count >= MIN_AGREE) and (avg_conf >= CONFIDENCE_THRESHOLD) and (not any_spoof)

                print(f"[DECIDE] samples={samples} agree={agree_count} avg_conf={avg_conf:.2f} spoof={any_spoof} -> validated={validated}")

                # write result to DB
                extra = { 'rfid_uid': rfid_uid, 'expected_name': rfid_name }
                write_face_result(validated, best_face_name if validated else '', avg_conf, any_spoof, extra)

                # small cooldown to avoid reprocessing same waiting flag immediately
                time.sleep(0.5)
            else:
                time.sleep(0.4)
        except Exception as e:
            print(f"[MONITOR] error: {e}")
            time.sleep(1.0)

# ==========================
# VIDEO CAPTURE (Shared Buffer)
# ==========================
cap = cv2.VideoCapture(VIDEO_SRC)
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

frame_lock = threading.Lock()
current_frame = None

def capture_frames():
    global current_frame
    while True:
        ret, frame = cap.read()
        if not ret:
            continue
        with frame_lock:
            current_frame = frame.copy()
        time.sleep(0.01)  # ~100 FPS capture max

# ==========================
# THREAD: Face Recognition + Spoof Detection
# ==========================
# buffer untuk API hasil recognition sederhana
last_recognition_results = {"results": []}
def recognition_and_spoof():
    global current_frame
    global last_recognition_results
    while True:
        # ambil snapshot sekali saja (lock cepat)
        with frame_lock:
            if current_frame is None:
                time.sleep(0.05)
                continue
            frame = current_frame.copy()

        # process (di luar lock)
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        boxes = face_recognition.face_locations(rgb, model="hog")
        encodings = face_recognition.face_encodings(rgb, boxes)

        # spoof detection (YOLO)
        spoof_result = yolo_model(frame, conf=0.5, iou=0.5, verbose=False)[0]
        is_spoof = (spoof_result.obb is not None and len(spoof_result.obb) > 0)

        names = []
        for encoding in encodings:
            matches = face_recognition.compare_faces(face_data["encodings"], encoding, tolerance=THRESHOLD_FACE)
            face_distances = face_recognition.face_distance(face_data["encodings"], encoding)
            name = "Unknown"
            if len(face_distances) > 0:
                best_match_idx = np.argmin(face_distances)
                if matches[best_match_idx]:
                    name = face_data["names"][best_match_idx]
            names.append(name)

        # update ke firebase
        if len(names) > 0:
            for n in names:
                update_owner_detection(n, n != "Unknown", is_spoof)
                print(f"[RESULT] {n} | spoof={is_spoof}")
            # simpan hasil untuk endpoint polling
            last_recognition_results = {"results": [{"name": n} for n in names]}
        else:
            update_owner_detection("no_face", False, is_spoof)
            print(f"[RESULT] no_face | spoof={is_spoof}")
            last_recognition_results = {"results": []}

        time.sleep(1)  # detection interval

# ==========================
# STREAM FUNCTIONS
# ==========================
def generate_frames():
    """YOLO stream"""
    global current_frame
    while True:
        with frame_lock:
            if current_frame is None:
                time.sleep(0.03)
                continue
            frame = current_frame.copy()

        results = yolo_model(frame, conf=0.5, iou=0.5, verbose=False)
        annotated_frame = results[0].plot()

        ret, buffer = cv2.imencode(".jpg", annotated_frame)
        if not ret:
            continue
        yield (b"--frame\r\n"
               b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")
        time.sleep(0.03)  # ~30 FPS limit

def generate_face_detection():
    """Raw face stream (tanpa YOLO overlay)"""
    global current_frame
    while True:
        with frame_lock:
            if current_frame is None:
                time.sleep(0.03)
                continue
            frame = current_frame.copy()

        ret, buffer = cv2.imencode(".jpg", frame)
        if not ret:
            continue
        yield (b"--frame\r\n"
               b"Content-Type: image/jpeg\r\n\r\n" + buffer.tobytes() + b"\r\n")
        time.sleep(0.06)  # ~15 FPS limit biar tidak freeze

# ==========================
# FLASK APP
# ==========================
app = Flask(__name__)
if 'CORS' in globals() and CORS is not None:
    CORS(app)

# Fallback CORS headers if flask_cors is unavailable or misconfigured
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    return response

@app.route("/video_stream")
def video_feed():
    return Response(generate_frames(),
                    mimetype="multipart/x-mixed-replace; boundary=frame")

@app.route("/face_stream")
def face_feed():
    return Response(generate_face_detection(),
                    mimetype="multipart/x-mixed-replace; boundary=frame")

# ==========================
# SIMPLE API ENDPOINTS
# ==========================

@app.route("/api/recognition/results", methods=["GET", "OPTIONS"])
def recognition_results():
    if request.method == "OPTIONS":
        return ("", 204)
    return jsonify(last_recognition_results)


# Serve known face profile image for an owner name (first available image in folder)
@app.route('/api/known_face_photo')
def known_face_photo():
    name = request.args.get('name', '')
    if not name:
        abort(400)
    # sanitize folder name similar to owner node name
    folder = _owner_node_name(name)
    base_dir = os.path.join(os.path.dirname(__file__), 'face_recognition_package', 'data', 'known_faces')
    user_dir = os.path.join(base_dir, folder)
    if not os.path.exists(user_dir) or not os.path.isdir(user_dir):
        # try with raw name (some folders use display names)
        alt_dir = os.path.join(base_dir, name)
        if os.path.exists(alt_dir) and os.path.isdir(alt_dir):
            user_dir = alt_dir
        else:
            # as a fallback, check the special 'profil_employee' directory for files named after the person
            profil_dir = os.path.join(base_dir, 'profil_employee')
            if os.path.exists(profil_dir) and os.path.isdir(profil_dir):
                # try to find a file whose basename matches the name (case-insensitive)
                lname = name.lower()
                for f in os.listdir(profil_dir):
                    if not f.lower().endswith(('.jpg', '.jpeg', '.png')):
                        continue
                    base = os.path.splitext(f)[0].lower()
                    if base == folder.lower() or base == lname or base.replace(' ', '') == lname.replace(' ', ''):
                        img_path = os.path.join(profil_dir, f)
                        try:
                            return send_file(img_path, mimetype='image/jpeg')
                        except Exception:
                            abort(500)
            abort(404)

    # find first image file
    try:
        files = [f for f in os.listdir(user_dir) if os.path.isfile(os.path.join(user_dir, f)) and f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        if not files:
            abort(404)
        # sort for deterministic result and pick first
        files.sort()
        img_path = os.path.join(user_dir, files[0])
        return send_file(img_path, mimetype='image/jpeg')
    except Exception:
        abort(500)


# Serve profil_employee folder as static files so frontend can reference by path
@app.route('/profil_employee/<path:filename>')
def profil_employee_static(filename):
    base = os.path.join(os.path.dirname(__file__), 'face_recognition_package', 'data', 'known_faces', 'profil_employee')
    if not os.path.exists(os.path.join(base, filename)):
        abort(404)
    return send_from_directory(base, filename)

@app.route("/api/register", methods=["POST", "OPTIONS"])
def api_register():
    if request.method == "OPTIONS":
        return ("", 204)
    try:
        name = request.form.get("name", "").strip()
        # Support multiple files (folder upload via webkitdirectory or multiple file inputs)
        files = request.files.getlist("files")
        # fallback to single-file param 'file' for backward compatibility
        if (not files or len(files) == 0) and request.files.get("file"):
            files = [request.files.get("file")]

        if not name or not files or len(files) == 0:
            return jsonify({"detail": "name and one or more image files are required"}), 400

        images_received = 0
        images_with_faces = 0
        faces_added = 0

        for idx, f in enumerate(files):
            try:
                file_bytes = f.read()
                image_array = np.frombuffer(file_bytes, dtype=np.uint8)
                image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)
                if image is None:
                    continue
                images_received += 1

                rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
                boxes = face_recognition.face_locations(rgb, model="hog")
                encs = face_recognition.face_encodings(rgb, boxes)
                if len(encs) == 0:
                    continue

                # Save each encoding (one per detected face in the image)
                for enc in encs:
                    face_data.setdefault("encodings", []).append(enc)
                    face_data.setdefault("names", []).append(name)
                    faces_added += 1

                images_with_faces += 1

                # Save sample image into a per-user folder for traceability
                try:
                    # use same base dir as other functions (absolute path)
                    user_dir = os.path.join(BASE_DIR, "face_recognition_package", "data", "known_faces", _owner_node_name(name))
                    os.makedirs(user_dir, exist_ok=True)
                    filename = f"{name}_{int(time.time())}_{idx}.jpg"
                    target_path = os.path.join(user_dir, filename)
                    saved = cv2.imwrite(target_path, image)
                    if not saved:
                        print(f"[REGISTER] failed to write image to {target_path}")
                    else:
                        print(f"[REGISTER] saved image to {target_path}")
                except Exception as e:
                    print(f"[REGISTER] file save error: {e}")
            except Exception as inner_e:
                # ignore single-file errors and continue processing others
                print(f"[REGISTER] file processing error: {inner_e}")
                continue

        if faces_added == 0:
            return jsonify({"detail": "no faces found in provided images"}), 400

        # persist encodings after processing all images
        with open(FACE_ENCODING_PATH, "wb") as f:
            pickle.dump(face_data, f)

        return jsonify({
            "detail": f"registered {name}",
            "images_received": images_received,
            "images_with_faces": images_with_faces,
            "faces_added": faces_added
        }), 200
    except Exception as e:
        return jsonify({"detail": str(e)}), 500

@app.route("/api/train/full", methods=["POST", "OPTIONS"])
def api_train_full():
    if request.method == "OPTIONS":
        return ("", 204)
    try:
        with open(FACE_ENCODING_PATH, "wb") as f:
            pickle.dump(face_data, f)
        return jsonify({"detail": "full retrain completed"}), 200
    except Exception as e:
        return jsonify({"detail": str(e)}), 500

if __name__ == "__main__":
    threading.Thread(target=capture_frames, daemon=True).start()
    threading.Thread(target=recognition_and_spoof, daemon=True).start()
    # Start RFID-wait monitor that samples multiple frames and writes final decision
    threading.Thread(target=monitor_rfid_and_recognize, daemon=True).start()
    app.run(host="0.0.0.0", port=5000, debug=False, threaded=True)