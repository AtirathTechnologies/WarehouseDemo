import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/api";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {

  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);

  const userId =
    localStorage.getItem("currentUserId") || "demo-user";

  // load notifications
  useEffect(() => {

    async function load() {

      try {

        const data = await api.getNotifications(userId);

        setNotifications(data);

        setUnread(
          data.filter(n => !n.read).length
        );

      }
      catch (err) {

        console.error("Notifications load error:", err);

      }

    }

    load();

  }, [userId]);

  // create notification
  const notify = async ({
    title,
    message,
    type = "info",
    priority = "medium"
  }) => {

    await api.createNotification({
      userId,
      title,
      message,
      type,
      priority
    });

  };

  // mark read
  const markRead = async (id) => {

    await api.markNotificationRead(id);

    setNotifications(prev =>
      prev.map(n =>
        n.id === id
          ? { ...n, read: true }
          : n
      )
    );

  };

  const markAllRead = async () => {

    await Promise.all(
      notifications
        .filter(n => !n.read)
        .map(n => api.markNotificationRead(n.id))
    );

    setNotifications(prev =>
      prev.map(n => ({ ...n, read: true }))
    );

  };

  return (

    <NotificationContext.Provider
      value={{
        notifications,
        unread,
        notify,
        markRead,
        markAllRead
      }}
    >

      {children}

    </NotificationContext.Provider>

  );

}

export function useNotifications() {

  const ctx = useContext(NotificationContext);

  if (!ctx)
    throw new Error(
      "useNotifications must be used inside NotificationProvider"
    );

  return ctx;

}