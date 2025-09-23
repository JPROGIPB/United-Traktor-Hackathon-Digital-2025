import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import "./CameraFeed.css";

const CameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load models face-api.js
  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = "/models"; // pastikan folder public/models ada
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
      startVideo();
    };
    loadModels();
  }, []);

  // Start video
  const startVideo = () => {
    navigator.mediaDevices
      .getUserMedia({ video: {} })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch((err) => console.error("Error accessing camera:", err));
  };

  // Detect face and draw box hijau
  useEffect(() => {
    let interval;
    if (videoRef.current) {
      interval = setInterval(async () => {
        if (videoRef.current && videoRef.current.readyState === 4) {
          setIsLoading(false);

          // deteksi wajah
          const detections = await faceapi.detectAllFaces(
            videoRef.current,
            new faceapi.TinyFaceDetectorOptions({
              inputSize: 320, // bisa coba 416 kalau wajah jauh
              scoreThreshold: 0.5,
            })
          );

          const canvas = canvasRef.current;
          const displaySize = {
            width: videoRef.current.videoWidth,
            height: videoRef.current.videoHeight,
          };

          // penting → samakan ukuran canvas dengan video
          faceapi.matchDimensions(canvas, displaySize);

          // resize hasil deteksi agar sesuai skala video
          const resizedDetections = faceapi.resizeResults(
            detections,
            displaySize
          );

          const context = canvas.getContext("2d");
          context.clearRect(0, 0, canvas.width, canvas.height);

          // gambar kotak hijau
          resizedDetections.forEach((det) => {
            const { x, y, width, height } = det.box;
            context.strokeStyle = "lime";
            context.lineWidth = 3;
            context.strokeRect(x, y, width, height);
          });
        }
      }, 100);
    }
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="camera-container">
      {isLoading && <p>Memuat kamera...</p>}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        style={{ width: "80%", height: "auto", borderRadius: "12px" }}
      />
      <canvas
        ref={canvasRef}
        className="overlay"
        style={{ width: "80%", height: "auto" }}
        />
    </div>
  );
};

export default CameraFeed;
