import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { useSocket } from './SocketContext';

export interface AppNotification {
  id: string;
  type: 'dispute' | 'payout' | 'wallet' | 'info';
  message: string;
  timestamp: Date;
  read: boolean;
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  addNotification: (n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;
  markRead: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { on } = useSocket();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const addNotification = useCallback((n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
    const newNotif: AppNotification = {
      ...n,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      timestamp: new Date(),
      read: false,
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 50));
  }, []);

  // Listen for real-time events
  useEffect(() => {
    if (!on) return;

    const handleDisputeMessage = (data: any) => {
      addNotification({
        type: 'dispute',
        message: `Dispute update on ${data.transactionRef}: ${data.kind} from ${data.fromName}`,
      });
    };

    const handleDisputeResolved = (data: any) => {
      addNotification({
        type: 'dispute',
        message: `Dispute resolved on ${data.transactionRef}: ${data.resolution}`,
      });
    };

    const handlePayout = (data: any) => {
      addNotification({
        type: 'payout',
        message: `Payout of ${data.currency} ${data.amount?.toLocaleString()} released on ${data.transactionRef}`,
      });
    };

    const handleWalletUpdate = (data: any) => {
      addNotification({
        type: 'wallet',
        message: `Wallet updated: ${data.reason || 'Balance changed'}`,
      });
    };

    on('dispute:message', handleDisputeMessage);
    on('dispute:resolved', handleDisputeResolved);
    on('payout:released', handlePayout);
    on('wallet:updated', handleWalletUpdate);

    return () => {
      // cleanup handled by socket.off on unmount
    };
  }, [on, addNotification]);

  const markRead = useCallback((id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, addNotification, markRead, clearAll }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  return useContext(NotificationContext) as NotificationContextValue;
}
