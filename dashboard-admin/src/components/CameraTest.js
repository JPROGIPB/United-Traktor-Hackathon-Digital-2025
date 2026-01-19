import React, { useRef, useState } from 'react';

const CameraTest = () => {
  const videoRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const startCamera = async () => {
    try {
      setError(null);
      setIsLoading(true);
      
      console.log('Testing camera access...');
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia not supported');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
      
      console.log('Camera access granted:', mediaStream);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        setStream(mediaStream);
        
        videoRef.current.onloadedmetadata = () => {
          console.log('Video ready');
          videoRef.current.play();
          setIsLoading(false);
        };
      }
    } catch (error) {
      console.error('Camera error:', error);
      setError(error.message);
      setIsLoading(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  return (
    <div className="page-padding">
      <h2>Camera Test</h2>

      <div className="mb-3">
        <button
          onClick={stream ? stopCamera : startCamera}
          disabled={isLoading}
          className={`btn ${stream ? 'btn-danger' : 'btn-success'}`}
        >
          {isLoading ? 'Loading...' : stream ? 'Stop Camera' : 'Start Camera'}
        </button>
      </div>

      {error && (
        <div className="mb-3">
          <div className="alert alert-danger">Error: {error}</div>
        </div>
      )}

      <div className="camera-test-viewport">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ display: stream ? 'block' : 'none' }}
        />
        {!stream && (
          <div className="camera-overlay">Camera not active</div>
        )}
      </div>

      <div className="mt-3">
        <h3>Debug Info:</h3>
        <ul>
          <li>getUserMedia supported: {navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? 'Yes' : 'No'}</li>
          <li>Stream active: {stream ? 'Yes' : 'No'}</li>
          <li>Video ready: {videoRef.current && videoRef.current.readyState === 4 ? 'Yes' : 'No'}</li>
        </ul>
      </div>
    </div>
  );
};

export default CameraTest;
