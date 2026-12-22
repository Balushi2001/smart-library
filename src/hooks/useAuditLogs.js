import { useCallback, useEffect, useState } from 'react';
import { apiClient, formatNetworkError } from '../services/api';

const AUDIT_ENDPOINT = '/api/audit-logs';

/**
 * هوك مخصص لجلب سجل النشاط والتدقيق للمدير مع البحث والترقيم والتصفية.
 */
export function useAuditLogs({
  enabled = false,
  search = '',
  action = 'ALL',
  page = 1,
  limit = 15,
} = {}) {
  const [logs, setLogs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const controller = new AbortController();

    async function loadLogs() {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (action && action !== 'ALL') params.set('action', action);
        params.set('page', String(page));
        params.set('limit', String(limit));

        const payload = await apiClient.get(
          `${AUDIT_ENDPOINT}?${params.toString()}`,
          {
            signal: controller.signal,
            requestKey: 'audit-logs:list',
            fallbackErrorMessage: 'تعذر جلب سجل النشاط.',
          }
        );
        setLogs(Array.isArray(payload?.data) ? payload.data : []);
        setTotalCount(
          typeof payload?.totalCount === 'number' ? payload.totalCount : 0
        );
        setTotalPages(
          typeof payload?.totalPages === 'number' ? payload.totalPages : 0
        );
        setCurrentPage(
          typeof payload?.currentPage === 'number' ? payload.currentPage : page
        );
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setLogs([]);
        setTotalCount(0);
        setTotalPages(0);
        setError(
          formatNetworkError(err, 'حدث خطأ غير متوقع أثناء جلب سجل النشاط.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadLogs();

    return () => {
      controller.abort();
    };
  }, [enabled, search, action, page, limit, reloadToken]);

  const reload = useCallback(() => {
    if (!enabled) return;
    setReloadToken((prev) => prev + 1);
  }, [enabled]);

  return {
    logs,
    totalCount,
    totalPages,
    currentPage,
    isLoading,
    error,
    reload,
  };
}
