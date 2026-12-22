import { useCallback, useEffect, useState } from 'react';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  formatNetworkError,
  wrapApiError,
} from '../services/api';

const LOANS_ENDPOINT = '/api/loans';

/**
 * هوك مخصص لإدارة عمليات الإعارة المرتبطة بقاعدة البيانات.
 */
export function useLoans({ onMutated } = {}) {
  const [loans, setLoans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLoansData() {
      try {
        const loansPayload = await apiClient.get(LOANS_ENDPOINT, {
          signal: controller.signal,
          requestKey: 'loans:list',
          fallbackErrorMessage: 'تعذر جلب عمليات الإعارة.',
        });
        const loansList = Array.isArray(loansPayload)
          ? loansPayload
          : loansPayload?.data;

        if (!Array.isArray(loansList)) {
          throw new ApiError('تنسيق بيانات الإعارة المستلمة من الخادم غير صالح.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setLoans(loansList);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }

        setLoans([]);
        setError(
          formatNetworkError(
            err,
            'حدث خطأ غير متوقع أثناء جلب بيانات عمليات الإعارة.'
          )
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadLoansData();

    return () => {
      controller.abort();
    };
  }, [reloadToken]);

  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadToken((prev) => prev + 1);
  }, []);

  const createLoan = useCallback(
    async (loanInput) => {
      try {
        const payload = await apiClient.post(LOANS_ENDPOINT, loanInput, {
          fallbackErrorMessage: 'تعذر تسجيل عملية الإعارة.',
        });
        const createdLoan = payload?.data ?? payload;

        if (!createdLoan || !createdLoan.id) {
          throw new ApiError('لم يتم إرجاع بيانات الإعارة المسجلة من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setLoans((prev) => [createdLoan, ...prev]);
        setError(null);
        onMutated?.();
        return createdLoan;
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء تسجيل الإعارة.');
      }
    },
    [onMutated]
  );

  const returnLoan = useCallback(
    async (loanId) => {
      try {
        const payload = await apiClient.patch(
          `${LOANS_ENDPOINT}/${loanId}/return`,
          undefined,
          {
            fallbackErrorMessage: 'تعذر تسجيل إرجاع الكتاب.',
          }
        );
        const updatedLoan = payload?.data ?? payload;

        if (!updatedLoan || !updatedLoan.id) {
          throw new ApiError('لم يتم إرجاع بيانات الإعارة المحدثة من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setLoans((prev) =>
          prev.map((loan) => (loan.id === updatedLoan.id ? updatedLoan : loan))
        );
        setError(null);
        onMutated?.();
        return updatedLoan;
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء إرجاع الكتاب.');
      }
    },
    [onMutated]
  );

  const deleteLoan = useCallback(
    async (loanId) => {
      try {
        await apiClient.delete(`${LOANS_ENDPOINT}/${loanId}`, {
          fallbackErrorMessage: 'تعذر حذف سجل الإعارة.',
        });

        setLoans((prev) => prev.filter((loan) => loan.id !== loanId));
        setError(null);
        onMutated?.();
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء حذف سجل الإعارة.');
      }
    },
    [onMutated]
  );

  return {
    loans,
    isLoading,
    error,
    reload,
    createLoan,
    returnLoan,
    deleteLoan,
  };
}
