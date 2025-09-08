#!/usr/bin/env python3
"""
Face Recognition Model Training Script
Jalankan script ini untuk train model dari dataset
"""

import os
import sys
import argparse
from src.models.face_model import FaceRecognitionModel

def main():
    parser = argparse.ArgumentParser(description='Train Face Recognition Model')
    parser.add_argument('--dataset', '-d', 
                       default='dataset', 
                       help='Path to dataset folder (default: dataset)')
    parser.add_argument('--model', '-m', 
                       default='src/models/face_model.pkl', 
                       help='Path to save model (default: src/models/face_model.pkl)')
    parser.add_argument('--validate', '-v', 
                       action='store_true', 
                       help='Validate dataset structure before training')
    
    args = parser.parse_args()
    
    # Check if dataset exists
    if not os.path.exists(args.dataset):
        print(f"Error: Dataset folder '{args.dataset}' not found!")
        print("Please make sure the dataset folder exists with the following structure:")
        print("dataset/")
        print("├── person_1/")
        print("│   ├── image1.jpg")
        print("│   ├── image2.jpg")
        print("│   └── ...")
        print("├── person_2/")
        print("│   ├── image1.jpg")
        print("│   └── ...")
        print("└── ...")
        sys.exit(1)
    
    # Validate dataset structure
    if args.validate:
        print("Validating dataset structure...")
        valid_persons = 0
        total_images = 0
        
        for person_name in os.listdir(args.dataset):
            person_folder = os.path.join(args.dataset, person_name)
            if os.path.isdir(person_folder):
                images = [f for f in os.listdir(person_folder) 
                         if f.lower().endswith(('.jpg', '.jpeg', '.png', '.bmp'))]
                if images:
                    valid_persons += 1
                    total_images += len(images)
                    print(f"✓ {person_name}: {len(images)} images")
                else:
                    print(f"⚠ {person_name}: No valid images found")
        
        print(f"\nDataset Summary:")
        print(f"Valid persons: {valid_persons}")
        print(f"Total images: {total_images}")
        
        if valid_persons == 0:
            print("Error: No valid persons found in dataset!")
            sys.exit(1)
        
        if total_images < 5:
            print("Warning: Very few images found. Consider adding more images for better accuracy.")
    
    # Initialize and train model
    print(f"\nInitializing Face Recognition Model...")
    model = FaceRecognitionModel(model_path=args.model)
    
    print(f"Starting training with dataset: {args.dataset}")
    success = model.train(args.dataset)
    
    if success:
        print(f"\n✓ Training completed successfully!")
        print(f"✓ Model saved to: {args.model}")
        
        # Show model info
        info = model.get_model_info()
        print(f"\nModel Information:")
        print(f"- Total encodings: {info['total_encodings']}")
        print(f"- Known persons: {len(info['known_persons'])}")
        print(f"- Persons: {', '.join(info['known_persons'])}")
        
        print(f"\nModel is ready to use!")
        print(f"You can now start the FastAPI server to use face recognition.")
        
    else:
        print(f"\n✗ Training failed!")
        print(f"Please check your dataset and try again.")
        sys.exit(1)

if __name__ == "__main__":
    main()