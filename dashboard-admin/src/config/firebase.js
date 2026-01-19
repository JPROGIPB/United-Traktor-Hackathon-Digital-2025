import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDUmfbg9Y0k_XrJ5Tu3-bOWhJ-r6A_2KZs",
  authDomain: "merdekateam-hackaton.firebaseapp.com",
  databaseURL: "https://merdekateam-hackaton-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "merdekateam-hackaton",
  storageBucket: "merdekateam-hackaton.firebasestorage.app",
  messagingSenderId: "726926815665",
  appId: "1:726926815665:web:2f1c4171ace297fab54d90",
  measurementId: "G-35DSHGWV1K",
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// Realtime Database
export const db = getDatabase(app);

// Firebase Storage
export const storage = getStorage(app);

// Firebase Authentication
export const auth = getAuth(app);
