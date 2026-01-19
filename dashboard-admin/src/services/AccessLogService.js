import { db } from "../config/firebase";
import { ref, onValue, onChildAdded, onChildChanged, onChildRemoved, update, remove, query, orderByChild, limitToLast } from "firebase/database";

// Structure data yang diharapkan dari Firebase untuk Access Log
const transformAccessLogData = (firebaseData) => {
  if (!firebaseData) return [];
  return Object.entries(firebaseData)
    .map(([id, log]) => {
      // normalize timestamp: support numeric seconds or ms, and numeric strings
      let rawTs = log.timestamp_ms ?? log.timestamp ?? log.ts ?? log.time;
      let tsNum = null;
      if (typeof rawTs === 'number') tsNum = rawTs;
      else if (typeof rawTs === 'string' && /^\d+$/.test(rawTs)) tsNum = Number(rawTs);

      let timestamp = null;
      const now = Date.now();
      const todayStart = new Date();
      todayStart.setHours(0,0,0,0);

      if (tsNum !== null) {
        // If it's milliseconds already (very large)
        if (tsNum > 1e12) {
          timestamp = tsNum;
        } else if (tsNum > 1e9) {
          // Likely seconds since epoch
          timestamp = tsNum * 1000;
        } else if (tsNum > 86400) {
          // Could be seconds since epoch but smaller; treat as seconds
          timestamp = tsNum * 1000;
        } else {
          // Small number: likely seconds since start of day (e.g., 54403)
          timestamp = todayStart.getTime() + tsNum * 1000;
        }
      } else if (typeof rawTs === 'string' && !/^\d+$/.test(rawTs)) {
        const parsed = Date.parse(rawTs);
        if (!isNaN(parsed)) timestamp = parsed;
      }

      if (!timestamp) timestamp = now;

      // Structured fields commonly written by firmware:
      // rfid_uid, rfid_name, face_uid, face_name, is_ambiguous, access_granted, method, device
      const accessGrantedFlag = (log.access_granted === true) || (typeof log.access_granted === 'string' && log.access_granted.toString().toLowerCase() === 'true');
      const rfidName = log.rfid_name || log.rfid || log.rfid_user || null;
      const faceName = log.face_name || log.face || null;
      const rfidUid = log.rfid_uid || log.rfidId || log.rfid_uid || null;
      const faceUid = log.face_uid || log.faceId || null;
      const method = log.method || log.action || log.source || null;
      const deviceField = log.device || log.device_id || log.deviceKey || log.deviceKey || log.device || null;

      // Determine target display: prefer rfidName, then faceName, then user/name props
      let user = rfidName || faceName || log.user || log.username || log.name || extractAccessTarget(log.message) || 'Unknown';
      // If ambiguous and both names exist show combined
      const isAmbiguous = (log.is_ambiguous === true) || (log.is_ambiguous === 'true') || (log.warning && log.warning.toString().toLowerCase().includes('ambig')) || false;
      if (isAmbiguous && rfidName && faceName && rfidName !== faceName) {
        user = `${rfidName} (RFID) / ${faceName} (Face)`;
      }

      const sensor = deviceField || log.sensor_id || log.sensor || extractDeviceInfo(log.message) || 'Unknown Device';

      const message = log.message || log.details || log.note || (accessGrantedFlag ? `Access granted to: ${user} (sensor ${sensor})` : `Access event: ${user} (sensor ${sensor})`);

      const type = isAmbiguous ? 'ambiguous' : (accessGrantedFlag ? 'access_granted' : getLogType(message));
      const status = accessGrantedFlag ? 'success' : getLogStatus(message);
      const title = generateTitleFromMessage(message);

      return {
        id: id,
        title,
        message,
        read: log.read || false,
        timestamp,
        type,
        status,
        target: user,
        device: sensor,
        // expose structured fields for UI detail
        raw: log,
        rfid_uid: rfidUid,
        face_uid: faceUid,
        rfid_name: rfidName,
        face_name: faceName,
        is_ambiguous: isAmbiguous,
        method: method,
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
};

// Generate title dari message
const generateTitleFromMessage = (message) => {
  if (!message) return "Notifikasi Sistem";
  if (message.includes("Access granted to:") || message.includes("Akses diberikan kepada:")) {
    return "Akses Diberikan";
  } else if (message.includes("Access denied")) {
    return "Akses Ditolak";
  } else if (message.includes("Security breach")) {
    return "Pelanggaran Keamanan";
  }
  return "Log Sistem";
};

// Tentukan tipe log
const getLogType = (message) => {
  if (!message) return "system";
  if (message.includes("Access granted") || message.includes("Akses diberikan")) {
    return "access_granted";
  } else if (message.includes("Access denied")) {
    return "access_denied";
  } else if (message.includes("Security breach")) {
    return "security_breach";
  }
  return "system";
};

// Tentukan status log
const getLogStatus = (message) => {
  if (!message) return "info";
  if (message.includes("Access granted") || message.includes("Akses diberikan")) {
    return "success";
  } else if (message.includes("Access denied")) {
    return "failed";
  } else if (message.includes("Security breach")) {
    return "warning";
  }
  return "info";
};

// Extract target akses dari message
const extractAccessTarget = (message) => {
  if (!message) return "Unknown";
  if (message.includes("Access granted to:")) {
    return message.split("Access granted to:")[1]?.trim() || "Unknown";
  } else if (message.includes("Akses diberikan kepada:")) {
    return message.split("Akses diberikan kepada:")[1]?.trim() || "Unknown";
  }
  return "Unknown";
};

// Extract device info dari message
const extractDeviceInfo = (message) => {
  if (!message) return "Unknown Device";
  if (message.includes("Touch Sensor")) {
    return "Touch Sensor";
  } else if (message.includes("RFID")) {
    return "RFID Reader";
  } else if (message.includes("Camera")) {
    return "Camera System";
  }
  return "Unknown Device";
};

// Fetch access logs dari Firebase (real-time)
export const fetchAccessLogs = (callback) => {
  const refA = ref(db, "access_log");
  const refB = ref(db, "access_logs");

  // Maintain a merged map of id -> rawLog from both paths
  const merged = new Map();

  const recomputeAndSend = () => {
    const obj = Object.fromEntries(merged);
    const transformed = transformAccessLogData(obj);
    callback(transformed);
  };

  const addOrUpdate = (snap) => {
    if (!snap || snap.key == null) return;
    merged.set(snap.key, snap.val());
    recomputeAndSend();
  };

  const removeEntry = (snap) => {
    if (!snap || snap.key == null) return;
    merged.delete(snap.key);
    recomputeAndSend();
  };

  // Child listeners for path A
  const unsubA_added = onChildAdded(refA, addOrUpdate);
  const unsubA_changed = onChildChanged(refA, addOrUpdate);
  const unsubA_removed = onChildRemoved(refA, removeEntry);

  // Child listeners for path B
  const unsubB_added = onChildAdded(refB, addOrUpdate);
  const unsubB_changed = onChildChanged(refB, addOrUpdate);
  const unsubB_removed = onChildRemoved(refB, removeEntry);

  // Also fetch initial snapshot once for both paths to seed the map in case onChildAdded
  // fires before we've processed everything in some environments. Use onValue with onlyOnce behavior.
  try {
    const seedA = onValue(refA, (snap) => {
      const data = snap.val() || {};
      Object.entries(data).forEach(([id, v]) => merged.set(id, v));
      recomputeAndSend();
    }, { onlyOnce: true });
    const seedB = onValue(refB, (snap) => {
      const data = snap.val() || {};
      Object.entries(data).forEach(([id, v]) => merged.set(id, v));
      recomputeAndSend();
    }, { onlyOnce: true });
    // immediately remove the one-time listeners if they returned an unsubscribe
    try { if (seedA) seedA(); } catch (e) {}
    try { if (seedB) seedB(); } catch (e) {}
  } catch (e) {
    // ignore seeding errors; listeners above will still add entries
  }

  return () => {
    try { if (unsubA_added) unsubA_added(); } catch (e) {}
    try { if (unsubA_changed) unsubA_changed(); } catch (e) {}
    try { if (unsubA_removed) unsubA_removed(); } catch (e) {}
    try { if (unsubB_added) unsubB_added(); } catch (e) {}
    try { if (unsubB_changed) unsubB_changed(); } catch (e) {}
    try { if (unsubB_removed) unsubB_removed(); } catch (e) {}
  };
};

// Fetch access logs dengan pagination
export const fetchAccessLogsPaginated = (callback, pageSize = 50) => {
  const logsRefPlural = query(ref(db, "access_logs"), orderByChild("timestamp"), limitToLast(pageSize));
  const logsRefSingular = query(ref(db, "access_log"), orderByChild("timestamp"), limitToLast(pageSize));

  // prefer plural path if available
  const unsubPlural = onValue(logsRefPlural, (snapshot) => {
    const data = snapshot.val();
    if (data && Object.keys(data).length > 0) {
      callback(transformAccessLogData(data));
    } else {
      // fallback to singular
      onValue(logsRefSingular, (snap2) => {
        const d2 = snap2.val();
        callback(d2 ? transformAccessLogData(d2) : []);
      }, { onlyOnce: true });
    }
  });

  return () => {
    try { if (unsubPlural) unsubPlural(); } catch (e) {}
  };
};

// Mark as read
export const markAsRead = async (id) => {
  try {
  const logRef = ref(db, `access_log/${id}`);
    await update(logRef, { read: true });
    return true;
  } catch (error) {
    console.error("Error marking access log as read:", error);
    throw error;
  }
};

// Mark all as read
export const markAllAsRead = async () => {
  try {
  const logsRef = ref(db, "access_log");

    return new Promise((resolve, reject) => {
      onValue(
        logsRef,
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const updates = {};
            Object.keys(data).forEach((id) => {
              // mark all entries under access_log as read
              updates[`access_log/${id}/read`] = true;
            });

            if (Object.keys(updates).length > 0) {
              update(ref(db), updates)
                .then(() => resolve(true))
                .catch(reject);
            } else {
              resolve(true);
            }
          } else {
            resolve(true);
          }
        },
        { onlyOnce: true }
      );
    });
  } catch (error) {
    console.error("Error marking all access logs as read:", error);
    throw error;
  }
};

// Delete access log
export const deleteAccessLog = async (id) => {
  try {
  const logRef = ref(db, `access_log/${id}`);
    await remove(logRef);
    return true;
  } catch (error) {
    console.error("Error deleting access log:", error);
    throw error;
  }
};

// Delete all access logs
export const deleteAllAccessLogs = async () => {
  try {
  const logsRef = ref(db, "access_log");

    return new Promise((resolve, reject) => {
      onValue(
        logsRef,
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const updates = {};
            Object.keys(data).forEach((id) => {
              // delete all entries under access_log
              updates[`access_log/${id}`] = null;
            });

            if (Object.keys(updates).length > 0) {
              update(ref(db), updates)
                .then(() => resolve(true))
                .catch(reject);
            } else {
              resolve(true);
            }
          } else {
            resolve(true);
          }
        },
        { onlyOnce: true }
      );
    });
  } catch (error) {
    console.error("Error deleting all access logs:", error);
    throw error;
  }
};

// Export access logs to CSV format
export const exportAccessLogs = (logs) => {
  const headers = ["Timestamp", "Target", "Device", "Type", "Status", "Message"];
  const csvContent = [headers.join(","), ...logs.map((log) => {
    let iso = '';
    try { iso = new Date(log.timestamp).toISOString(); } catch (e) { iso = '' }
    return [iso, log.target, log.device, log.type, log.status, `"${(log.message||'').replace(/"/g, '""')}"`].join(",");
  })].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `access_logs_${new Date().toISOString().split("T")[0]}.csv`);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// Get access statistics
export const getAccessStatistics = (logs) => {
  const stats = {
    total: logs.length,
    granted: logs.filter((log) => log.type === "access_granted").length,
    denied: logs.filter((log) => log.type === "access_denied").length,
    securityBreach: logs.filter((log) => log.type === "security_breach").length,
    unread: logs.filter((log) => !log.read).length,
    today: logs.filter((log) => {
      const today = new Date();
      const logDate = new Date(log.timestamp);
      return logDate.toDateString() === today.toDateString();
    }).length,
    thisWeek: logs.filter((log) => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(log.timestamp) >= weekAgo;
    }).length,
  };

  return stats;
};


