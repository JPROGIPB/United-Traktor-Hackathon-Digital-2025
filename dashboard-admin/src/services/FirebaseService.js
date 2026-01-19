// src/services/FirebaseService.js
import { db, storage } from "../config/firebase";  // ✅ benar
import { ref, get, set, update, remove, push } from "firebase/database";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";

const EMPLOYEE_REF = "karyawan";

const firebaseService = {
  // getEmployees with timeout and error handling to avoid hanging the UI
  async getEmployees(timeoutMs = 8000) {
    try {
      const p = get(ref(db, EMPLOYEE_REF));
      const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Firebase get timeout')), timeoutMs));
      const snapshot = await Promise.race([p, timeout]);
      if (snapshot && snapshot.exists()) {
        const data = snapshot.val();
        return Object.keys(data).map(id => ({ id, ...data[id] }));
      }
      return [];
    } catch (e) {
      console.error('FirebaseService.getEmployees error:', e);
      return [];
    }
  },

  async addEmployee(employee) {
    const newRef = push(ref(db, EMPLOYEE_REF));
    await set(newRef, employee);
    return { id: newRef.key, ...employee };
  },

  async updateEmployee(id, employee) {
    await update(ref(db, `${EMPLOYEE_REF}/${id}`), employee);
  },

  async deleteEmployee(id) {
    await remove(ref(db, `${EMPLOYEE_REF}/${id}`));
  },

  async uploadFile(file, path) {
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    return url;
  },

  async getFileUrl(path) {
    try {
      const fileRef = storageRef(storage, path);
      const url = await getDownloadURL(fileRef);
      return url;
    } catch (e) {
      return null;
    }
  }
};

export default firebaseService;
