// src/services/FirebaseService.js
import { db, storage } from "../config/firebase";  // ✅ benar
import { ref, get, set, update, remove, push } from "firebase/database";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";

const EMPLOYEE_REF = "karyawan";

const firebaseService = {
  async getEmployees() {
    const snapshot = await get(ref(db, EMPLOYEE_REF));
    if (snapshot.exists()) {
      const data = snapshot.val();
      return Object.keys(data).map(id => ({ id, ...data[id] }));
    }
    return [];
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
  }
};

export default firebaseService;
