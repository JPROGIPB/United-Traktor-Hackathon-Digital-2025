import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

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
            const response = await axios.post(`${this.baseUrl}/face-detection/detect_faces`, {
                image: imageData
            });
            return response.data;
        } catch (error) {
            throw new Error('Face detection failed: ' + error.message);
        }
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