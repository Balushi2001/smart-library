import { useCallback, useEffect, useState } from 'react';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  formatNetworkError,
} from '../services/api';

/**
 * هوك مخصص لجلب ملخص التقارير التحليلية من GET /api/reports/summary.
 */
export function useReports() {
  const [period, setPeriodState] = useState('all');
  const [dateFrom, setDateFromState] = useState('');
  const [dateTo, setDateToState] = useState('');
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReport() {
      try {
        const params = new URLSearchParams();
        params.set('period', period);
        if (dateFrom) params.set('dateFrom', dateFrom);
        if (dateTo) params.set('dateTo', dateTo);

        const payload = await apiClient.get(
          `/api/reports/summary?${params.toString()}`,
          {
            signal: controller.signal,
            requestKey: 'reports:summary',
            fallbackErrorMessage: 'تعذر جلب التقارير.',
          }
        );

        if (!payload?.data) {
          throw new ApiError('تنسيق بيانات التقرير المستلمة غير صالح.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setReport(payload.data);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }

        setError(
          formatNetworkError(err, 'حدث خطأ غير متوقع أثناء جلب التقارير.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadReport();

    return () => {
      controller.abort();
    };
  }, [period, dateFrom, dateTo, reloadToken]);

  const setPeriod = useCallback((nextPeriod) => {
    setIsLoading(true);
    setError(null);
    setDateFromState('');
    setDateToState('');
    setPeriodState(nextPeriod);
  }, []);

  const applyDateRange = useCallback(({ from = '', to = '' }) => {
    setIsLoading(true);
    setError(null);
    setDateFromState(from);
    setDateToState(to);
  }, []);

  const resetDateRange = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setDateFromState('');
    setDateToState('');
    setPeriodState('all');
  }, []);

  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadToken((prev) => prev + 1);
  }, []);

  return {
    report,
    period,
    dateFrom,
    dateTo,
    setPeriod,
    applyDateRange,
    resetDateRange,
    isLoading,
    error,
    reload,
  };
}
