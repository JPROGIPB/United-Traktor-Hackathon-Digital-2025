import { db } from "../config/firebase"; // Import db, bukan database
import { ref, onValue, update, remove } from "firebase/database";
// Normalize incoming timestamp (handles ms, seconds)
const normalizeTimestamp = (ts) => {
  if (ts === undefined || ts === null) return null;
  const n = Number(ts);
  if (isNaN(n)) return null;
  // if looks like seconds (10 digits or less), convert to ms
  if (n > 0 && n < 1e11) {
    return n * 1000;
  }
  return n;
};

// Structure data yang diharapkan dari Firebase
const transformNotificationData = (firebaseData) => {
  if (!firebaseData) return [];

  return Object.entries(firebaseData)
    .map(([id, notification]) => {
      const msg = notification && (notification.message || notification.msg || notification.title || "") ;
      const ts = normalizeTimestamp(notification && (notification.timestamp_ms ?? notification.timestamp));
      return {
        id: id,
        title: notification && (notification.title || generateTitleFromMessage(msg)),
        message: msg,
        read: !!(notification && notification.read),
        timestamp: ts || Date.now(),
        type: getNotificationType(msg),
        priority: getNotificationPriority(msg),
        device: notification && (notification.device || notification.deviceId || null),
      };
    })
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
};

// Generate title dari message
const generateTitleFromMessage = (message) => {
  if (!message || typeof message !== 'string') return "Notifikasi Sistem";
  if (message.includes("Access granted to:") || message.includes("Akses diberikan kepada:")) {
    return "Akses Diberikan";
  } else if (message.includes("Guest access request from:")) {
    return "Permintaan Akses Tamu";
  }
  return "Notifikasi Sistem";
};

// Tentukan tipe notifikasi
const getNotificationType = (message) => {
  if (!message || typeof message !== 'string') return "system";
  if (message.includes("Access granted") || message.includes("Akses diberikan")) {
    return "access";
  } else if (message.includes("Guest access request") || message.includes("Permintaan Akses")) {
    return "guest";
  }
  return "system";
};

// Tentukan prioritas notifikasi
const getNotificationPriority = (message) => {
  if (!message || typeof message !== 'string') return "normal";
  if (message.includes("Guest access request") || message.includes("Permintaan Akses")) {
    return "high";
  }
  return "normal";
};

// Fetch notifications dari Firebase (real-time)
export const fetchNotifications = (callback) => {
  const notificationsRef = ref(db, "notifications"); // Gunakan db, bukan database

  const unsubscribe = onValue(notificationsRef, (snapshot) => {
    const data = snapshot.val();
    const transformedData = transformNotificationData(data);
    callback(transformedData);
  });

  return unsubscribe;
};

// Mark as read
export const markAsRead = async (id) => {
  try {
    const notificationRef = ref(db, `notifications/${id}`); // Gunakan db
    await update(notificationRef, { read: true });
    return true;
  } catch (error) {
    console.error("Error marking notification as read:", error);
    throw error;
  }
};

// Mark all as read
export const markAllAsRead = async () => {
  try {
    const notificationsRef = ref(db, "notifications"); // Gunakan db

    // Get current notifications once
    return new Promise((resolve, reject) => {
      onValue(
        notificationsRef,
        (snapshot) => {
          const data = snapshot.val();
          if (data) {
            const updates = {};
            Object.keys(data).forEach((id) => {
              updates[`notifications/${id}/read`] = true;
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
    console.error("Error marking all notifications as read:", error);
    throw error;
  }
};

// Delete notification
export const deleteNotification = async (id) => {
  try {
    const notificationRef = ref(db, `notifications/${id}`); // Gunakan db
    await remove(notificationRef);
    return true;
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw error;
  }
};

// Delete all notifications
export const deleteAllNotifications = async () => {
  try {
    const notificationsRef = ref(db, "notifications"); // Gunakan db
    await remove(notificationsRef);
    return true;
  } catch (error) {
    console.error("Error deleting all notifications:", error);
    throw error;
  }
};
