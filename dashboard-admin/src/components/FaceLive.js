import React, { useEffect, useRef, useState, useCallback } from 'react';
import faceApiService from '../services/FaceApiService';
import * as faceapi from 'face-api.js';
import './FaceLive.css';

const FaceLive = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);
  const [fps, setFps] = useState(0);
  const lastTsRef = useRef(0);

  useEffect(() => {
    let stopped = false;
    const boot = async () => {
      try {
        setError(null);
        await faceApiService.initialize();
        if (stopped) return;
        setReady(true);
        await start();
      } catch (e) {
        setError(e.message || 'Initialization failed');
      }
    };
    boot();
    return () => { stopped = true; stop(); };
  }, []);

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: false
      });
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await new Promise((resolve) => {
          const handler = () => { resolve(); };
          if (video.readyState >= 1) resolve(); else video.onloadedmetadata = handler;
        });
        await video.play().catch(() => {});
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width || 0, canvas.height || 0);
        }
        lastTsRef.current = performance.now();
        setRunning(true);
        requestAnimationFrame(processFrame);
      }
    } catch (e) {
      setError('Camera error: ' + e.message);
    }
  }, []);

  const stop = useCallback(() => {
    const stream = videoRef.current?.srcObject;
    if (stream) stream.getTracks().forEach(t => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setRunning(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width || 0, canvas.height || 0);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width || 0, canvas.height || 0);
    }
  }, []);

  const drawScore = (ctx, x, y, score) => {
    const label = `${Math.round(score * 100) / 100}`;
    ctx.font = 'bold 14px Arial';
    const pad = 4; const w = ctx.measureText(label).width + pad * 2; const h = 18;
    ctx.fillStyle = '#2e6cf6'; ctx.fillRect(x, y - h, w, h);
    ctx.fillStyle = '#fff'; ctx.fillText(label, x + pad, y - 4);
  };

  const drawHud = (ctx) => {
    const text = `FPS: ${Math.round(fps)}`;
    ctx.font = 'bold 14px Arial';
    const pad = 6; const w = ctx.measureText(text).width + pad * 2; const h = 22;
    ctx.fillStyle = '#00000080'; ctx.fillRect(10, 10, w, h);
    ctx.fillStyle = '#00E676'; ctx.fillText(text, 10 + pad, 10 + h - 7);
  };

  const processFrame = useCallback(async (ts) => {
    if (!running || !videoRef.current || !canvasRef.current) return;

    if (lastTsRef.current) {
      const dt = ts - lastTsRef.current; if (dt > 0) setFps(1000 / dt);
    }
    lastTsRef.current = ts;

    const video = videoRef.current; const canvas = canvasRef.current; const ctx = canvas.getContext('2d');
    if (video.readyState < 2) { requestAnimationFrame(processFrame); return; }

    canvas.width = video.videoWidth || 640; canvas.height = video.videoHeight || 480;

    // Draw current frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    try {
      // Use the shared, previously working detector on the canvas
      const detections = await faceApiService.detectFacesFromCanvas(canvas);

      // Redraw frame and overlay
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Draw overlays similar to reference
      detections.forEach(det => {
        const { x, y, width, height } = det.detection.box;
        ctx.strokeStyle = '#2e6cf6'; ctx.lineWidth = 2; ctx.strokeRect(x, y, width, height);
        drawScore(ctx, x, y, det.detection.score);
        if (det.landmarks) {
          ctx.fillStyle = '#ff00ff';
          det.landmarks.positions.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill(); });
        }
        if (det.expressions) {
          const dominant = Object.entries(det.expressions).reduce((a, b) => (a[1] > b[1] ? a : b));
          const label = `${dominant[0]} ${Math.round(dominant[1] * 100)}%`;
          ctx.font = 'bold 13px Arial'; const pad = 4; const w2 = ctx.measureText(label).width + pad * 2; const h2 = 18;
          ctx.fillStyle = '#000000b0'; ctx.fillRect(x, y + height + 6, w2, h2);
          ctx.fillStyle = '#ffffff'; ctx.fillText(label, x + pad, y + height + 6 + h2 - 5);
        }
      });

      drawHud(ctx);
    } catch (e) {
      // ignore frame error
    }

    if (running) requestAnimationFrame(processFrame);
  }, [running, fps]);

  return (
    <div className="face-live">
      <div className="header">
        <h2>Live Face Stream</h2>
        <div className={`status ${ready ? 'ready' : 'loading'}`}>{ready ? 'READY' : 'LOADING...'}</div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="stage">
        <video ref={videoRef} autoPlay playsInline muted className="video" />
        <canvas ref={canvasRef} className="overlay" />
      </div>
      <div className="controls">
        <button disabled={!ready || running} onClick={start} className="btn start">Start</button>
        <button disabled={!running} onClick={stop} className="btn stop">Stop</button>
      </div>
      <p className="hint">Kotak biru = bounding box, titik magenta = landmarks, label = skor + ekspresi, pojok kiri atas = FPS.</p>
    </div>
  );
};

export default FaceLive;
