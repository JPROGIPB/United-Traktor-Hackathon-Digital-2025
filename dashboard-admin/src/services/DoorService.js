import { db } from "../config/firebase";
import { ref, onValue, update, set, push, get } from "firebase/database";

// Fetch door status from Firebase
export const fetchDoorStatus = (callback) => {
  const doorStatusRef = ref(db, "logic_tables/door_status/status");

  const unsubscribe = onValue(doorStatusRef, (snapshot) => {
    const data = snapshot.val();
    callback(data);
  });

  return unsubscribe;
};

// Update door status (lock/unlock)
export const updateDoorStatus = async (isUnlocked) => {
  try {
    const doorStatusRef = ref(db, "logic_tables/door_status/status");
    await set(doorStatusRef, isUnlocked);
    return {
      success: true,
      message: isUnlocked ? "Pintu dibuka" : "Pintu dikunci",
    };
  } catch (error) {
    console.error("Error updating door status:", error);
    return {
      success: false,
      error: "Gagal mengupdate status pintu",
    };
  }
};

// Lock door (set to false)
export const lockDoor = async () => {
  return await updateDoorStatus(false);
};

// Unlock door (set to true)
export const unlockDoor = async () => {
  return await updateDoorStatus(true);
};

// Get current door status
export const getCurrentDoorStatus = () => {
  return new Promise((resolve, reject) => {
    const doorStatusRef = ref(db, "logic_tables/door_status/status");

    onValue(
      doorStatusRef,
      (snapshot) => {
        const data = snapshot.val();
        resolve(data);
      },
      { onlyOnce: true }
    );
  });
};

// Emergency mode functions
export const setEmergencyMode = async (isEmergency) => {
  try {
    const emergencyRef = ref(db, "logic_tables/door_status/emergency_mode");
    await set(emergencyRef, isEmergency);
    return {
      success: true,
      message: isEmergency ? "Emergency mode activated" : "Emergency mode deactivated",
    };
  } catch (error) {
    console.error("Error updating emergency mode:", error);
    return {
      success: false,
      error: "Gagal mengupdate emergency mode",
    };
  }
};

// Fetch emergency mode status from Firebase
export const fetchEmergencyMode = (callback) => {
  const emergencyRef = ref(db, "logic_tables/door_status/emergency_mode");

  const unsubscribe = onValue(emergencyRef, (snapshot) => {
    const data = snapshot.val();
    callback(data || false);
  });

  return unsubscribe;
};

// Send a restart command to a device via Realtime Database (and optionally try HTTP call)
export const sendRestartCommand = async (deviceId = null, opts = {}) => {
  try {
    const target = deviceId ? `device_control/${deviceId}/commands` : `device_control/broadcast/commands`;
    const cmd = { type: 'restart', ts: Date.now(), source: 'dashboard' };

    // push command to DB so devices or cloud functions can pick it up
    await push(ref(db, target), cmd);

    // Also set a last_command object for compatibility with devices polling last_command
    try {
      await set(ref(db, target.replace(/\/commands$/, '') + '/last_command'), cmd);
    } catch (e) {
      // ignore
    }

    // Optional: if opts.ip is provided, try to call HTTP restart endpoint on the device
    if (opts.ip) {
      try {
        // best-effort: browser may block due to CORS but we'll attempt
        const auth = btoa(`${opts.user || 'admin'}:${opts.pass || 'admin123'}`);
        await fetch(`http://${opts.ip}/restart`, { method: 'GET', headers: { 'Authorization': `Basic ${auth}` } });
      } catch (e) {
        // ignore network errors (DB command is primary)
        console.debug('HTTP restart attempt failed', e);
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Error sending restart command:', error);
    return { success: false, error };
  }
};
