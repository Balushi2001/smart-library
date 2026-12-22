import { useCallback, useEffect, useState } from 'react';
import { apiClient, wrapApiError } from '../services/api';

const NOTIFICATIONS_ENDPOINT = '/api/notifications';
const POLL_INTERVAL_MS = 30000;

/**
 * هوك لإدارة الإشعارات الداخلية مع التحديث التلقائي كل 30 ثانية.
 */
export function useNotifications({ enabled = true } = {}) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [referenceNow, setReferenceNow] = useState(() => Date.now());
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let isDisposed = false;
    let activeController = null;

    async function fetchNotifications() {
      if (activeController) {
        activeController.abort();
      }
      const controller = new AbortController();
      activeController = controller;

      try {
        const payload = await apiClient.get(NOTIFICATIONS_ENDPOINT, {
          signal: controller.signal,
          requestKey: 'notifications:list',
          fallbackErrorMessage: 'تعذر جلب الإشعارات.',
        });
        if (isDisposed || controller.signal.aborted) return;

        setNotifications(Array.isArray(payload?.data) ? payload.data : []);
        setUnreadCount(
          typeof payload?.unreadCount === 'number' ? payload.unreadCount : 0
        );
        setReferenceNow(Date.now());
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError' || isDisposed) return;
        setError(err.message || 'تعذر تحديث الإشعارات.');
      } finally {
        if (!isDisposed) {
          setIsLoading(false);
        }
      }
    }

    fetchNotifications();
    const intervalId = setInterval(fetchNotifications, POLL_INTERVAL_MS);

    return () => {
      isDisposed = true;
      clearInterval(intervalId);
      if (activeController) {
        activeController.abort();
      }
    };
  }, [enabled, reloadToken]);

  const reload = useCallback(() => {
    if (!enabled) return;
    setReloadToken((prev) => prev + 1);
  }, [enabled]);

  const refreshClock = useCallback(() => {
    setReferenceNow(Date.now());
  }, []);

  const markAsRead = useCallback(async (notificationId) => {
    try {
      const payload = await apiClient.patch(
        `${NOTIFICATIONS_ENDPOINT}/${notificationId}/read`,
        undefined,
        {
          fallbackErrorMessage: 'تعذر تحديث حالة الإشعار.',
        }
      );
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId ? { ...item, isRead: true } : item
        )
      );
      if (typeof payload?.unreadCount === 'number') {
        setUnreadCount(payload.unreadCount);
      } else {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
      return payload;
    } catch (err) {
      throw wrapApiError(err, 'تعذر تحديد الإشعار كمقروء.');
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const payload = await apiClient.patch(
        `${NOTIFICATIONS_ENDPOINT}/read-all`,
        undefined,
        {
          fallbackErrorMessage: 'تعذر تحديد جميع الإشعارات كمقروءة.',
        }
      );
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      return payload;
    } catch (err) {
      throw wrapApiError(err, 'تعذر تحديد الإشعارات كمقروءة.');
    }
  }, []);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    referenceNow,
    refreshClock,
    reload,
    markAsRead,
    markAllAsRead,
  };
}
