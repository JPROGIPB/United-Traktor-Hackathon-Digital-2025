import axios from 'axios';

const API_URL = 'http://127.0.0.1:8000/api';

class MLService {
    constructor() {
        this.baseUrl = API_URL;
        this.axiosInstance = axios.create({
            baseURL: this.baseUrl,
            timeout: 30000, // 30 detik timeout
            headers: {
                'Content-Type': 'application/json'
            }
        });
    }

    // === MODEL MANAGEMENT ===
    
    /**
     * Get model information and status
     * Aligns with FastAPI route: GET /api/model/info
     */
    async getModelInfo() {
        try {
            const response = await this.axiosInstance.get('/model/info');
            return response.data;
        } catch (error) {
            throw new Error('Failed to get model info: ' + error.message);
        }
    }

    /**
     * Get model status (sama seperti getModelStatus lama tapi dengan endpoint yang benar)
     * Aligns with FastAPI route: GET /api/stream/status
     */
    async getModelStatus() {
        try {
            const response = await this.axiosInstance.get('/stream/status');
            return response.data;
        } catch (error) {
            throw new Error('Failed to get model status: ' + error.message);
        }
    }

    /**
     * Retrain model dengan dataset baru
     * Aligns with FastAPI route: POST /api/model/retrain
     */
    async retrainModel(datasetPath = 'dataset') {
        try {
            const response = await this.axiosInstance.post('/model/retrain', null, {
                params: { dataset_path: datasetPath }
            });
            return response.data;
        } catch (error) {
            throw new Error('Model retraining failed: ' + error.message);
        }
    }

    // === STREAMING MANAGEMENT ===
    
    /**
     * Start video stream
     * Aligns with FastAPI route: GET /api/stream/start
     */
    async startStream() {
        try {
            const response = await this.axiosInstance.get('/stream/start');
            return response.data;
        } catch (error) {
            throw new Error('Failed to start stream: ' + error.message);
        }
    }

    /**
     * Stop video stream
     * Aligns with FastAPI route: GET /api/stream/stop
     */
    async stopStream() {
        try {
            const response = await this.axiosInstance.get('/stream/stop');
            return response.data;
        } catch (error) {
            throw new Error('Failed to stop stream: ' + error.message);
        }
    }

    /**
     * Get stream URL untuk video element
     * Aligns with FastAPI route: GET /api/stream/video
     */
    getStreamUrl(device = 0) {
        // Parameter device tidak digunakan karena FastAPI menggunakan default camera
        return `${this.baseUrl}/stream/video`;
    }

    // === FACE RECOGNITION ===
    
    /**
     * Detect dan recognize faces dari base64 image
     * Aligns with FastAPI route: POST /api/recognition/analyze_frame
     */
    async detectFaces(imageData) {
        try {
            const response = await this.axiosInstance.post('/recognition/analyze_frame', {
                image: imageData
            });
            return response.data;
        } catch (error) {
            throw new Error('Face detection failed: ' + error.message);
        }
    }

    /**
     * Get current recognition results dari stream
     * Aligns with FastAPI route: GET /api/recognition/results
     */
    async getRecognitionResults() {
        try {
            const response = await this.axiosInstance.get('/recognition/results');
            return response.data;
        } catch (error) {
            throw new Error('Failed to get recognition results: ' + error.message);
        }
    }

    /**
     * Preview current frame dengan detection (gunakan recognition results)
     */
    async previewFace() {
        try {
            const response = await this.getRecognitionResults();
            return response;
        } catch (error) {
            throw new Error('Failed to preview face: ' + error.message);
        }
    }

    // === PERSON MANAGEMENT ===
    
    /**
     * Get list of known persons
     * Aligns with FastAPI route: GET /api/persons/known
     */
    async getKnownPersons() {
        try {
            const response = await this.axiosInstance.get('/persons/known');
            return response.data;
        } catch (error) {
            throw new Error('Failed to get known persons: ' + error.message);
        }
    }

    /**
     * Register new face (Note: Untuk implementasi ini, perlu manual add ke dataset dan retrain)
     * Fungsi ini memberikan instruksi untuk manual registration
     */
    async registerFace(name, file) {
        // Karena sistem menggunakan dataset folder, ini akan return instruksi
        // untuk implementasi yang lebih advanced, bisa ditambahkan endpoint upload
        return {
            success: false,
            message: `To register ${name}, please:
            1. Create folder 'dataset/${name}/'
            2. Add ${file.name} and more photos to that folder
            3. Call retrainModel() to update the model`,
            instructions: {
                step1: `Create folder: dataset/${name}/`,
                step2: `Add photos to the folder`,
                step3: `Call MLService.retrainModel()`
            }
        };
    }

    // === UTILITY METHODS ===
    
    /**
     * Convert file to base64 untuk detectFaces
     */
    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                // Remove data URL prefix (data:image/jpeg;base64,)
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * Convert canvas to base64 untuk detectFaces
     */
    canvasToBase64(canvas) {
        // Remove data URL prefix
        return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    }

    /**
     * Check if API server is running
     */
    async healthCheck() {
        try {
            const response = await axios.get('http://127.0.0.1:8000/');
            return response.data;
        } catch (error) {
            throw new Error('API server is not running: ' + error.message);
        }
    }

    /**
     * Initialize service - check if model is loaded dan server ready
     */
    async initialize() {
        try {
            await this.healthCheck();
            const modelInfo = await this.getModelInfo();
            
            return {
                serverRunning: true,
                modelLoaded: modelInfo.is_loaded,
                knownPersons: modelInfo.known_persons || [],
                totalEncodings: modelInfo.total_encodings || 0
            };
        } catch (error) {
            return {
                serverRunning: false,
                modelLoaded: false,
                error: error.message
            };
        }
    }

    // === STREAMING HELPERS ===
    
    /**
     * Start streaming dan return promise yang resolve ketika stream ready
     */
    async initializeStream() {
        try {
            const status = await this.getModelStatus();
            if (!status.model_loaded) {
                throw new Error('Model not loaded. Please train the model first.');
            }

            if (!status.is_streaming) {
                await this.startStream();
            }

            return {
                streamUrl: this.getStreamUrl(),
                status: 'ready'
            };
        } catch (error) {
            throw new Error('Failed to initialize stream: ' + error.message);
        }
    }

    /**
     * Cleanup stream resources
     */
    async cleanup() {
        try {
            await this.stopStream();
            return { success: true, message: 'Stream stopped' };
        } catch (error) {
            console.warn('Cleanup warning:', error.message);
            return { success: false, message: error.message };
        }
    }
}

export default new MLService();