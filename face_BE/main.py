#!/usr/bin/env python3
"""
Face Recognition FastAPI Server
Main application file
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.api.routes import router
from src.routers import train_api
import uvicorn
import os

# Create FastAPI app
app = FastAPI(
    title="Face Recognition API",
    description="FastAPI server untuk face recognition dengan streaming support",
    version="1.0.0"
)

# Add CORS middleware untuk allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Dalam production, specify domain React app
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(router, prefix="/api")
app.include_router(train_api.router, prefix="/api/train", tags=["train"])  # expose POST /api/train/

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "Face Recognition API Server",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "model_info": "/api/model/info",
            "start_stream": "/api/stream/start",
            "video_stream": "/api/stream/video",
            "recognition_results": "/api/recognition/results",
            "known_persons": "/api/persons/known",
            "train": "/api/train/"
        }
    }

if __name__ == "__main__":
    # Ensure directories exist
    os.makedirs("src/models", exist_ok=True)
    os.makedirs("dataset", exist_ok=True)
    
    print("Starting Face Recognition API Server...")
    print("Server will be available at: http://localhost:8000")
    print("API documentation: http://localhost:8000/docs")
    print("Video stream endpoint: http://localhost:8000/api/stream/video")
    
    # Run server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Auto reload saat development
        log_level="info"
    )