import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './CameraFeed.css';
import MLService from '../services/MLService';

const CameraFeed = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [streamUrl, setStreamUrl] = useState(() => `${MLService.getStreamUrl(0)}&t=${Date.now()}`);
  const [faceCount, setFaceCount] = useState(0);
  const [facePollingError, setFacePollingError] = useState(false);
  const [registerName, setRegisterName] = useState('');
  const [registerFile, setRegisterFile] = useState(null);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerMsg, setRegisterMsg] = useState('');
  const [deviceIndex, setDeviceIndex] = useState(0);

  const cameras = useMemo(() => ([
    {
      id: 1,
      name: 'Kamera Utama',
      status: hasError ? 'Error' : (isLoading ? 'Loading' : 'Live'),
      streamUrl
    }
  ]), [hasError, isLoading, streamUrl]);

  const handleRetry = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    setStreamUrl(`${MLService.getStreamUrl(deviceIndex)}&t=${Date.now()}`);
  }, [deviceIndex]);

  useEffect(() => {
    // If the image doesn't load within a reasonable time, surface a soft error
    const timeout = setTimeout(() => {
      if (isLoading) {
        setHasError(true);
        setIsLoading(false);
      }
    }, 10000);
    return () => clearTimeout(timeout);
  }, [isLoading]);

  useEffect(() => {
    // Update stream when device changes
    setHasError(false);
    setIsLoading(true);
    setStreamUrl(`${MLService.getStreamUrl(deviceIndex)}&t=${Date.now()}`);
  }, [deviceIndex]);

  useEffect(() => {
    let cancelled = false;
    let intervalId;

    async function poll() {
      try {
        const res = await fetch(`${MLService.baseUrl}/stream/status`);
        if (!res.ok) throw new Error('status not ok');
        const data = await res.json();
        if (!cancelled) {
          setFaceCount(data.count ?? 0);
          setFacePollingError(false);
        }
      } catch (e) {
        if (!cancelled) setFacePollingError(true);
      }
    }

    // Start polling when not loading
    if (!isLoading && !hasError) {
      poll();
      intervalId = setInterval(poll, 1000);
    }
    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [isLoading, hasError]);

  const handleSubmitRegister = useCallback(async (e) => {
    e.preventDefault();
    if (!registerName || !registerFile) {
      setRegisterMsg('Nama dan foto wajib diisi.');
      return;
    }
    try {
      setRegisterBusy(true);
      setRegisterMsg('Mengunggah...');
      await MLService.registerFace(registerName, registerFile);
      setRegisterMsg('Berhasil didaftarkan.');
      // Refresh stream to reflect new labels quickly
      setStreamUrl(`${MLService.getStreamUrl(deviceIndex)}&t=${Date.now()}`);
      setRegisterName('');
      setRegisterFile(null);
      // small delay to show success
      setTimeout(() => setRegisterMsg(''), 2000);
    } catch (err) {
      setRegisterMsg('Gagal mendaftarkan wajah.');
    } finally {
      setRegisterBusy(false);
    }
  }, [registerName, registerFile]);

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
              <span className="camera-metric" style={{ marginLeft: 'auto' }}>
                Wajah: {faceCount}{facePollingError ? ' (!)' : ''}
              </span>
            </div>
            <div className="camera-view">
              {hasError ? (
                <div className="camera-error">
                  <p>Tidak dapat memuat stream kamera.</p>
                  <button onClick={handleRetry}>Coba lagi</button>
                </div>
              ) : (
                <img
                  src={camera.streamUrl}
                  alt={camera.name}
                  onLoad={() => { setIsLoading(false); setHasError(false); }}
                  onError={() => { setHasError(true); setIsLoading(false); }}
                />
              )}
              {isLoading && !hasError && (
                <div className="camera-loading">
                  <span>Memuat stream...</span>
                </div>
              )}
            </div>
            <div className="camera-actions" style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                <label htmlFor="device-select">Kamera (device index):</label>
                <select id="device-select" value={deviceIndex} onChange={(e) => setDeviceIndex(parseInt(e.target.value, 10))}>
                  <option value={0}>0 (Default)</option>
                  <option value={1}>1 (USB/External)</option>
                  <option value={2}>2</option>
                  <option value={3}>3</option>
                </select>
              </div>
              <form onSubmit={handleSubmitRegister}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    placeholder="Nama"
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    disabled={registerBusy}
                    required
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setRegisterFile(e.target.files && e.target.files[0])}
                    disabled={registerBusy}
                    required
                  />
                  <button type="submit" disabled={registerBusy}>Daftarkan Wajah</button>
                  {registerMsg && <span style={{ marginLeft: 8 }}>{registerMsg}</span>}
                </div>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CameraFeed;