from ultralytics import YOLO
import yaml
import os

# Path ke dataset (current directory karena script ada di dalam folder dataset)
dataset_path = os.getcwd()  # Menggunakan current working directory

# Buat file data.yaml jika belum ada atau perlu update
data_config = {
    'path': os.path.abspath(dataset_path),  # path root dataset
    'train': 'train/images',  # path ke training images
    'val': 'valid/images',    # path ke validation images
    
    # Class names sesuai dataset
    'names': {
        0: 'model-spoof'
    },
    
    # Tambahkan test set
    'test': 'test/images'
}

# Simpan data.yaml
with open(os.path.join(dataset_path, 'data.yaml'), 'w') as f:
    yaml.dump(data_config, f, default_flow_style=False)

print("✓ File data.yaml telah dibuat/diupdate")

# Load model YOLOv8 (pilih salah satu)
# model = YOLO('yolov8n-obb.pt')  # nano - paling ringan
# model = YOLO('yolov8s-obb.pt')  # small
model = YOLO('yolov8m-obb.pt')    # medium - recommended
# model = YOLO('yolov8l-obb.pt')  # large
# model = YOLO('yolov8x-obb.pt')  # xlarge - paling akurat

print("✓ Model YOLOv8-OBB loaded")

# Training
results = model.train(
    data=os.path.join(dataset_path, 'data.yaml'),
    epochs=50,           # Jumlah epoch
    imgsz=640,           # Ukuran image
    batch=16,            # Batch size (sesuaikan dengan VRAM)
    name='yolov8_obb_training',  # Nama experiment
    patience=50,         # Early stopping patience
    save=True,           # Save checkpoint
    device='cpu',            # 0 = GPU pertama, 'cpu' untuk CPU
    workers=8,           # Jumlah worker untuk data loading
    optimizer='auto',    # Optimizer
    verbose=True,        # Print detail training
    seed=42,             # Random seed
    pretrained=True,     # Gunakan pretrained weights
    lr0=0.01,           # Initial learning rate
    lrf=0.01,           # Final learning rate
    momentum=0.937,      # SGD momentum
    weight_decay=0.0005, # Weight decay
    warmup_epochs=3,     # Warmup epochs
    cos_lr=False,        # Cosine LR scheduler
    close_mosaic=10,     # Disable mosaic augmentation di epoch terakhir
    resume=False,        # Resume dari checkpoint terakhir
    amp=True,            # Automatic Mixed Precision
    fraction=1.0,        # Fraction of dataset to train on
    profile=False,       # Profile speed
    freeze=None,         # Freeze layers (None atau list layer index)
    multi_scale=False,   # Multi-scale training
    overlap_mask=True,   # Overlap mask
    mask_ratio=4,        # Mask downsample ratio
    dropout=0.0,         # Dropout rate
    val=True,            # Validate during training
    plots=True,          # Save plots
)

print("\n✓ Training selesai!")
print(f"✓ Best weights: {results.save_dir}/weights/best.pt")
print(f"✓ Last weights: {results.save_dir}/weights/last.pt")

# Validasi model terbaik
print("\n--- Validating best model ---")
metrics = model.val()
print(f"mAP50-95: {metrics.box.map}")
print(f"mAP50: {metrics.box.map50}")
print(f"mAP75: {metrics.box.map75}")