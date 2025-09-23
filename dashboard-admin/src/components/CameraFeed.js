import React, { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import "./CameraFeed.css";

const CameraFeed = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const streamRef = useRef(null);

  // Load models face-api.js
  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = "/models"; // pastikan folder public/models ada
      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    };
    loadModels();
  }, []);

  // Start video
  const startVideo = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsCameraOn(true);
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
    }
  };

  // Stop video
  const stopVideo = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOn(false);

    // clear canvas
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  // Face detection
  useEffect(() => {
    let interval;
    if (isCameraOn) {
      interval = setInterval(async () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas) return;
        if (video.readyState !== 4) return;

        // kalau ukuran video masih 0 → skip
        if (video.videoWidth === 0 || video.videoHeight === 0) return;

        const detections = await faceapi.detectAllFaces(
          video,
          new faceapi.TinyFaceDetectorOptions({
            inputSize: 416, // lebih besar supaya lebih akurat
            scoreThreshold: 0.5,
          })
        );

        const displaySize = {
          width: video.videoWidth,
          height: video.videoHeight,
        };

        // sesuaikan canvas
        canvas.width = displaySize.width;
        canvas.height = displaySize.height;
        faceapi.matchDimensions(canvas, displaySize);

        // resize hasil deteksi agar sesuai ukuran video
        const resizedDetections = faceapi.resizeResults(detections, displaySize);

        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);

        // gambar kotak hijau
        resizedDetections.forEach((det) => {
          const { x, y, width, height } = det.box;
          context.strokeStyle = "lime";
          context.lineWidth = 3;
          context.strokeRect(x, y, width, height);
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [isCameraOn]);

  return (
    <div className="camera-container" style={{ textAlign: "center" }}>
      {isLoading && !isCameraOn && <p>Memuat kamera...</p>}

      <div
        style={{
          position: "relative",
          display: "inline-block",
        }}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          onLoadedMetadata={() => {
            if (videoRef.current && canvasRef.current) {
              canvasRef.current.width = videoRef.current.videoWidth;
              canvasRef.current.height = videoRef.current.videoHeight;
            }
          }}
          style={{
            borderRadius: "12px",
            maxWidth: "800px", // batasi lebar biar proporsional
            width: "100%",     // responsif
            height: "auto",
          }}
        />
        <canvas
          ref={canvasRef}
          className="overlay"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            borderRadius: "12px",
          }}
        />
      </div>

      <div style={{ marginTop: "15px" }}>
        {!isCameraOn ? (
          <button onClick={startVideo} style={{ padding: "10px 20px" }}>
            🔴 Hidupkan Kamera
          </button>
        ) : (
          <button onClick={stopVideo} style={{ padding: "10px 20px" }}>
            ⚪ Matikan Kamera
          </button>
        )}
      </div>
    </div>
  );
};

export default CameraFeed;
