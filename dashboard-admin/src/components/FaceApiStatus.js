import React, { useState, useEffect } from 'react';
import { Alert, Button, Card, Spinner } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faExclamationTriangle, faCheckCircle, faDownload, faRefresh } from '@fortawesome/free-solid-svg-icons';
import faceApiService from '../services/FaceApiService';

const FaceApiStatus = ({ onStatusChange }) => {
  const [status, setStatus] = useState('checking'); // checking, loading, ready, error
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    checkFaceApiStatus();
  }, []);

  const checkFaceApiStatus = async () => {
    setStatus('checking');
    setError(null);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      await faceApiService.initialize();
      
      clearInterval(progressInterval);
      setProgress(100);
      setStatus('ready');
      onStatusChange && onStatusChange('ready');
      
    } catch (err) {
      setStatus('error');
      setError(err.message);
      onStatusChange && onStatusChange('error');
    }
  };

  const retryInitialization = () => {
    checkFaceApiStatus();
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'checking':
      case 'loading':
        return <Spinner animation="border" size="sm" />;
      case 'ready':
        return <FontAwesomeIcon icon={faCheckCircle} className="text-success" />;
      case 'error':
        return <FontAwesomeIcon icon={faExclamationTriangle} className="text-danger" />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'checking':
        return 'Checking Face API availability...';
      case 'loading':
        return 'Loading Face API models...';
      case 'ready':
        return 'Face API is ready!';
      case 'error':
        return 'Face API initialization failed';
      default:
        return 'Unknown status';
    }
  };

  const getStatusVariant = () => {
    switch (status) {
      case 'ready':
        return 'success';
      case 'error':
        return 'danger';
      default:
        return 'info';
    }
  };

  return (
    <Card className="mb-3">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center">
            {getStatusIcon()}
            <div className="ms-2">
              <strong>Face API Status:</strong> {getStatusText()}
              {status === 'loading' && (
                <div className="mt-1">
                  <div className="progress" style={{ width: '200px', height: '4px' }}>
                    <div 
                      className="progress-bar" 
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          
          {status === 'error' && (
            <Button 
              variant="outline-primary" 
              size="sm"
              onClick={retryInitialization}
            >
              <FontAwesomeIcon icon={faRefresh} className="me-1" />
              Retry
            </Button>
          )}
        </div>

        {error && (
          <Alert variant="warning" className="mt-3">
            <strong>Error Details:</strong> {error}
            <hr />
            <div className="small">
              <strong>Possible Solutions:</strong>
              <ul className="mb-0 mt-2">
                <li>Check your internet connection</li>
                <li>Try refreshing the page</li>
                <li>Run <code>npm run download-models</code> to download models locally</li>
                <li>Check browser console for more details</li>
              </ul>
            </div>
          </Alert>
        )}

        {status === 'ready' && (
          <Alert variant="success" className="mt-3">
            <FontAwesomeIcon icon={faCheckCircle} className="me-2" />
            Face API is successfully initialized and ready to use!
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default FaceApiStatus;
