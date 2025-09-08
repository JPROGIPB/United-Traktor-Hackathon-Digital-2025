import React, { useState, useRef } from 'react';

const SimpleStream = () => {
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState(null);
    const imgRef = useRef(null);

    const startStream = async () => {
        setError(null);
        
        try {
            // Start stream via API
            const response = await fetch('http://127.0.0.1:8000/api/stream/start');
            const result = await response.json();
            
            if (!response.ok) {
                throw new Error(result.detail || 'Failed to start stream');
            }
            
            // Set image src ke stream endpoint
            if (imgRef.current) {
                const streamUrl = `http://127.0.0.1:8000/api/stream/video?t=${Date.now()}`;
                imgRef.current.src = streamUrl;
                setIsStreaming(true);
            }
        } catch (err) {
            setError(err.message);
        }
    };

    const stopStream = async () => {
        try {
            await fetch('http://127.0.0.1:8000/api/stream/stop');
            
            if (imgRef.current) {
                imgRef.current.src = '';
            }
            setIsStreaming(false);
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div style={{ padding: '20px', textAlign: 'center' }}>
            <h2>Simple Face Recognition Stream</h2>
            
            {error && (
                <div style={{ 
                    color: 'red', 
                    background: '#ffebee', 
                    padding: '10px', 
                    margin: '10px 0', 
                    borderRadius: '4px' 
                }}>
                    Error: {error}
                </div>
            )}
            
            <div style={{ margin: '20px 0' }}>
                <img
                    ref={imgRef}
                    alt="Face Recognition Stream"
                    style={{
                        width: '640px',
                        height: '480px',
                        border: '2px solid #ccc',
                        borderRadius: '8px',
                        background: '#000'
                    }}
                    onLoad={() => console.log('Stream loaded!')}
                    onError={(e) => {
                        console.error('Stream error:', e);
                        setError('Failed to load stream');
                    }}
                />
            </div>
            
            <div>
                {!isStreaming ? (
                    <button onClick={startStream} style={{
                        padding: '10px 20px',
                        background: '#4CAF50',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '16px'
                    }}>
                        Start Stream
                    </button>
                ) : (
                    <button onClick={stopStream} style={{
                        padding: '10px 20px',
                        background: '#f44336',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '16px'
                    }}>
                        Stop Stream
                    </button>
                )}
            </div>
            
            <div style={{ marginTop: '20px' }}>
                <p><strong>Direct Stream URL:</strong></p>
                <a 
                    href="http://127.0.0.1:8000/api/stream/video" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ color: '#1976d2' }}
                >
                    http://127.0.0.1:8000/api/stream/video
                </a>
            </div>
            
            <div style={{ marginTop: '20px', textAlign: 'left', maxWidth: '600px', margin: '20px auto' }}>
                <h3>Troubleshooting:</h3>
                <ul>
                    <li>Make sure FastAPI server is running on port 8000</li>
                    <li>Check that camera is not being used by another application</li>
                    <li>Verify model is trained and loaded</li>
                    <li>Try opening the direct stream URL in browser</li>
                </ul>
            </div>
        </div>
    );
};

export default SimpleStream;