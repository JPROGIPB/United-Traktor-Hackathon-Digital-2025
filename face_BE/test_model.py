import cv2
import numpy as np

class FaceRecognizer:
    def __init__(self):
        # Load model Haar Cascade bawaan OpenCV
        self.face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        )

    def predict(self, frame):
        try:
            # Konversi ke grayscale
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

            # Deteksi wajah
            faces = self.face_cascade.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=(30, 30)
            )

            results = []
            for (x, y, w, h) in faces:
                # Pastikan x,y,w,h integer
                x, y, w, h = map(int, [x, y, w, h])

                # Crop wajah dengan casting int
                face_roi = frame[y:y+h, x:x+w]

                # Simpan hasil (dummy: confidence selalu 0.9)
                results.append({
                    "box": [int(x), int(y), int(w), int(h)],
                    "confidence": 0.9
                })

            return results

        except Exception as e:
            print(f"Error in prediction: {e}")
            return []

def test_webcam_recognition():
    face_recognizer = FaceRecognizer()
    cap = cv2.VideoCapture(0)  # kamera default

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        results = face_recognizer.predict(frame)

        # Gambar kotak di wajah
        for res in results:
            x, y, w, h = res["box"]
            cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
            cv2.putText(
                frame,
                f"Conf: {res['confidence']:.2f}",
                (x, y - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 0),
                2
            )

        cv2.imshow("Face Recognition", frame)

        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    test_webcam_recognition()
