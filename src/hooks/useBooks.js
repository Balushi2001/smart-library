import { useCallback, useEffect, useState } from 'react';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  formatNetworkError,
  wrapApiError,
} from '../services/api';

const BOOKS_ENDPOINT = '/api/books';
const STATS_ENDPOINT = '/api/stats';

function buildBooksQueryString({
  search,
  status,
  category,
  dateFrom,
  dateTo,
  sortBy,
  order,
  page,
  limit,
}) {
  const params = new URLSearchParams();

  if (typeof search === 'string' && search.trim()) {
    params.set('search', search.trim());
  }
  if (status && status !== 'الكل') {
    params.set('status', status);
  }
  if (category && category !== 'الكل') {
    params.set('category', category);
  }
  if (dateFrom) {
    params.set('dateFrom', dateFrom);
  }
  if (dateTo) {
    params.set('dateTo', dateTo);
  }
  if (sortBy) {
    params.set('sortBy', sortBy);
  }
  if (order) {
    params.set('order', order);
  }
  params.set('page', String(page || 1));
  params.set('limit', String(limit || 10));

  return params.toString();
}

/**
 * هوك مخصص لإدارة الكتب من الخادم مع دعم البحث، التصفية، الفرز، وتقسيم الصفحات.
 */
export function useBooks(queryOptions = {}) {
  const {
    search = '',
    status = 'الكل',
    category = 'الكل',
    dateFrom = '',
    dateTo = '',
    sortBy = 'id',
    order = 'ASC',
    page = 1,
    limit = 10,
  } = queryOptions;

  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [categories, setCategories] = useState([]);
  const [availableBooks, setAvailableBooks] = useState([]);
  const [bookStats, setBookStats] = useState({
    totalBooks: 0,
    borrowedBooks: 0,
    availableBooks: 0,
    totalBorrowers: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statsError, setStatsError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const queryString = buildBooksQueryString({
      search,
      status,
      category,
      dateFrom,
      dateTo,
      sortBy,
      order,
      page,
      limit,
    });

    async function loadData() {
      setIsLoading(true);
      try {
        const [booksSettled, availableSettled, statsSettled] =
          await Promise.allSettled([
            apiClient.get(`${BOOKS_ENDPOINT}?${queryString}`, {
              signal: controller.signal,
              requestKey: 'books:list',
              fallbackErrorMessage: 'تعذر جلب الكتب من الخادم.',
            }),
            apiClient.get(`${BOOKS_ENDPOINT}?status=متاح&limit=100`, {
              signal: controller.signal,
              requestKey: 'books:available',
              fallbackErrorMessage: 'تعذر جلب الكتب المتاحة.',
            }),
            apiClient.get(STATS_ENDPOINT, {
              signal: controller.signal,
              requestKey: 'books:stats',
              fallbackErrorMessage: 'تعذر جلب إحصائيات المكتبة.',
            }),
          ]);

        if (controller.signal.aborted) {
          return;
        }

        if (statsSettled.status === 'fulfilled') {
          const statsData = statsSettled.value?.data;
          if (statsData && typeof statsData.totalBooks === 'number') {
            setBookStats({
              totalBooks: statsData.totalBooks,
              borrowedBooks: statsData.borrowedBooks ?? 0,
              availableBooks: statsData.availableBooks ?? 0,
              totalBorrowers: statsData.totalBorrowers ?? 0,
            });
          }
          setStatsError(null);
        } else if (statsSettled.reason?.name !== 'AbortError') {
          setStatsError(
            formatNetworkError(
              statsSettled.reason,
              'تعذر تحديث بطاقات الإحصائيات من الخادم.'
            )
          );
        }

        if (booksSettled.status === 'rejected') {
          if (booksSettled.reason?.name === 'AbortError') {
            return;
          }
          throw booksSettled.reason;
        }

        const payload = booksSettled.value;
        const booksList = Array.isArray(payload) ? payload : payload?.data;

        if (!Array.isArray(booksList)) {
          throw new ApiError('تنسيق البيانات المستلمة من الخادم غير صالح.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        if (availableSettled.status === 'fulfilled') {
          const availPayload = availableSettled.value;
          const availList = Array.isArray(availPayload)
            ? availPayload
            : availPayload?.data;
          if (Array.isArray(availList)) {
            setAvailableBooks(availList);
          }
        } else {
          setAvailableBooks(booksList.filter((item) => item.status === 'متاح'));
        }

        setBooks(booksList);
        setTotalCount(
          typeof payload?.totalCount === 'number'
            ? payload.totalCount
            : booksList.length
        );
        setTotalPages(
          typeof payload?.totalPages === 'number' ? payload.totalPages : 1
        );
        setCurrentPage(
          typeof payload?.currentPage === 'number' ? payload.currentPage : page
        );
        if (Array.isArray(payload?.categories)) {
          setCategories(payload.categories);
        }
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }

        setBooks([]);
        setTotalCount(0);
        setTotalPages(0);
        setError(
          formatNetworkError(err, 'حدث خطأ غير متوقع أثناء جلب الكتب.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      controller.abort();
    };
  }, [
    search,
    status,
    category,
    dateFrom,
    dateTo,
    sortBy,
    order,
    page,
    limit,
    reloadToken,
  ]);

  const reload = useCallback(() => {
    setError(null);
    setStatsError(null);
    setReloadToken((prev) => prev + 1);
  }, []);

  const addBook = useCallback(
    async (bookInput, requestOptions = {}) => {
      try {
        const isFormData = bookInput instanceof FormData;
        const useProgressUpload =
          isFormData && typeof requestOptions?.onUploadProgress === 'function';

        const payload = useProgressUpload
          ? await apiClient.upload(BOOKS_ENDPOINT, bookInput, {
              method: 'POST',
              signal: requestOptions.signal,
              onProgress: requestOptions.onUploadProgress,
              fallbackErrorMessage: 'تعذر إضافة الكتاب.',
            })
          : await apiClient.post(BOOKS_ENDPOINT, bookInput, {
              signal: requestOptions.signal,
              timeoutMs: isFormData ? 45000 : undefined,
              fallbackErrorMessage: 'تعذر إضافة الكتاب.',
            });
        const createdBook = payload?.data ?? payload;

        if (!createdBook || !createdBook.id) {
          throw new ApiError('لم يتم إرجاع بيانات الكتاب المضاف من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        reload();
        return createdBook;
      } catch (err) {
        if (err?.name === 'AbortError') {
          throw err;
        }
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء إضافة الكتاب.');
      }
    },
    [reload]
  );

  const updateBook = useCallback(
    async (bookId, bookInput, requestOptions = {}) => {
      try {
        const isFormData = bookInput instanceof FormData;
        const useProgressUpload =
          isFormData && typeof requestOptions?.onUploadProgress === 'function';

        const payload = useProgressUpload
          ? await apiClient.upload(`${BOOKS_ENDPOINT}/${bookId}`, bookInput, {
              method: 'PUT',
              signal: requestOptions.signal,
              onProgress: requestOptions.onUploadProgress,
              fallbackErrorMessage: 'تعذر تعديل الكتاب.',
            })
          : await apiClient.put(`${BOOKS_ENDPOINT}/${bookId}`, bookInput, {
              signal: requestOptions.signal,
              timeoutMs: isFormData ? 45000 : undefined,
              fallbackErrorMessage: 'تعذر تعديل الكتاب.',
            });
        const updatedBook = payload?.data ?? payload;

        if (!updatedBook || !updatedBook.id) {
          throw new ApiError('لم يتم إرجاع بيانات الكتاب المعدّل من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        reload();
        return updatedBook;
      } catch (err) {
        if (err?.name === 'AbortError') {
          throw err;
        }
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء تعديل الكتاب.');
      }
    },
    [reload]
  );

  const deleteBook = useCallback(
    async (bookId) => {
      try {
        await apiClient.delete(`${BOOKS_ENDPOINT}/${bookId}`, {
          fallbackErrorMessage: 'تعذر حذف الكتاب.',
        });
        reload();
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء حذف الكتاب.');
      }
    },
    [reload]
  );

  const importBooks = useCallback(
    async (rows) => {
      try {
        const payload = await apiClient.post(
          '/api/import',
          { rows },
          {
            timeoutMs: 45000,
            fallbackErrorMessage: 'تعذر استيراد البيانات.',
            fallbackCategory: API_ERROR_CATEGORIES.FILES_ROUTES,
          }
        );
        if (payload?.insertedCount > 0) {
          reload();
        }
        return payload;
      } catch (err) {
        throw wrapApiError(
          err,
          'حدث خطأ غير متوقع أثناء استيراد البيانات.',
          API_ERROR_CATEGORIES.FILES_ROUTES
        );
      }
    },
    [reload]
  );

  return {
    books,
    totalCount,
    totalPages,
    currentPage,
    limit,
    categories,
    availableBooks,
    bookStats,
    borrowersCount: bookStats.totalBorrowers,
    isLoading,
    error,
    statsError,
    reload,
    addBook,
    updateBook,
    deleteBook,
    importBooks,
  };
}
