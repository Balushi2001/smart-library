import { useCallback, useEffect, useState } from 'react';
import {
  apiClient,
  formatNetworkError,
  wrapApiError,
} from '../services/api';

const BOOKS_ENDPOINT = '/api/books';

/**
 * هوك مخصص لإدارة سلة المهملات والأرشيف للمدير العام (super_admin).
 */
export function useTrashBooks({ enabled = false, onRestoredOrDeleted } = {}) {
  const [trashedBooks, setTrashedBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const controller = new AbortController();

    async function loadTrash() {
      setIsLoading(true);
      try {
        const payload = await apiClient.get(`${BOOKS_ENDPOINT}/trash`, {
          signal: controller.signal,
          requestKey: 'books:trash',
          fallbackErrorMessage: 'تعذر جلب سلة المهملات.',
        });
        setTrashedBooks(Array.isArray(payload?.data) ? payload.data : []);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setTrashedBooks([]);
        setError(
          formatNetworkError(err, 'حدث خطأ غير متوقع أثناء جلب سلة المهملات.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadTrash();

    return () => {
      controller.abort();
    };
  }, [enabled, reloadToken]);

  const reload = useCallback(() => {
    if (!enabled) return;
    setReloadToken((prev) => prev + 1);
  }, [enabled]);

  const restoreBook = useCallback(
    async (bookId) => {
      try {
        const payload = await apiClient.patch(
          `${BOOKS_ENDPOINT}/${bookId}/restore`,
          undefined,
          {
            fallbackErrorMessage: 'تعذر استعادة الكتاب.',
          }
        );
        setTrashedBooks((prev) => prev.filter((item) => item.id !== bookId));
        onRestoredOrDeleted?.();
        return payload;
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء استعادة الكتاب.');
      }
    },
    [onRestoredOrDeleted]
  );

  const permanentDeleteBook = useCallback(
    async (bookId) => {
      try {
        const payload = await apiClient.delete(
          `${BOOKS_ENDPOINT}/${bookId}/permanent`,
          {
            fallbackErrorMessage: 'تعذر الحذف النهائي للكتاب.',
          }
        );
        setTrashedBooks((prev) => prev.filter((item) => item.id !== bookId));
        onRestoredOrDeleted?.();
        return payload;
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء الحذف النهائي.');
      }
    },
    [onRestoredOrDeleted]
  );

  return {
    trashedBooks,
    isLoading,
    error,
    reload,
    restoreBook,
    permanentDeleteBook,
  };
}
