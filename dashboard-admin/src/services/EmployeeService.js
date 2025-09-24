import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api/firebase/employees";

// Ambil semua employees
export const getEmployees = async () => {
  try {
    const response = await axios.get(API_URL);
    return response.data;
  } catch (error) {
    console.error("Error fetching employees:", error);
    return [];
  }
};

// Tambah employee baru
export const createEmployee = async (employee) => {
  try {
    const res = await axios.post(API_URL, employee);
    return res.data;
  } catch (error) {
    console.error("Error creating employee:", error);
    throw error;
  }
};

// Update employee berdasarkan ID
export const updateEmployee = async (id, employee) => {
  try {
    const res = await axios.put(`${API_URL}/${id}`, employee);
    return res.data;
  } catch (error) {
    console.error("Error updating employee:", error);
    throw error;
  }
};

// Hapus employee berdasarkan ID
export const deleteEmployee = async (id) => {
  try {
    const res = await axios.delete(`${API_URL}/${id}`);
    return res.data;
  } catch (error) {
    console.error("Error deleting employee:", error);
    throw error;
  }
};
