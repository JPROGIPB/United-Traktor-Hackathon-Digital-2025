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
import FaceDatabaseManager from './components/FaceDatabaseManager';
import SystemAnalytics from './components/SystemAnalytics';
import SmartDoorControl from './components/SmartDoorControl';
import AccessLog from './components/AccessLog';
import CameraTest from './components/CameraTest';
import CameraFeed from './components/CameraFeed';
import Settings from './components/Settings';
import { useEffect } from 'react';
import { SettingsProvider } from './contexts/SettingsContext';

function App() {
  // SettingsProvider will manage theme/language application globally
  useEffect(() => {}, []);
  return (
    <SettingsProvider>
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
                <Route path="/face-database" element={<FaceDatabaseManager />} />
                <Route path="/ml-analytics" element={<SystemAnalytics firebaseApp={undefined} />} />
                <Route path="/access-log" element={<AccessLog />} />
                <Route path="/smart-door" element={<SmartDoorControl />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/camera-test" element={<CameraTest />} />
                <Route path="/camera-feed" element={<CameraFeed />} />
              </Routes>
            </div>
          </div>
        </div>
      </Router>
    </SettingsProvider>
  );
}

export default App;
