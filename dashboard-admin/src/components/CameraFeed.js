import React, { useState, useEffect } from "react";
import "./CameraFeed.css";
import { API_BASE } from '../config';

function CameraFeed() {
  const [detectedNames, setDetectedNames] = useState([]);
  const [personName, setPersonName] = useState("");
  const [files, setFiles] = useState([]);
  const [trainStatus, setTrainStatus] = useState("");
  const [showUploadForm, setShowUploadForm] = useState(false);

  const streamUrl = `${API_BASE}/face_stream`;

  useEffect(() => {
    let mounted = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/recognition/results`);
        const json = await res.json();
        if (!mounted) return;
        if (json && Array.isArray(json.results)) {
          setDetectedNames(json.results.map((r) => r.name || "-"));
        } else {
          setDetectedNames([]);
        }
      } catch (err) {
        // polling error is non-fatal
      }
    }, 1000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!personName || !files || files.length === 0) {
      setTrainStatus("❌ Name and one or more images required");
      return;
    }

    const formData = new FormData();
    formData.append("name", personName);
    // send files[] so backend can accept multiple images / folder uploads
    files.forEach((f) => formData.append("files", f));

    try {
      const res = await fetch(`${API_BASE}/api/register`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to register");
  setTrainStatus("✅ " + (data.detail || "Registered"));
  setPersonName("");
  setFiles([]);
    } catch (err) {
      setTrainStatus("❌ Error: " + (err.message || err));
    }
  };

  const handleFullRetrain = async () => {
    setTrainStatus("⏳ Full retrain started...");
    try {
      const res = await fetch(`${API_BASE}/api/train/full`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Retrain failed");
      setTrainStatus("✅ Full retraining completed");
    } catch (err) {
      setTrainStatus("❌ Error: " + (err.message || err));
    }
  };

  return (
    <div className="camera-feed-container">
      <div className="camera-header d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2>Live Camera Feed</h2>
          <p className="text-muted">Stream langsung dari model inference. Gunakan fitur register untuk menambah wajah.</p>
        </div>

        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={handleFullRetrain}>⏳ Full Retrain</button>
          <button className="btn btn-primary" onClick={() => setShowUploadForm((s) => !s)}>{showUploadForm ? 'Hide Register' : 'Register New Face'}</button>
        </div>
      </div>

      {/* Top section: camera stream occupies its own full-width section */}
      <section className="camera-area mb-4">
        <div className="card">
          <div className="card-body text-center p-0">
            <div className="camera-box mb-0">
              <img src={streamUrl} alt="Live Stream" className="camera-stream img-fluid rounded" />
            </div>
          </div>
        </div>
      </section>

      {/* Below section: detected faces, actions and register form stacked under the stream */}
      <section className="below-area">
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">
                <h5>Detected Faces</h5>
                {detectedNames.length > 0 ? (
                  <ul className="list-unstyled mb-0">
                    {detectedNames.map((name, i) => (
                      <li key={i} className="py-1 border-bottom">{name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted">No faces detected</p>
                )}
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6">
            <div className="card mb-3">
              <div className="card-body">
                <h5>Actions</h5>
                <div className="d-flex flex-column gap-2">
                  <a href={streamUrl} target="_blank" rel="noreferrer" className="btn btn-outline-primary">Open Raw Stream</a>
                  <button className="btn btn-primary" onClick={() => setShowUploadForm((s) => !s)}>{showUploadForm ? 'Hide Register' : 'Register New Face'}</button>
                </div>
              </div>
            </div>

            {showUploadForm && (
              <div className="card">
                <div className="card-body">
                  <h5>Register New Face</h5>
                  <form onSubmit={handleRegister}>
                    <div className="mb-2">
                      <input className="form-control" type="text" placeholder="Enter name" value={personName} onChange={(e) => setPersonName(e.target.value)} required />
                    </div>
                    <div className="mb-2">
                      {/* Allow multiple files or folder (some browsers support directory selection) */}
                      <input className="form-control" type="file" accept="image/*" multiple webkitdirectory="" directory="" onChange={(e) => setFiles(Array.from(e.target.files))} required />
                      <small className="text-muted">Pilih beberapa gambar atau folder (jika didukung oleh browser).</small>
                    </div>
                    <div className="d-flex gap-2">
                      <button className="btn btn-primary" type="submit">Register Face</button>
                      <button type="button" className="btn btn-outline-secondary" onClick={() => setShowUploadForm(false)}>Cancel</button>
                    </div>
                  </form>
                  {trainStatus && <div className={`mt-3 small ${trainStatus.includes("✅") ? 'text-success' : trainStatus.includes("❌") ? 'text-danger' : 'text-muted'}`}>{trainStatus}</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default CameraFeed;
