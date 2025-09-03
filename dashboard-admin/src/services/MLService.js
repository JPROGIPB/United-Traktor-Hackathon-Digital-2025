import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000/api';

class MLService {
    constructor() {
        this.baseUrl = API_URL;
    }

    // Aligns with FastAPI route: POST /api/face-detection/detect-faces
    async detectFaces(imageData) {
        try {
            const response = await axios.post(`${this.baseUrl}/face-detection/detect-faces`, { image: imageData });
            return response.data;
        } catch (error) {
            throw new Error('Face detection failed: ' + error.message);
        }
    }

    getStreamUrl(device = 0) {
        return `${this.baseUrl}/stream?device=${device}`;
    }

    async registerFace(name, file) {
        const form = new FormData();
        form.append('name', name);
        form.append('image', file);
        const response = await axios.post(`${this.baseUrl}/faces/register`, form, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    }

    // Aligns with FastAPI route: GET /api/stream/status
    async getModelStatus() {
        try {
            const response = await axios.get(`${this.baseUrl}/stream/status`);
            return response.data;
        } catch (error) {
            throw new Error('Failed to get model status: ' + error.message);
        }
    }

    // Optional helper to preview a single frame with detections
    async previewFace() {
        try {
            const response = await axios.get(`${this.baseUrl}/faces/preview`);
            return response.data;
        } catch (error) {
            throw new Error('Failed to preview face: ' + error.message);
        }
    }
}

export default new MLService();