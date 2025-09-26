import React, { useState, useEffect } from 'react'; // ✅ Tambahkan import React
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { ref, set } from 'firebase/database';
import { db } from '../config/firebase';
import { Button, Alert } from 'react-bootstrap';

const PushNotificationSubscribe = () => {
  const [isSupported, setIsSupported] = useState(true);
  const [permission, setPermission] = useState(null);
  const [token, setToken] = useState(null);

  useEffect(() => {
    // Check if browser supports notifications
    if (!('Notification' in window)) {
      setIsSupported(false);
      return;
    }

    setPermission(Notification.permission);
    
    // Initialize push notifications
    initializePushNotifications();
  }, []);

  const initializePushNotifications = async () => {
    try {
      const messaging = getMessaging();
      
      // Handle incoming messages when app is open
      onMessage(messaging, (payload) => {
        console.log('Message received:', payload);
        
        // Show custom notification
        showCustomNotification(payload);
        
        // Play sound
        playNotificationSound();
      });

    } catch (error) {
      console.error('Error initializing push notifications:', error);
    }
  };

  const requestPermission = async () => {
    try {
      const messaging = getMessaging();
      
      // Request browser permission
      const permissionResult = await Notification.requestPermission();
      setPermission(permissionResult);
      
      if (permissionResult === 'granted') {
        // Get FCM token
        const currentToken = await getToken(messaging, {
          vapidKey: 'BEl62iUYgUivxI3tAPULWditegTHC7c8okgVeBkUxRF8u5UQoMJ2Ukkk6i9F2lqzbTCxZ-3S2qeU9bY7d6y6rss'
        });
        
        if (currentToken) {
          setToken(currentToken);
          
          // Save token to Firebase
          await set(ref(db, `admin_tokens/${currentToken}`), {
            token: currentToken,
            subscribedAt: Date.now(),
            userAgent: navigator.userAgent
          });
          
          console.log('FCM token saved:', currentToken);
        }
      }
    } catch (error) {
      console.error('Error getting permission:', error);
    }
  };

  const showCustomNotification = (payload) => {
    // Create custom notification UI
    const notificationDiv = document.createElement('div');
    notificationDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: white;
      border-left: 4px solid #3498db;
      padding: 15px;
      border-radius: 5px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      z-index: 10000;
      max-width: 300px;
    `;
    
    notificationDiv.innerHTML = `
      <div style="font-weight: bold; color: #2c3e50;">${payload.notification.title}</div>
      <div style="margin: 5px 0; color: #7f8c8d;">${payload.notification.body}</div>
      <button onclick="this.parentElement.remove()" style="background: #3498db; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer;">Tutup</button>
      <button onclick="window.location.href='/visitor-requests'" style="background: #27ae60; color: white; border: none; padding: 5px 10px; border-radius: 3px; cursor: pointer; margin-left: 5px;">Lihat</button>
    `;
    
    document.body.appendChild(notificationDiv);
    
    // Auto remove after 10 seconds
    setTimeout(() => {
      if (notificationDiv.parentElement) {
        notificationDiv.remove();
      }
    }, 10000);
  };

  const playNotificationSound = () => {
    // Simple beep sound using base64 encoded audio
    const audio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
    audio.play().catch(e => console.log('Audio play failed:', e));
  };

  if (!isSupported) {
    return (
      <Alert variant="warning">
        Browser tidak mendukung push notifications
      </Alert>
    );
  }

  return (
    <div className="mb-3">
      {permission === 'default' && (
        <Alert variant="info">
          <div className="d-flex justify-content-between align-items-center">
            <span>🔔 Aktifkan notifikasi browser untuk mendapatkan alert real-time</span>
            <Button variant="primary" size="sm" onClick={requestPermission}>
              Aktifkan Notifikasi
            </Button>
          </div>
        </Alert>
      )}
      
      {permission === 'granted' && (
        <Alert variant="success">
          ✅ Notifikasi browser aktif - Anda akan mendapatkan alert real-time
        </Alert>
      )}
      
      {permission === 'denied' && (
        <Alert variant="warning">
          ❌ Notifikasi browser ditolak. Izinkan notifikasi melalui pengaturan browser.
        </Alert>
      )}
    </div>
  );
};

export default PushNotificationSubscribe;