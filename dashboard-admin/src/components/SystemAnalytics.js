import React, { useEffect, useState, useRef } from 'react';
import './SystemAnalytics.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { Badge } from 'react-bootstrap';
import { faBatteryFull, faBatteryThreeQuarters, faBatteryHalf, faBatteryQuarter, faWifi, faExclamationTriangle, faCircle } from '@fortawesome/free-solid-svg-icons';
import { getDatabase, ref, onValue, off } from 'firebase/database';
import { db as defaultDb } from '../config/firebase';
import Chart from 'chart.js/auto';
import { Doughnut } from 'react-chartjs-2';

// Small helper formatters
const fmtUptime = (s) => {
  if (!s && s !== 0) return '-';
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  return `${days}d ${hours}h ${mins}m`;
};

const healthColor = (val) => {
  if (val === 'good' || val === 'OK' || val === 'ok') return 'green';
  if (val === 'fair') return 'orange';
  if (val === 'poor' || val === 'critical') return 'red';
  return '#6c757d';
};

const BatteryIcon = ({ pct }) => {
  if (pct > 80) return <FontAwesomeIcon icon={faBatteryFull} />;
  if (pct > 50) return <FontAwesomeIcon icon={faBatteryThreeQuarters} />;
  if (pct > 20) return <FontAwesomeIcon icon={faBatteryHalf} />;
  return <FontAwesomeIcon icon={faBatteryQuarter} />;
};

const SystemAnalytics = ({ firebaseApp }) => {
  const [devices, setDevices] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [faceResult, setFaceResult] = useState(null);
  const [detections, setDetections] = useState({});
  const dbRef = useRef(null);
  const charts = useRef({});
  const specialDeviceId = 'D076C955B594';
  const specialCanvasRef = useRef(null);
  const memoryCanvasRef = useRef(null);
  const heapCanvasRef = useRef(null);
  const wifiCanvasRef = useRef(null);
  const relayCanvasRef = useRef(null);

  // Simple Gauge component using Doughnut (same style as MLAnalytics)
  function Gauge({ label, value, color }) {
    const display = Math.round(Math.max(0, Math.min(100, Number(value) || 0)));
    const data = {
      labels: [label, ''],
      datasets: [
        {
          data: [display, 100 - display],
          backgroundColor: [color, '#e9ecef'],
          borderWidth: 0,
        },
      ],
    };
    const options = {
      rotation: -Math.PI,
      circumference: Math.PI,
      cutout: '72%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      maintainAspectRatio: false,
    };
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: 120, height: 72, position: 'relative' }}>
          <Doughnut data={data} options={options} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: '38%', textAlign: 'center', fontWeight: 600 }}>
            <div style={{ fontSize: 16 }}>{display}%</div>
            <div style={{ fontSize: 11, color: '#6c757d' }}>{label}</div>
          </div>
        </div>
      </div>
    );
  }

  // Helper: flatten nested object into dot.notation keys
  const flatten = (obj, prefix = '') => {
    const out = {};
    if (obj === null || obj === undefined) return out;
    Object.keys(obj).forEach((k) => {
      const val = obj[k];
      const key = prefix ? `${prefix}.${k}` : k;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        Object.assign(out, flatten(val, key));
      } else {
        out[key] = val;
      }
    });
    return out;
  };

  // When a device node contains timestamped children, pick the latest child's payload
  const resolveDeviceEntry = (node) => {
    if (!node || typeof node !== 'object') return { data: node, meta: { hasChildren: false } };
    const keys = Object.keys(node);
    // detect numeric/timestamp-like child keys
    const numericKeys = keys.filter(k => /^\d+$/.test(k));
    if (numericKeys.length === 0) {
      // no timestamped children, return node itself
      return { data: node, meta: { hasChildren: false } };
    }
    // pick largest numeric key (latest)
    const latest = numericKeys.map(Number).reduce((a,b) => a>b? a:b, 0).toString();
    const latestData = node[latest];
    return { data: latestData || {}, meta: { hasChildren: true, latestKey: latest, childCount: numericKeys.length, rawNode: node } };
  };

  // extract timeseries from a device node (handles timestamped children)
  const extractTimeSeries = (node, fieldPaths = ['cpu_usage', 'battery_pct']) => {
    if (!node) return { labels: [], series: {} };
    // If node has numeric keys -> assume timestamped children
    const keys = Object.keys(node || {});
    const numericKeys = keys.filter(k => /^\d+$/.test(k));
    const points = [];
    if (numericKeys.length > 0) {
      numericKeys.sort((a,b) => Number(a) - Number(b));
      numericKeys.forEach((k) => {
        const payload = node[k];
        const ts = Number(k) > 1e12 ? Number(k) : (Number(k) * 1000);
        const row = { ts: new Date(ts), payload };
        points.push(row);
      });
    } else {
      // try to interpret node as a single sample
      points.push({ ts: new Date(), payload: node });
    }

    const labels = points.map(p => p.ts.toLocaleTimeString());
    const series = {};
    fieldPaths.forEach(fp => series[fp] = points.map(p => {
      // support nested paths like 'heap.used_pct'
      const parts = fp.split('.');
      let v = p.payload;
      for (const part of parts) {
        if (!v) break;
        v = v[part];
      }
      return v === undefined || v === null ? null : Number(v);
    }));

    return { labels, series };
  };

  // Small component to show full field table per device
  const DeviceDetails = ({ device }) => {
    const [open, setOpen] = React.useState(false);
    const flat = flatten(device || {});
    const keys = Object.keys(flat);
    return (
      <div className="sa-device-details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ fontWeight: 600 }}>All fields ({keys.length})</div>
          <div>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        {open && (
          <div style={{ maxHeight: 260, overflow: 'auto', background: '#fff', border: '1px solid #e9ecef', borderRadius: 6 }}>
            <table className="table table-sm mb-0">
              <thead>
                <tr><th style={{ width: '45%' }}>Field</th><th>Value</th></tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k}>
                    <td style={{ wordBreak: 'break-all' }}><code>{k}</code></td>
                    <td style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>{typeof flat[k] === 'object' ? JSON.stringify(flat[k]) : String(flat[k])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
  // allow using the shared default DB if firebaseApp prop is not provided
  const database = firebaseApp ? getDatabase(firebaseApp) : defaultDb;
  const ref1 = ref(database, '/device_monitoring/');
  const ref2 = ref(database, '/device-monitoring/');

    const unsub1 = onValue(ref1, (snapshot) => {
      const val = snapshot.val() || {};
      setDevices(prev => ({ ...(prev || {}), ...(val || {}) }));
    });

    const unsub2 = onValue(ref2, (snapshot) => {
      const val = snapshot.val() || {};
      setDevices(prev => ({ ...(prev || {}), ...(val || {}) }));
    });

    dbRef.current = { ref1, ref2 };

    return () => {
      try { off(ref1); } catch (e) {}
      try { off(ref2); } catch (e) {}
      if (unsub1) unsub1();
      if (unsub2) unsub2();
    };
  }, [firebaseApp]);

  // Chart for special device
  useEffect(() => {
    // look for the special device under devices map
    const deviceNode = devices[specialDeviceId] || devices[`device-monitoring/${specialDeviceId}`] || devices[`D076C955B594`] || null;
    // devices are stored under /device_monitoring/; sometimes name variations exist
    // If not found, we can attempt to find an object with matching id field
    let found = deviceNode;
    if (!found) {
      // try search in devices map values
      Object.entries(devices).some(([k,v]) => {
        if (k === specialDeviceId || k.endsWith(specialDeviceId) || v?.id === specialDeviceId || v?.device_id === specialDeviceId) {
          found = v; return true;
        }
        return false;
      });
    }

    const canvas = specialCanvasRef.current;
    if (!canvas) return;

    // build timeseries
    // build timeseries for multiple metric groups
    const tsCPU = extractTimeSeries(found, ['cpu_usage']);
    const tsBattery = extractTimeSeries(found, ['battery_pct']);
    const tsMemory = extractTimeSeries(found, ['memory_used_heap', 'memory_free_heap', 'memory_total_heap', 'memory_heap_usage_percent', 'memory_max_alloc_heap']);
    const tsHeap = extractTimeSeries(found, ['memory_heap_fragmentation']);
    const tsWifi = extractTimeSeries(found, ['wifi_rssi', 'wifi_reconnect_count']);
    const tsRelay = extractTimeSeries(found, ['relay_active']);

    // destroy previous charts
    ['special', 'memory', 'heap', 'wifi', 'relay'].forEach((k) => {
      if (charts.current[k]) {
        try { charts.current[k].destroy(); } catch (e) {}
        charts.current[k] = null;
      }
    });

    // Primary CPU/Battery chart (reuse previous canvas)
    const cpuDataset = (tsCPU.series['cpu_usage'] || []).some(v => v !== null) ? [{ label: 'CPU %', data: tsCPU.series['cpu_usage'], borderColor: 'rgba(54,162,235,1)', backgroundColor: 'rgba(54,162,235,0.12)', yAxisID: 'y' }] : [];
    const battDataset = (tsBattery.series['battery_pct'] || []).some(v => v !== null) ? [{ label: 'Battery %', data: tsBattery.series['battery_pct'], borderColor: 'rgba(255,159,64,1)', backgroundColor: 'rgba(255,159,64,0.12)', yAxisID: 'y1' }] : [];
    const primaryDatasets = [...cpuDataset, ...battDataset];
    if (primaryDatasets.length > 0 && canvas) {
      charts.current.special = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: { labels: tsCPU.labels.length ? tsCPU.labels : tsBattery.labels, datasets: primaryDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            y: { type: 'linear', position: 'left', beginAtZero: true, title: { display: true, text: 'CPU %' } },
            y1: { type: 'linear', position: 'right', beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: 'Battery %' } }
          }
        }
      });
    }

    // Memory chart (used / free / total / usage%)
    const memCanvas = memoryCanvasRef.current;
    if (memCanvas && ( (tsMemory.series['memory_used_heap'] || []).some(v => v !== null) || (tsMemory.series['memory_free_heap'] || []).some(v=>v!==null) || (tsMemory.series['memory_heap_usage_percent']||[]).some(v=>v!==null) )) {
      const memDatasets = [];
      if (tsMemory.series['memory_used_heap']) memDatasets.push({ label: 'Used (bytes)', data: tsMemory.series['memory_used_heap'], borderColor: 'rgba(75,192,192,1)', backgroundColor: 'rgba(75,192,192,0.12)', yAxisID: 'y' });
      if (tsMemory.series['memory_free_heap']) memDatasets.push({ label: 'Free (bytes)', data: tsMemory.series['memory_free_heap'], borderColor: 'rgba(153,102,255,1)', backgroundColor: 'rgba(153,102,255,0.12)', yAxisID: 'y' });
      if (tsMemory.series['memory_heap_usage_percent']) memDatasets.push({ label: 'Used %', data: tsMemory.series['memory_heap_usage_percent'], borderColor: 'rgba(255,99,132,1)', backgroundColor: 'rgba(255,99,132,0.08)', yAxisID: 'y1' });

      charts.current.memory = new Chart(memCanvas.getContext('2d'), {
        type: 'line',
        data: { labels: tsMemory.labels, datasets: memDatasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            y: { type: 'linear', position: 'left', beginAtZero: true, title: { display: true, text: 'Bytes' } },
            y1: { type: 'linear', position: 'right', beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: '%' } }
          }
        }
      });
    }

    // Heap fragmentation chart
    const heapCanvas = heapCanvasRef.current;
    if (heapCanvas && (tsHeap.series['memory_heap_fragmentation'] || []).some(v => v !== null)) {
      charts.current.heap = new Chart(heapCanvas.getContext('2d'), {
        type: 'line',
        data: { labels: tsHeap.labels, datasets: [{ label: 'Heap Fragmentation %', data: tsHeap.series['memory_heap_fragmentation'], borderColor: 'rgba(255,206,86,1)', backgroundColor: 'rgba(255,206,86,0.12)'}] },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
      });
    }

    // WiFi RSSI and reconnects
    const wifiCanvas = wifiCanvasRef.current;
    if (wifiCanvas && ( (tsWifi.series['wifi_rssi'] || []).some(v=>v!==null) || (tsWifi.series['wifi_reconnect_count']||[]).some(v=>v!==null) )) {
      const wifiDatasets = [];
      if (tsWifi.series['wifi_rssi']) wifiDatasets.push({ label: 'WiFi RSSI (dBm)', data: tsWifi.series['wifi_rssi'], borderColor: 'rgba(99,132,255,1)', backgroundColor: 'rgba(99,132,255,0.12)' });
      if (tsWifi.series['wifi_reconnect_count']) wifiDatasets.push({ label: 'Reconnects', data: tsWifi.series['wifi_reconnect_count'], borderColor: 'rgba(54,162,235,1)', backgroundColor: 'rgba(54,162,235,0.08)', yAxisID: 'y1' });
      charts.current.wifi = new Chart(wifiCanvas.getContext('2d'), {
        type: 'line', data: { labels: tsWifi.labels, datasets: wifiDatasets }, options: { responsive: true, maintainAspectRatio: false, interaction: {mode:'index'}, scales: { y1: { position: 'right', grid: { drawOnChartArea: false } } } }
      });
    }

    // Relay active (boolean) as step/area chart
    const relayCanvas = relayCanvasRef.current;
    if (relayCanvas && (tsRelay.series['relay_active'] || []).some(v=>v!==null)) {
      // convert truthy to 1/0
      const relayData = tsRelay.series['relay_active'].map(v => v ? 1 : 0);
      charts.current.relay = new Chart(relayCanvas.getContext('2d'), {
        type: 'bar', data: { labels: tsRelay.labels, datasets: [{ label: 'Relay Active (1=yes)', data: relayData, backgroundColor: 'rgba(75,192,192,0.5)'}] }, options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 1, ticks: { stepSize: 1 } } } }
      });
    }

  }, [devices]);

  // Listen for model / recognition results and detections
  useEffect(() => {
  const database = firebaseApp ? getDatabase(firebaseApp) : defaultDb;
  const faceRef = ref(database, '/logic_tables/face_recognition');
  const detRef = ref(database, '/detections');

    const faceListener = onValue(faceRef, (snap) => {
      const val = snap.val();
      setFaceResult(val || null);
    });

    const detListener = onValue(detRef, (snap) => {
      const val = snap.val() || {};
      setDetections(val);
    });

    return () => {
      off(faceRef);
      off(detRef);
      if (faceListener) faceListener();
      if (detListener) detListener();
    };
  }, [firebaseApp]);

  // auto-refresh: onValue will update live; keep an interval to re-run checks/alerts
  useEffect(() => {
    const id = setInterval(() => {
      // re-evaluate alerts based on devices state
      const nextAlerts = [];
      Object.keys(devices).forEach((k) => {
        const d = devices[k];
        try {
          const batt = Number(d.battery_pct ?? d.battery?.percent ?? -1);
          const heapUse = Number(d.heap_used_pct ?? d.heap?.used_pct ?? 0);
          const frag = Number(d.heap_fragmentation ?? d.heap?.fragmentation ?? 0);
          const wifi = d.wifi_connected === false || d.wifi_connected === 'false' || d.wifi_connected === 0;
          const emergency = !!d.emergency_mode;
          if (batt >= 0 && batt < 20) nextAlerts.push({ device: k, type: 'battery', text: `Battery low (${batt}%)` });
          if (heapUse > 85) nextAlerts.push({ device: k, type: 'heap', text: `Heap usage high (${heapUse}%)` });
          if (frag > 70) nextAlerts.push({ device: k, type: 'frag', text: `Heap fragmentation high (${frag}%)` });
          if (wifi) nextAlerts.push({ device: k, type: 'wifi', text: `WiFi disconnected` });
          if (emergency) nextAlerts.push({ device: k, type: 'emergency', text: `Emergency mode active` });
        } catch (e) {}
      });
      setAlerts(nextAlerts);
    }, 5000);
    return () => clearInterval(id);
  }, [devices]);

  // small helper to render progress bars
  const Progress = ({ value }) => (
    <div className="sa-progress">
      <div className="sa-progress-bar" style={{ width: `${Math.max(0, Math.min(100, value || 0))}%` }} />
      <div className="sa-progress-label">{value ?? '-'}%</div>
    </div>
  );

  // Prepare special device latest sample for rendering (avoid IIFE in JSX)
  let specialNode = devices[specialDeviceId] || devices[`device-monitoring/${specialDeviceId}`] || devices[`D076C955B594`] || null;
  if (!specialNode) {
    Object.entries(devices).some(([k, v]) => {
      if (k === specialDeviceId || k.endsWith(specialDeviceId) || v?.id === specialDeviceId || v?.device_id === specialDeviceId) { specialNode = v; return true; }
      return false;
    });
  }
  const specialResolved = resolveDeviceEntry(specialNode || {});
  const specialData = specialResolved.data || {};
  const special_cpuVal = Number(specialData.cpu_usage ?? specialData.cpu_usage_percent ?? specialData.cpu ?? 0);
  // memory: prefer explicit percent, otherwise compute from used/total if available
  const special_memPct = Number(specialData.memory_heap_usage_percent ?? specialData.heap_used_pct ?? specialData.heap_used_percent ?? (specialData.memory_total_heap && specialData.memory_used_heap ? Math.round((Number(specialData.memory_used_heap)/Number(specialData.memory_total_heap))*100) : 0));
  const special_battPct = Number(specialData.battery_pct ?? specialData.battery?.percent ?? -1);
  const special_wifiConnected = specialData.wifi_connected ?? specialData.wifi?.connected ?? false;
  const special_wifiQuality = specialData.wifi_quality ?? specialData.wifi?.quality ?? '-';
  const special_wifiRssi = Number(specialData.wifi_rssi ?? specialData.wifi?.rssi ?? specialData.rssi ?? specialData.wifi_rssi ?? 0);
  const special_relayActive = specialData.relay_active ?? specialData.relay_status ?? false;
  const special_validation = specialData.validation_state ?? specialData.validation ?? '-';
  // uptime may be provided as components or total seconds
  const special_uptimeSeconds = Number(specialData.uptime_seconds ?? specialData.uptime ?? (specialData.uptime_days || specialData.uptime_hours || specialData.uptime_minutes || specialData.uptime_seconds ? ((Number(specialData.uptime_days||0)*86400)+(Number(specialData.uptime_hours||0)*3600)+(Number(specialData.uptime_minutes||0)*60)+Number(specialData.uptime_seconds||0)) : 0));

  return (
    <div className="system-analytics">
      <div className="sa-header">
        <h3>System Analytics</h3>
        <div className="sa-sub">Real-time device monitoring</div>
      </div>

      {/* Model / Recognition summary */}
      <div className="sa-model-summary">
        <h4>Model Recognition</h4>
        {faceResult ? (
          <div className="sa-model-row">
            <div>Validated: <strong>{faceResult.validated ? 'Yes' : 'No'}</strong></div>
            <div>Face: <strong>{faceResult.face_name || '-'}</strong></div>
            <div>Confidence: <strong>{(faceResult.confidence || 0).toFixed(2)}</strong></div>
            <div>Spoof: <strong>{faceResult.spoof ? 'Yes' : 'No'}</strong></div>
          </div>
        ) : (
          <div>No model result available</div>
        )}

        <h5>Detections</h5>
        <div className="sa-detections-list">
          {Object.keys(detections).length === 0 && <div>— No detections recorded</div>}
          {Object.entries(detections).map(([k, v]) => (
            <div key={k} className="sa-detection-item">
              <strong>{k}</strong>: {v.name || v.timestamp || '-'} {v.spoof ? '(spoof)' : ''}
            </div>
          ))}
        </div>
        {/* Special device summary: gauges + status table */}
        <div className="sa-special-device mt-3">
          <h5>Device D076C955B594 — recent metrics</h5>

          {specialNode ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 12 }}>
              <div style={{ background: '#fff', border: '1px solid #e9ecef', padding: 12, borderRadius: 6 }}>
                <div style={{ display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'space-between' }}>
                  <Gauge label="CPU" value={special_cpuVal} color="#007bff" />
                  <Gauge label="Memory" value={special_memPct} color="#28a745" />
                  <Gauge label="Battery" value={special_battPct >= 0 ? special_battPct : 0} color="#ff9900" />
                </div>
                <div className="sa-special-charts" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                  <div style={{ height: 140, background: '#fff', border: '1px solid #e9ecef', padding: 8, borderRadius: 6 }}>
                    <div style={{ fontSize: 12, marginBottom: 6 }}>Memory (used / free / %)</div>
                    <canvas ref={memoryCanvasRef} />
                  </div>
                  <div style={{ height: 140, background: '#fff', border: '1px solid #e9ecef', padding: 8, borderRadius: 6 }}>
                    <div style={{ fontSize: 12, marginBottom: 6 }}>Heap fragmentation</div>
                    <canvas ref={heapCanvasRef} />
                  </div>
                  <div style={{ height: 120, background: '#fff', border: '1px solid #e9ecef', padding: 8, borderRadius: 6 }}>
                    <div style={{ fontSize: 12, marginBottom: 6 }}>WiFi (RSSI & reconnects)</div>
                    <canvas ref={wifiCanvasRef} />
                  </div>
                  <div style={{ height: 120, background: '#fff', border: '1px solid #e9ecef', padding: 8, borderRadius: 6 }}>
                    <div style={{ fontSize: 12, marginBottom: 6 }}>Relay active</div>
                    <canvas ref={relayCanvasRef} />
                  </div>
                </div>
              </div>

              <div style={{ background: '#fff', border: '1px solid #e9ecef', padding: 12, borderRadius: 6 }}>
                <h6 style={{ marginTop: 0 }}>Status</h6>
                <table className="table table-sm mb-0">
                  <tbody>
                    <tr><th style={{ width: 140 }}>Connected</th><td>{special_wifiConnected ? <span className="text-success">Yes</span> : <span className="text-danger">No</span>}</td></tr>
                    <tr><th>WiFi</th><td>{specialData.wifi_ssid ?? specialData.ssid ?? '-'}</td></tr>
                    <tr><th>WiFi quality</th><td>{special_wifiQuality} ({special_wifiRssi} dBm)</td></tr>
                    <tr><th>Relay</th><td>{special_relayActive ? 'Active' : 'Inactive'}</td></tr>
                    <tr><th>Validation</th><td>{special_validation}</td></tr>
                    <tr><th>Uptime</th><td>{fmtUptime(special_uptimeSeconds)}</td></tr>
                    <tr><th>Last sample</th><td>{specialResolved.meta && specialResolved.meta.hasChildren ? new Date(Number(specialResolved.meta.latestKey) > 1e12 ? Number(specialResolved.meta.latestKey) : Number(specialResolved.meta.latestKey) * 1000).toLocaleString() : '-'}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div style={{ background: '#fff', border: '1px solid #e9ecef', padding: 12, borderRadius: 6 }}>No data for device {specialDeviceId}</div>
          )}

        </div>

      </div>

      <div className="sa-grid">
        {Object.keys(devices).length === 0 && <div className="sa-empty">No devices found under <code>/device_monitoring/</code></div>}
        {Object.entries(devices).map(([id, d]) => {
          const batteryPct = Number(d.battery_pct ?? d.battery?.percentage ?? d.battery?.percent ?? d.battery_percentage ?? -1);
          const cpu = Number(d.cpu_usage ?? d.cpu?.usage ?? 0);
          const loopHz = Number(d.loop_hz ?? d.loop?.hz ?? 0);
          // prefer ESP naming variants
          const memTotal = Number(d.memory_total_heap ?? d.heap_total ?? d.heap?.total ?? 0);
          const memFree = Number(d.memory_free_heap ?? d.heap_free ?? d.heap?.free ?? 0);
          const memUsedPct = Number(d.memory_heap_usage_percent ?? d.heap_used_pct ?? d.heap?.used_pct ?? (memTotal ? Math.round((Number(d.memory_used_heap??d.heap_used??0)/memTotal)*100) : 0));
          const frag = Number(d.memory_heap_fragmentation ?? d.heap_fragmentation ?? d.heap?.fragmentation ?? 0);
          const flashTotal = d.flash_total ?? d.flash?.total ?? '-';
          const flashUsed = d.flash_used ?? d.flash?.used ?? '-';
          const wifiRssi = Number(d.wifi_rssi ?? d.rssi ?? d.wifi?.rssi ?? 0);
          const wifiQuality = (rssi) => {
            if (rssi >= -50) return { text: 'Excellent', color: 'green' };
            if (rssi >= -67) return { text: 'Good', color: 'limegreen' };
            if (rssi >= -80) return { text: 'Fair', color: 'orange' };
            return { text: 'Poor', color: 'red' };
          };

          // Normalize commonly used alternate field names so UI shows values even when device uses different keys
          const displayIp = d.ip || d.ip_address || d.ipAddress || d.network_ip || d.ip_address_string || '-';
          const displayDns = d.dns || d.dns_name || d.dnsName || d.dns_name_string || '-';
          const displayFw = d.firmware || d.fw || d.firmware_version || d.firmwareVersion || d.version || '-';
          const displayMac = d.mac || d.mac_address || d.macAddress || d.mac_addr || id;
          const displayBatteryVolt = d.battery_voltage ?? d.vbat ?? d.battery?.voltage ?? d.battery_voltage_v ?? '-';

          return (
            <div className="sa-card" key={id}>
              <div className="sa-card-header">
                <div>
                  <div className="sa-device-name">{d.name || d.device_name || id}</div>
                  <div className="sa-device-meta">{displayMac} • {displayIp} • fw {displayFw}</div>
                </div>
                <div className="sa-alerts-count">{alerts.filter(a => a.device === id).length > 0 && <Badge bg="danger">{alerts.filter(a => a.device === id).length}</Badge>}</div>
              </div>

              <div className="sa-sections">
                <div className="sa-section">
                  <h6>Device Info</h6>
                  <dl>
                    <dt>MAC</dt><dd>{displayMac}</dd>
                    <dt>IP</dt><dd>{displayIp}</dd>
                    <dt>Firmware</dt><dd>{displayFw}</dd>
                    <dt>DNS</dt><dd>{displayDns}</dd>
                    <dt>Chip</dt><dd>{d.chip || (d.chip_model ? `${d.chip_model} r${d.chip_revision}` : '-')}</dd>
                    <dt>CPU Freq</dt><dd>{d.cpu_freq ? `${d.cpu_freq} MHz` : (d.cpu_frequency ? `${d.cpu_frequency} MHz` : '-')}</dd>
                  </dl>
                </div>

                <div className="sa-section">
                  <h6>System Status</h6>
                  <dl>
                    <dt>Uptime</dt><dd>{fmtUptime(Number(d.uptime_seconds ?? d.uptime ?? ((d.uptime_days||0)*86400 + (d.uptime_hours||0)*3600 + (d.uptime_minutes||0)*60 + (d.uptime_seconds||0))))}</dd>
                    <dt>Health</dt><dd><span className="sa-health" style={{ background: healthColor(d.health || d.device_health) }} /> {d.health || d.device_health || '-'}</dd>
                    <dt>Emergency</dt><dd>{d.emergency_mode ? 'Active' : 'Off'}</dd>
                    <dt>Relay</dt><dd>{(d.relay_active ?? d.relay_status) != null ? String(d.relay_active ?? d.relay_status) : '-'}</dd>
                    <dt>Validation</dt><dd>{d.validation_state ?? d.validation ?? '-'}</dd>
                  </dl>
                </div>

                <div className="sa-section">
                  <h6>Performance</h6>
                  <div className="sa-metric">
                    <label>CPU Usage</label>
                    <Progress value={cpu} />
                  </div>
                  <div className="sa-metric">
                    <label>Loop Freq</label>
                    <div className="sa-value">{loopHz} Hz</div>
                  </div>
                  <div className="sa-metric">
                    <label>Memory Used</label>
                    <Progress value={memUsedPct} />
                    <small>Total: {memTotal} Free: {memFree} Frag: {frag}%</small>
                  </div>
                  <div className="sa-metric">
                    <label>Flash</label>
                    <div className="sa-value">Total: {flashTotal} • Used: {flashUsed}</div>
                  </div>
                </div>

                <div className="sa-section">
                  <h6>Network</h6>
                  <dl>
                    <dt>SSID</dt><dd>{d.ssid || d.wifi_ssid || '-'}</dd>
                    <dt>RSSI</dt><dd>{wifiRssi} dBm <span style={{marginLeft:8}}><FontAwesomeIcon icon={faWifi} /></span></dd>
                    <dt>Quality</dt><dd style={{color: wifiQuality(wifiRssi).color}}>{wifiQuality(wifiRssi).text}</dd>
                    <dt>Connected</dt><dd>{d.wifi_connected ? 'Yes' : 'No'}</dd>
                    <dt>Reconnects</dt><dd>{d.wifi_reconnect_count ?? d.reconnect_count ?? d.reconnects ?? 0}</dd>
                  </dl>
                </div>

                <div className="sa-section">
                  <h6>Battery</h6>
                  <div className="sa-battery">
                    <div className="sa-batt-left"><BatteryIcon pct={batteryPct} /></div>
                    <div className="sa-batt-right">
                      <div className="sa-batt-pct" style={{color: batteryPct >= 80 ? 'green' : batteryPct >=50 ? 'goldenrod' : batteryPct >=20 ? 'orange' : 'red'}}>{batteryPct >= 0 ? `${batteryPct}%` : '-'}</div>
                      <div className="sa-batt-volt">{displayBatteryVolt} V</div>
                    </div>
                  </div>
                </div>
                
                <div className="sa-section">
                  <DeviceDetails device={d} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alert strip */}
      <div className="sa-alerts">
        {alerts.length === 0 ? <div className="sa-alert-none">No critical alerts</div> : alerts.map((a, idx) => (
          <div key={idx} className="sa-alert-row">
            <FontAwesomeIcon icon={faExclamationTriangle} /> <strong>{a.device}</strong>: {a.text}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SystemAnalytics;
