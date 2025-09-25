// src/services/NotificationService.js
import { db } from "../config/firebase";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";

// Ambil semua notifikasi dari Firestore
export async function fetchNotifications() {
  try {
    const querySnapshot = await getDocs(collection(db, "notifications"));
    return querySnapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  } catch (err) {
    console.error("Error fetching notifications:", err);
    return [];
  }
}

// Tandai notifikasi sebagai "dibaca"
export async function markAsRead(id) {
  try {
    const notifRef = doc(db, "notifications", id);
    await updateDoc(notifRef, { read: true });
  } catch (err) {
    console.error("Error updating notification:", err);
  }
}
