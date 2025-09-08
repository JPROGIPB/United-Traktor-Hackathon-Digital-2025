import cv2
import numpy as np
from tensorflow.keras.models import load_model

class LivenessDetector:
    def __init__(self, spoof_model_path="src/models/spoof_model.h5", mask_model_path="src/models/mask_model.h5"):
        try:
            self.spoof_model = load_model(spoof_model_path)
            self.mask_model = load_model(mask_model_path)
            print("Liveness & Mask models loaded successfully")
        except Exception as e:
            print(f"Error loading liveness/mask model: {e}")
            self.spoof_model = None
            self.mask_model = None

    def detect_spoof(self, face_roi):
        """Deteksi apakah wajah real atau spoof (foto/video)."""
        if self.spoof_model is None:
            return "unknown"

        face_resized = cv2.resize(face_roi, (128, 128)) / 255.0
        face_resized = np.expand_dims(face_resized, axis=0)

        pred = self.spoof_model.predict(face_resized, verbose=0)[0][0]
        return "real" if pred > 0.5 else "spoof"

    def detect_mask(self, face_roi):
        """Deteksi apakah wajah pakai masker atau tidak."""
        if self.mask_model is None:
            return "unknown"

        face_resized = cv2.resize(face_roi, (128, 128)) / 255.0
        face_resized = np.expand_dims(face_resized, axis=0)

        pred = self.mask_model.predict(face_resized, verbose=0)[0]
        mask_class = np.argmax(pred)
        return "mask" if mask_class == 1 else "no_mask"
