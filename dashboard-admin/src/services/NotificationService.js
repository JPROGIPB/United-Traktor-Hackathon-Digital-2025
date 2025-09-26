import { db } from '../config/firebase'; // Import db, bukan database
import { ref, onValue, update, remove } from 'firebase/database';

// Structure data yang diharapkan dari Firebase
const transformNotificationData = (firebaseData) => {
  if (!firebaseData) return [];
  
  return Object.entries(firebaseData).map(([id, notification]) => ({
    id: id,
    title: generateTitleFromMessage(notification.message),
    message: notification.message,
    read: notification.read || false,
    timestamp: notification.timestamp || Date.now(),
    type: getNotificationType(notification.message),
    priority: getNotificationPriority(notification.message)
  })).sort((a, b) => b.timestamp - a.timestamp);
};

// Generate title dari message
const generateTitleFromMessage = (message) => {
  if (message.includes('Access granted to:') || message.includes('Akses diberikan kepada:')) {
    return 'Akses Diberikan';
  } else if (message.includes('Guest access request from:')) {
    return 'Permintaan Akses Tamu';
  }
  return 'Notifikasi Sistem';
};

// Tentukan tipe notifikasi
const getNotificationType = (message) => {
  if (message.includes('Access granted') || message.includes('Akses diberikan')) {
    return 'access';
  } else if (message.includes('Guest access request')) {
    return 'guest';
  }
  return 'system';
};

// Tentukan prioritas notifikasi
const getNotificationPriority = (message) => {
  if (message.includes('Guest access request')) {
    return 'high';
  }
  return 'normal';
};

// Fetch notifications dari Firebase (real-time)
export const fetchNotifications = (callback) => {
  const notificationsRef = ref(db, 'notifications'); // Gunakan db, bukan database
  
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
    console.error('Error marking notification as read:', error);
    throw error;
  }
};

// Mark all as read
export const markAllAsRead = async () => {
  try {
    const notificationsRef = ref(db, 'notifications'); // Gunakan db
    
    // Get current notifications once
    return new Promise((resolve, reject) => {
      onValue(notificationsRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const updates = {};
          Object.keys(data).forEach(id => {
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
      }, { onlyOnce: true });
    });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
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
    console.error('Error deleting notification:', error);
    throw error;
  }
};

// Delete all notifications
export const deleteAllNotifications = async () => {
  try {
    const notificationsRef = ref(db, 'notifications'); // Gunakan db
    await remove(notificationsRef);
    return true;
  } catch (error) {
    console.error('Error deleting all notifications:', error);
    throw error;
  }
};