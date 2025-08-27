# face-detection-backend/README.md

# Face Detection Backend

This project is a backend application for face detection using Flask. It provides APIs for user authentication, employee management, and face detection functionalities.

## Project Structure

```
face-detection-backend
├── src
│   ├── app.py
│   ├── config
│   │   └── settings.py
│   ├── controllers
│   │   ├── auth_controller.py
│   │   ├── employee_controller.py
│   │   └── face_detection_controller.py
│   ├── models
│   │   ├── employee.py
│   │   └── attendance.py
│   ├── services
│   │   ├── face_detection_service.py
│   │   └── camera_service.py
│   └── utils
│       ├── camera_utils.py
│       └── ml_utils.py
├── requirements.txt
└── README.md
```

## Setup Instructions

1. Clone the repository:
   ```
   git clone <repository-url>
   cd face-detection-backend
   ```

2. Install the required dependencies:
   ```
   pip install -r requirements.txt
   ```

3. Run the application:
   ```
   python src/app.py
   ```

## Usage

- **Authentication**: Use the `/auth` endpoints for user login and registration.
- **Employee Management**: Use the `/employees` endpoints to manage employee data.
- **Face Detection**: Use the `/face-detection` endpoints to process images and retrieve face detection results.

## License

This project is licensed under the MIT License.