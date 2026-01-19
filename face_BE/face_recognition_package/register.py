import os
import cv2
from flask import Flask, request, jsonify

app = Flask(__name__)

DATASET_DIR = "dataset"
os.makedirs(DATASET_DIR, exist_ok=True)

@app.route("/register", methods=["POST"])
def register_user():
    """
    Body JSON:
    {
      "uid": "julman",
      "frames": [ ... base64 image array ... ]
    }
    """
    import base64
    data = request.json
    uid = data.get("uid")
    frames = data.get("frames", [])

    if not uid:
        return jsonify({"error": "uid required"}), 400

    user_folder = os.path.join(DATASET_DIR, uid)
    os.makedirs(user_folder, exist_ok=True)

    # simpan semua frame ke folder user
    for i, frame_b64 in enumerate(frames):
        img_bytes = base64.b64decode(frame_b64.split(",")[-1])
        img_path = os.path.join(user_folder, f"{uid}_{i}.jpg")
        with open(img_path, "wb") as f:
            f.write(img_bytes)

    return jsonify({"status": "ok", "saved": len(frames)})

if __name__ == "__main__":
    app.run(port=5001, debug=True)
