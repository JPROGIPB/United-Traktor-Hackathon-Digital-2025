import React, { useState, useRef } from "react";

const FaceLive = () => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [trainStatus, setTrainStatus] = useState("");
  const imgRef = useRef(null);
  const fileInputRef = useRef(null);

  const startStream = async () => {
    setError(null);
    try {
      const response = await fetch("http://127.0.0.1:8000/api/stream/start");
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Failed to start stream");
      }

      if (imgRef.current) {
        imgRef.current.src =
          "http://127.0.0.1:8000/api/stream/video?t=" + Date.now();
        setIsStreaming(true);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const stopStream = async () => {
    setError(null);
    try {
      await fetch("http://127.0.0.1:8000/api/stream/stop");
      if (imgRef.current) {
        imgRef.current.src = "";
      }
      setIsStreaming(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTrain = async (e) => {
    e.preventDefault();
    setError(null);
    setTrainStatus("⏳ Uploading and training...");

    if (!fileInputRef.current.files.length) {
      setError("Please select a file first");
      setTrainStatus("");
      return;
    }

    const formData = new FormData();
    formData.append("file", fileInputRef.current.files[0]);

    try {
      const res = await fetch("http://127.0.0.1:8000/api/train", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Failed to train model");
      }

      setTrainStatus("✅ Training completed: " + (data.message || "success"));
    } catch (err) {
      setError(err.message);
      setTrainStatus("");
    }
  };

  return (
    <div style={{ padding: "20px", textAlign: "center" }}>
      <h2>Face Recognition Stream & Training</h2>

      {error && (
        <div
          style={{
            color: "red",
            background: "#ffebee",
            padding: "10px",
            margin: "10px 0",
            borderRadius: "4px",
          }}
        >
          Error: {error}
        </div>
      )}

      {/* Stream Box */}
      <div style={{ margin: "20px 0" }}>
        <img
          ref={imgRef}
          alt="Face Recognition Stream"
          style={{
            width: "640px",
            height: "480px",
            border: "2px solid #ccc",
            borderRadius: "8px",
            background: "#000",
          }}
        />
      </div>

      {/* Stream Buttons */}
      <div>
        {!isStreaming ? (
          <button
            onClick={startStream}
            style={{
              padding: "10px 20px",
              background: "#4CAF50",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            Start Stream
          </button>
        ) : (
          <button
            onClick={stopStream}
            style={{
              padding: "10px 20px",
              background: "#f44336",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            Stop Stream
          </button>
        )}
      </div>

      {/* Training Upload */}
      <div
        style={{
          marginTop: "30px",
          padding: "20px",
          border: "2px dashed #1976d2",
          borderRadius: "8px",
          width: "400px",
          marginLeft: "auto",
          marginRight: "auto",
          background: "#e3f2fd",
        }}
      >
        <h3>Train Model</h3>
        <form onSubmit={handleTrain}>
          <input type="file" ref={fileInputRef} required />
          <br />
          <br />
          <button
            type="submit"
            style={{
              padding: "10px 20px",
              background: "#1976d2",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "16px",
            }}
          >
            Upload & Train
          </button>
        </form>
        <div style={{ marginTop: "15px", fontWeight: "bold" }}>
          {trainStatus}
        </div>
      </div>
    </div>
  );
};

export default FaceLive;
