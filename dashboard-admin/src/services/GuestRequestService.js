import { db } from "../config/firebase";
import { ref, onValue, update, remove, set } from "firebase/database";

// Fetch guest requests dari Firebase (real-time)
export const fetchGuestRequests = (callback) => {
  const guestRequestsRef = ref(db, "guest_requests");

  const unsubscribe = onValue(guestRequestsRef, (snapshot) => {
    const data = snapshot.val();
    const transformedData = transformGuestRequestData(data);
    callback(transformedData);
  });

  return unsubscribe;
};

// Transform data dari Firebase ke format yang diinginkan
const transformGuestRequestData = (firebaseData) => {
  if (!firebaseData) return [];

  return Object.entries(firebaseData)
    .map(([id, request]) => ({
      id: id,
      sensorId: request.sensor_id,
      sensorName: request.sensor_name,
      status: request.status || "waiting",
      timestamp: request.timestamp,
      requestDate: formatTimestamp(request.timestamp),
      visitDate: formatDate(request.timestamp),
      visitTime: formatTime(request.timestamp),
    }))
    .sort((a, b) => b.timestamp - a.timestamp);
};

// Format timestamp
const formatTimestamp = (timestamp) => {
  if (!timestamp) return "Unknown";
  const date = new Date(timestamp);
  return date.toLocaleString("id-ID");
};

const formatDate = (timestamp) => {
  if (!timestamp) return "Unknown";
  const date = new Date(timestamp);
  return date.toLocaleDateString("id-ID");
};

const formatTime = (timestamp) => {
  if (!timestamp) return "Unknown";
  const date = new Date(timestamp);
  return date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Approve guest request
export const approveGuestRequest = async (requestId, sensorId) => {
  try {
    // Update status guest request
    const requestRef = ref(db, `guest_requests/${requestId}`);
    await update(requestRef, { status: "approved" });

    // Buka pintu selama 5 detik
    await openDoorForFiveSeconds();

    // Kirim notifikasi email (simulasi)
    await sendEmailNotification(requestId, "approved");

    return true;
  } catch (error) {
    console.error("Error approving guest request:", error);
    throw error;
  }
};

// Reject guest request
export const rejectGuestRequest = async (requestId) => {
  try {
    const requestRef = ref(db, `guest_requests/${requestId}`);
    await update(requestRef, { status: "rejected" });

    // Kirim notifikasi email (simulasi)
    await sendEmailNotification(requestId, "rejected");

    return true;
  } catch (error) {
    console.error("Error rejecting guest request:", error);
    throw error;
  }
};

// Buka pintu selama 5 detik
const openDoorForFiveSeconds = async () => {
  try {
    // Set door status menjadi true (path baru)
    const doorStatusRef = ref(db, "logic_tables/door_status/status");
    await set(doorStatusRef, true);

    // Set timeout untuk menutup pintu setelah 5 detik
    setTimeout(async () => {
      await set(doorStatusRef, false);
    }, 5000);
  } catch (error) {
    console.error("Error controlling door:", error);
    throw error;
  }
};

// Simulasi pengiriman email
const sendEmailNotification = async (requestId, action) => {
  // Ini adalah simulasi - dalam implementasi nyata, gunakan service email
  console.log(`Email notification: Request ${requestId} has been ${action}`);
  return true;
};

// Bulk approve semua waiting requests
export const bulkApproveRequests = async () => {
  try {
    const requestsRef = ref(db, "guest_requests");

    return new Promise((resolve, reject) => {
      onValue(
        requestsRef,
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const updates = {};
            Object.keys(data).forEach((id) => {
              if (data[id].status === "waiting") {
                updates[`guest_requests/${id}/status`] = "approved";
              }
            });

            if (Object.keys(updates).length > 0) {
              update(ref(db), updates)
                .then(async () => {
                  // Buka pintu untuk bulk approve
                  await openDoorForFiveSeconds();
                  resolve(true);
                })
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
    console.error("Error in bulk approve:", error);
    throw error;
  }
};

// Bulk reject semua waiting requests
export const bulkRejectRequests = async () => {
  try {
    const requestsRef = ref(db, "guest_requests");

    return new Promise((resolve, reject) => {
      onValue(
        requestsRef,
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const updates = {};
            Object.keys(data).forEach((id) => {
              if (data[id].status === "waiting") {
                updates[`guest_requests/${id}/status`] = "rejected";
              }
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
    console.error("Error in bulk reject:", error);
    throw error;
  }
};

// Delete request
export const deleteGuestRequest = async (requestId) => {
  try {
    const requestRef = ref(db, `guest_requests/${requestId}`);
    await remove(requestRef);
    return true;
  } catch (error) {
    console.error("Error deleting guest request:", error);
    throw error;
  }
};
