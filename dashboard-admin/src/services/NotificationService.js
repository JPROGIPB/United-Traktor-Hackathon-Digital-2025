// src/services/NotificationService.js
import { db } from "../config/firebase";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";

// Ambil semua notifikasi dari Firestore
export async function fetchNotifications() {
    try {
      // Pastikan db dari getFirestore(app)
      const querySnapshot = await getDocs(collection(db, "notifications"));
      return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (err) {
      console.error("Error fetching notifications:", err);
      return [];
    }
  }

// Tandai notifikasi sebagai "dibaca"
export const markAsRead = async (id) => {
  const notifRef = doc(db, "notifications", id);
  await updateDoc(notifRef, { read: true });
};
