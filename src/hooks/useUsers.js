import { useCallback, useEffect, useState } from 'react';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  formatNetworkError,
  wrapApiError,
} from '../services/api';

const USERS_ENDPOINT = '/api/users';

/**
 * هوك مخصص لإدارة المستخدمين والصلاحيات عبر /api/users.
 */
export function useUsers({ enabled = true, onCurrentUserUpdated } = {}) {
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const controller = new AbortController();

    async function loadUsers() {
      try {
        const payload = await apiClient.get(USERS_ENDPOINT, {
          signal: controller.signal,
          requestKey: 'users:list',
          fallbackErrorMessage: 'تعذر جلب قائمة المستخدمين.',
        });
        const usersList = Array.isArray(payload) ? payload : payload?.data;

        if (!Array.isArray(usersList)) {
          throw new ApiError('تنسيق بيانات المستخدمين المستلمة غير صالح.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setUsers(usersList);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }

        setUsers([]);
        setError(
          formatNetworkError(
            err,
            'حدث خطأ غير متوقع أثناء جلب قائمة المستخدمين.'
          )
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      controller.abort();
    };
  }, [enabled, reloadToken]);

  const reload = useCallback(() => {
    if (!enabled) return;
    setIsLoading(true);
    setError(null);
    setReloadToken((prev) => prev + 1);
  }, [enabled]);

  const createUser = useCallback(async (userInput) => {
    try {
      const payload = await apiClient.post(USERS_ENDPOINT, userInput, {
        fallbackErrorMessage: 'تعذر إنشاء المستخدم.',
      });
      const createdUser = payload?.data;
      if (!createdUser?.id) {
        throw new ApiError('لم يتم إرجاع بيانات المستخدم الجديد من الخادم.', {
          category: API_ERROR_CATEGORIES.CONTRACT_UI,
        });
      }

      setUsers((prev) => [createdUser, ...prev]);
      return payload;
    } catch (err) {
      throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء إنشاء المستخدم.');
    }
  }, []);

  const updateUser = useCallback(
    async (userId, userInput) => {
      try {
        const payload = await apiClient.put(
          `${USERS_ENDPOINT}/${userId}`,
          userInput,
          {
            fallbackErrorMessage: 'تعذر تعديل بيانات المستخدم.',
          }
        );
        const updatedUser = payload?.data;
        if (!updatedUser?.id) {
          throw new ApiError('لم يتم إرجاع بيانات المستخدم المعدّل من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setUsers((prev) =>
          prev.map((item) => (item.id === updatedUser.id ? updatedUser : item))
        );
        onCurrentUserUpdated?.(updatedUser);
        return payload;
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء تعديل المستخدم.');
      }
    },
    [onCurrentUserUpdated]
  );

  const changeUserPassword = useCallback(async (userId, newPassword) => {
    try {
      return await apiClient.patch(
        `${USERS_ENDPOINT}/${userId}/password`,
        { newPassword },
        {
          fallbackErrorMessage: 'تعذر تغيير كلمة المرور.',
        }
      );
    } catch (err) {
      throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء تغيير كلمة المرور.');
    }
  }, []);

  const deleteUser = useCallback(async (userId) => {
    try {
      const payload = await apiClient.delete(`${USERS_ENDPOINT}/${userId}`, {
        fallbackErrorMessage: 'تعذر حذف المستخدم.',
      });
      setUsers((prev) => prev.filter((item) => item.id !== userId));
      return payload;
    } catch (err) {
      throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء حذف المستخدم.');
    }
  }, []);

  return {
    users,
    isLoading,
    error,
    reload,
    createUser,
    updateUser,
    changeUserPassword,
    deleteUser,
  };
}
