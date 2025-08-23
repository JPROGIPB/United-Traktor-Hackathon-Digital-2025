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
    <div style={{ padding: '20px' }}>
      <h2>Camera Test</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <button 
          onClick={stream ? stopCamera : startCamera}
          disabled={isLoading}
          style={{
            padding: '10px 20px',
            backgroundColor: stream ? '#dc3545' : '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          {isLoading ? 'Loading...' : stream ? 'Stop Camera' : 'Start Camera'}
        </button>
      </div>

      {error && (
        <div style={{ 
          padding: '10px', 
          backgroundColor: '#f8d7da', 
          color: '#721c24', 
          borderRadius: '5px',
          marginBottom: '20px'
        }}>
          Error: {error}
        </div>
      )}

      <div style={{ 
        width: '640px', 
        height: '480px', 
        backgroundColor: '#000',
        position: 'relative'
      }}>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          style={{ 
            width: '100%', 
            height: '100%',
            display: stream ? 'block' : 'none'
          }}
        />
        {!stream && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: 'white',
            textAlign: 'center'
          }}>
            Camera not active
          </div>
        )}
      </div>

      <div style={{ marginTop: '20px' }}>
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
