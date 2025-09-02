import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000/api';

class MLService {
    constructor() {
        this.baseUrl = API_URL;
    }

    async trainModel(data) {
        try {
            const response = await axios.post(`${this.baseUrl}/train`, data);
            return response.data;
        } catch (error) {
            throw new Error('Failed to train model: ' + error.message);
        }
    }

    async detectFaces(imageData) {
        try {
            const response = await axios.post(`${this.baseUrl}/detect`, { image_base64: imageData });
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

    async authorizeSmartdoor(name) {
        const response = await axios.post(`${this.baseUrl}/smartdoor/authorize`, null, {
            params: { name }
        });
        return response.data;
    }

    async getModelStatus() {
        try {
            const response = await axios.get(`${this.baseUrl}/model/status`);
            return response.data;
        } catch (error) {
            throw new Error('Failed to get model status: ' + error.message);
        }
    }
}

export default new MLService();