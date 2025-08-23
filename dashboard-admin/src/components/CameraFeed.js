import React from 'react';
import './CameraFeed.css';

const CameraFeed = () => {
  const cameras = [
    {
      id: 1,
      name: 'Kamera Utama',
      status: 'Live',
      streamUrl: 'https://bsw.kotabogor.go.id/cctv/2/detail'
    },
    {
      id: 2,
      name: 'Kamera Parkir',
      status: 'Live',
      streamUrl: 'http://example.com/stream2'
    },
    {
      id: 3,
      name: 'Kamera Lobby',
      status: 'Live',
      streamUrl: 'http://example.com/stream3'
    }
  ];

  return (
    <div className="monitoring-container">
      <div className="monitoring-header">
        <h1>Monitoring CCTV</h1>
      </div>
      <div className="camera-grid">
        {cameras.map((camera) => (
          <div key={camera.id} className="camera-card">
            <div className="camera-header">
              <span className="camera-name">{camera.name}</span>
              <span className="camera-status">
                <span className="status-dot"></span>
                {camera.status}
              </span>
            </div>
            <div className="camera-view">
              <img
                src={camera.streamUrl}
                alt={camera.name}
                onError={(e) => {
                  e.target.src = '/placeholder-camera.jpg';
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CameraFeed;