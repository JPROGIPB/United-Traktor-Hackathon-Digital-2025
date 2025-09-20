import React, { useEffect, useState } from "react";
import { fetchNotifications } from "../services/NotificationService";

const NotificationPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      const data = await fetchNotifications();
      setNotifications(data);
      setLoading(false);
    };
    loadData();
  }, []);

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h2>Notifikasi</h2>
      {notifications.length === 0 ? (
        <p>Tidak ada notifikasi</p>
      ) : (
        <ul>
          {notifications.map((notif) => (
            <li key={notif.id}>
              <p>{notif.message}</p>
              <small>
                {new Date(notif.timestamp).toLocaleString("id-ID")} -{" "}
                {notif.read ? "Sudah dibaca" : "Belum dibaca"}
              </small>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default NotificationPage;
