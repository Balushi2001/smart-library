import { useCallback, useEffect, useState } from 'react';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  formatNetworkError,
  wrapApiError,
} from '../services/api';

const SETTINGS_ENDPOINT = '/api/settings';

/**
 * هوك مخصص لجلب إعدادات النظام وحفظها واستعادتها من قاعدة البيانات.
 */
export function useSettings({ enabled = true } = {}) {
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const controller = new AbortController();

    async function loadSettings() {
      try {
        const payload = await apiClient.get(SETTINGS_ENDPOINT, {
          signal: controller.signal,
          requestKey: 'settings:get',
          fallbackErrorMessage: 'تعذر جلب الإعدادات.',
        });
        if (!payload?.data) {
          throw new ApiError('تنسيق بيانات الإعدادات المستلمة غير صالح.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setSettings(payload.data);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }

        setError(
          formatNetworkError(err, 'حدث خطأ غير متوقع أثناء جلب الإعدادات.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadSettings();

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

  const saveSettings = useCallback(async (nextSettings) => {
    try {
      const payload = await apiClient.put(SETTINGS_ENDPOINT, nextSettings, {
        fallbackErrorMessage: 'تعذر حفظ الإعدادات.',
      });
      if (!payload?.data) {
        throw new ApiError('لم يتم إرجاع الإعدادات المحدثة من الخادم.', {
          category: API_ERROR_CATEGORIES.CONTRACT_UI,
        });
      }

      setSettings(payload.data);
      setError(null);
      return payload.data;
    } catch (err) {
      throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء حفظ الإعدادات.');
    }
  }, []);

  const resetSettings = useCallback(async () => {
    try {
      const payload = await apiClient.post(
        `${SETTINGS_ENDPOINT}/reset`,
        undefined,
        {
          fallbackErrorMessage: 'تعذر استعادة الإعدادات الافتراضية.',
        }
      );
      if (!payload?.data) {
        throw new ApiError('لم يتم إرجاع الإعدادات الافتراضية من الخادم.', {
          category: API_ERROR_CATEGORIES.CONTRACT_UI,
        });
      }

      setSettings(payload.data);
      setError(null);
      return payload.data;
    } catch (err) {
      throw wrapApiError(
        err,
        'حدث خطأ غير متوقع أثناء استعادة الإعدادات الافتراضية.'
      );
    }
  }, []);

  return {
    settings,
    isLoading,
    error,
    reload,
    saveSettings,
    resetSettings,
  };
}
