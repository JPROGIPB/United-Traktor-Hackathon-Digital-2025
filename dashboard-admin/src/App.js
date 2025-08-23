import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './App.css';

// Components
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import SecurityAccess from './components/SecurityAccess';
import EmployeeData from './components/EmployeeData';
import VisitorRequests from './components/VisitorRequests';
import Notifications from './components/Notifications';
import MLModelManager from './components/MLModelManager';
import FaceDatabaseManager from './components/FaceDatabaseManager';
import MLAnalytics from './components/MLAnalytics';
import SmartDoorControl from './components/SmartDoorControl';
import MLCameraFeed from './components/MLCameraFeed';
import CameraTest from './components/CameraTest';
import CameraFeed from './components/CameraFeed';

function App() {
  return (
    <Router>
      <div className="App">
        <div className="d-flex">
          <Sidebar />
          <div className="main-content flex-grow-1">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/security-access" element={<SecurityAccess />} />
              <Route path="/employee-data" element={<EmployeeData />} />
              <Route path="/visitor-requests" element={<VisitorRequests />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/ml-model-manager" element={<MLModelManager />} />
              <Route path="/face-database" element={<FaceDatabaseManager />} />
              <Route path="/ml-analytics" element={<MLAnalytics />} />
              <Route path="/smart-door" element={<SmartDoorControl />} />
              <Route path="/ml-camera-feed" element={<MLCameraFeed />} />
              <Route path="/camera-test" element={<CameraTest />} />
              <Route path="/camera-feed" element={<CameraFeed />} />
            </Routes>
          </div>
        </div>
      </div>
    </Router>
  );
}

export default App;
