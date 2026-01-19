from ultralytics import YOLO
import cv2
import numpy as np

# Load model (ganti dengan path model hasil training Anda)
model_path = 'runs/obb/yolov8_obb_training/weights/best.pt'  # atau 'last.pt'
model = YOLO(model_path)

print(f"✓ Model loaded from: {model_path}")
print("✓ Press 'q' to quit")
print("✓ Press 's' to save screenshot")

# Buka webcam (0 = default webcam, 1 = webcam eksternal)
cap = cv2.VideoCapture(0)

# Set resolusi webcam (opsional)
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)

# Check apakah webcam berhasil dibuka
if not cap.isOpened():
    print("❌ Error: Tidak bisa membuka webcam")
    exit()

# Counter untuk screenshot
screenshot_count = 0

# FPS calculation
fps_list = []

while True:
    # Baca frame dari webcam
    ret, frame = cap.read()
    
    if not ret:
        print("❌ Error: Tidak bisa membaca frame")
        break
    
    # Inference dengan YOLOv8-OBB
    results = model(frame, conf=0.5, iou=0.5, verbose=False)
    
    # Ambil hasil deteksi
    result = results[0]
    
    # Gambar bounding boxes dan labels
    annotated_frame = result.plot()
    
    # Tampilkan FPS
    fps = 1000 / (result.speed['inference'] + result.speed['preprocess'] + result.speed['postprocess'])
    fps_list.append(fps)
    if len(fps_list) > 30:
        fps_list.pop(0)
    avg_fps = np.mean(fps_list)
    
    cv2.putText(annotated_frame, f'FPS: {avg_fps:.1f}', (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
    
    # Tampilkan jumlah deteksi
    num_detections = len(result.obb) if result.obb is not None else 0
    cv2.putText(annotated_frame, f'Detections: {num_detections}', (10, 70),
                cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
    
    # Tampilkan detail setiap deteksi
    if result.obb is not None and len(result.obb) > 0:
        for i, box in enumerate(result.obb):
            conf = box.conf[0].item()
            cls = int(box.cls[0].item())
            class_name = model.names[cls]
            
            # Tampilkan info di console
            if i == 0:  # Print hanya deteksi pertama agar tidak spam
                print(f"Detected: {class_name} ({conf:.2f})")
    
    # Tampilkan frame
    cv2.imshow('YOLOv8-OBB Spoof Detection', annotated_frame)
    
    # Keyboard input
    key = cv2.waitKey(1) & 0xFF
    
    # Press 'q' untuk quit
    if key == ord('q'):
        print("✓ Quitting...")
        break
    
    # Press 's' untuk save screenshot
    elif key == ord('s'):
        screenshot_name = f'screenshot_{screenshot_count}.jpg'
        cv2.imwrite(screenshot_name, annotated_frame)
        print(f"✓ Screenshot saved: {screenshot_name}")
        screenshot_count += 1
    
    # Press 'c' untuk toggle confidence threshold
    elif key == ord('c'):
        print(f"Current confidence threshold: {model.overrides.get('conf', 0.5)}")

# Release webcam dan tutup windows
cap.release()
cv2.destroyAllWindows()

print("✓ Program selesai")