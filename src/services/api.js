const RAW_VITE_API_URL =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_API_URL
    : '';

export const API_BASE_URL =
  typeof RAW_VITE_API_URL === 'string' && RAW_VITE_API_URL.trim()
    ? RAW_VITE_API_URL.trim().replace(/\/+$/, '')
    : '';
export const DEFAULT_TIMEOUT_MS = 15000;
const TOKEN_STORAGE_KEY = 'smart_library_auth_token';

export const API_ERROR_CATEGORIES = {
  CONTRACT_UI: 'contract_ui',
  DB_TX: 'db_tx',
  FILES_ROUTES: 'files_routes',
  STATE_SYNC: 'state_sync',
};

const VALID_ERROR_CATEGORIES = new Set(Object.values(API_ERROR_CATEGORIES));

let unauthorizedHandler = null;
const inFlightControllers = new Map();

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  constructor(
    message,
    {
      category = API_ERROR_CATEGORIES.STATE_SYNC,
      status = 0,
      fieldErrors = null,
      code = '',
    } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.category = VALID_ERROR_CATEGORIES.has(category)
      ? category
      : API_ERROR_CATEGORIES.STATE_SYNC;
    this.status = status;
    this.fieldErrors =
      fieldErrors && typeof fieldErrors === 'object' ? fieldErrors : null;
    this.code = code;
  }

  toJSON() {
    return {
      message: this.message,
      category: this.category,
      status: this.status,
      ...(this.fieldErrors ? { errors: this.fieldErrors } : {}),
    };
  }
}

export function classifyApiError({
  status = 0,
  url = '',
  message = '',
  fieldErrors = null,
  serverCategory = '',
  isNetwork = false,
  isTimeout = false,
} = {}) {
  if (VALID_ERROR_CATEGORIES.has(serverCategory)) {
    return serverCategory;
  }

  if (isTimeout || isNetwork) {
    return API_ERROR_CATEGORIES.STATE_SYNC;
  }

  const lowerUrl = String(url).toLowerCase();
  const lowerMsg = String(message).toLowerCase();

  if (
    status === 404 ||
    status === 413 ||
    status === 415 ||
    Boolean(fieldErrors?.attachment) ||
    lowerUrl.includes('/api/backup') ||
    lowerUrl.includes('/uploads') ||
    lowerMsg.includes('الملف') ||
    lowerMsg.includes('مرفق') ||
    lowerMsg.includes('المسار المطلوب غير موجود') ||
    lowerMsg.includes('csv')
  ) {
    return API_ERROR_CATEGORIES.FILES_ROUTES;
  }

  if (
    status === 401 &&
    !lowerUrl.includes('/api/auth/login')
  ) {
    return API_ERROR_CATEGORIES.STATE_SYNC;
  }

  if (status >= 500 || status === 409) {
    return API_ERROR_CATEGORIES.DB_TX;
  }

  if (
    status === 400 &&
    (lowerMsg.includes('معار') ||
      lowerMsg.includes('الحد الأقصى') ||
      lowerMsg.includes('متأخرة') ||
      lowerMsg.includes('موقوفة') ||
      lowerMsg.includes('مسجل مسبقاً') ||
      lowerMsg.includes('مستخدم لمستعير') ||
      lowerMsg.includes('آخر حساب'))
  ) {
    return API_ERROR_CATEGORIES.DB_TX;
  }

  if (status === 400 || status === 401 || status === 403 || status === 422 || fieldErrors) {
    return API_ERROR_CATEGORIES.CONTRACT_UI;
  }

  return API_ERROR_CATEGORIES.STATE_SYNC;
}

export function resolveApiUrl(urlOrPath) {
  if (typeof urlOrPath !== 'string' || !urlOrPath.trim()) {
    return API_BASE_URL || '/';
  }
  const clean = urlOrPath.trim();
  if (/^https?:\/\//i.test(clean)) {
    return clean;
  }
  const normalizedPath = clean.startsWith('/') ? clean : `/${clean}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalizedPath}` : normalizedPath;
}

function getTargetLabel() {
  if (API_BASE_URL) return API_BASE_URL;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'الخادم السحابي';
}

function createAbortError(message = 'Aborted') {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

export function formatNetworkError(err, fallbackMessage) {
  if (err instanceof ApiError) {
    return err.message;
  }

  const msg = String(err?.message || '');
  const isNetworkError =
    err instanceof TypeError ||
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError');

  return isNetworkError
    ? `تعذر الاتصال بالخادم (${getTargetLabel()}). تأكد من اتصال الإنترنت وجاهزية الخادم ثم أعد المحاولة.`
    : msg || fallbackMessage;
}

export function wrapApiError(
  err,
  fallbackMessage,
  fallbackCategory = API_ERROR_CATEGORIES.STATE_SYNC
) {
  if (err instanceof ApiError) {
    return err;
  }

  const msg = String(err?.message || '');
  const isNetwork =
    err instanceof TypeError ||
    msg.includes('Failed to fetch') ||
    msg.includes('NetworkError');

  const formattedMessage = isNetwork
    ? `تعذر الاتصال بالخادم (${getTargetLabel()}). تأكد من اتصال الإنترنت وجاهزية الخادم ثم أعد المحاولة.`
    : msg || fallbackMessage;

  const category = classifyApiError({
    status: err?.status || 0,
    message: formattedMessage,
    fieldErrors: err?.fieldErrors || null,
    serverCategory: err?.category || '',
    isNetwork,
    isTimeout: err?.name === 'TimeoutError',
  });

  return new ApiError(formattedMessage, {
    category: category || fallbackCategory,
    status: err?.status || 0,
    fieldErrors: err?.fieldErrors || null,
  });
}

export async function parseApiError(
  response,
  fallbackMessage,
  { url = response?.url || '' } = {}
) {
  let message = fallbackMessage;
  let fieldErrors = null;
  let serverCategory = '';

  try {
    const errorBody = await response.json();
    if (errorBody?.message) {
      message = errorBody.message;
    }
    if (errorBody?.errors && typeof errorBody.errors === 'object') {
      fieldErrors = errorBody.errors;
    }
    if (typeof errorBody?.category === 'string') {
      serverCategory = errorBody.category;
    }
  } catch {
    // تجاهل خطأ التحليل إذا لم يرجع الخادم استجابة JSON
  }

  const category = classifyApiError({
    status: response?.status || 0,
    url,
    message,
    fieldErrors,
    serverCategory,
  });

  return new ApiError(message, {
    category,
    status: response?.status || 0,
    fieldErrors,
  });
}

export async function parseErrorMessage(response, fallbackMessage) {
  const err = await parseApiError(response, fallbackMessage);
  return err.message;
}

/**
 * إلغاء أي طلب سابق بنفس المفتاح لمنع سباق الطلبات أثناء البحث والتصفية.
 */
export function abortRequestByKey(requestKey) {
  if (!requestKey) return;
  const active = inFlightControllers.get(requestKey);
  if (active) {
    active.abort();
    inFlightControllers.delete(requestKey);
  }
}

/**
 * تنفيذ طلب Fetch مركزي مع:
 * - إرفاق Authorization: Bearer <token> تلقائياً
 * - معالجة 401 بتسجيل الخروج الآمن
 * - دعم timeout و AbortController و requestKey لمنع سباق الطلبات
 */
export async function authFetch(urlOrPath, options = {}) {
  const {
    signal: callerSignal,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    requestKey = '',
    token: explicitToken,
    skipAuth = false,
    skipUnauthorizedHandler = false,
    ...fetchOptions
  } = options;

  const targetUrl = resolveApiUrl(urlOrPath);
  const headers = new Headers(fetchOptions.headers || {});

  if (!skipAuth && !headers.has('Authorization')) {
    const token = explicitToken || getStoredAuthToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  if (callerSignal?.aborted) {
    throw createAbortError();
  }

  if (requestKey) {
    abortRequestByKey(requestKey);
  }

  const controller = new AbortController();
  if (requestKey) {
    inFlightControllers.set(requestKey, controller);
  }

  let timedOut = false;
  let timeoutId = null;

  if (typeof timeoutMs === 'number' && timeoutMs > 0) {
    timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
  }

  const onCallerAbort = () => {
    controller.abort();
  };

  if (callerSignal) {
    callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }

  try {
    const response = await fetch(targetUrl, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    if (
      response.status === 401 &&
      !skipUnauthorizedHandler &&
      unauthorizedHandler
    ) {
      let reason = 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى';
      try {
        const cloned = response.clone();
        const body = await cloned.json();
        if (body?.message) {
          reason = body.message;
        }
      } catch {
        // تجاهل خطأ التحليل واستخدام الرسالة الافتراضية
      }
      unauthorizedHandler(reason);
    }

    return response;
  } catch (err) {
    if (timedOut) {
      throw new ApiError(
        'انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
        {
          category: API_ERROR_CATEGORIES.STATE_SYNC,
          status: 408,
          code: 'REQUEST_TIMEOUT',
        }
      );
    }

    if (err?.name === 'AbortError' || callerSignal?.aborted || controller.signal.aborted) {
      throw createAbortError(err?.message || 'Aborted');
    }

    throw wrapApiError(
      err,
      'تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.',
      API_ERROR_CATEGORIES.STATE_SYNC
    );
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    if (callerSignal) {
      callerSignal.removeEventListener('abort', onCallerAbort);
    }
    if (requestKey && inFlightControllers.get(requestKey) === controller) {
      inFlightControllers.delete(requestKey);
    }
  }
}

/**
 * طلب JSON موحد يحلّل الاستجابة ويرمي ApiError منسقاً بـ { message, category, status, fieldErrors }.
 */
export async function apiRequest(urlOrPath, options = {}) {
  const {
    body,
    fallbackErrorMessage = 'تعذر تنفيذ الطلب من الخادم.',
    fallbackCategory = API_ERROR_CATEGORIES.CONTRACT_UI,
    responseType = 'json',
    ...restOptions
  } = options;

  const targetUrl = resolveApiUrl(urlOrPath);
  const headers = new Headers(restOptions.headers || {});
  let preparedBody = body;

  if (
    body !== undefined &&
    body !== null &&
    !(body instanceof FormData) &&
    typeof body !== 'string'
  ) {
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    preparedBody = JSON.stringify(body);
  }

  try {
    const response = await authFetch(targetUrl, {
      ...restOptions,
      headers,
      body: preparedBody,
    });

    if (!response.ok) {
      throw await parseApiError(response, fallbackErrorMessage, {
        url: targetUrl,
      });
    }

    if (responseType === 'blob') {
      return {
        blob: await response.blob(),
        headers: response.headers,
        status: response.status,
      };
    }

    if (responseType === 'raw') {
      return response;
    }

    return await response.json();
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw wrapApiError(err, fallbackErrorMessage, fallbackCategory);
  }
}

/**
 * رفع ملفات FormData مع تتبّع نسبة التقدّم الفعلية ودعم الإلغاء ومهلة الانتظار وتشخيص انقطاع الشبكة.
 */
export function uploadWithProgress(urlOrPath, options = {}) {
  const {
    method = 'POST',
    body,
    signal,
    timeoutMs = 45000,
    onProgress,
    token: explicitToken,
    skipAuth = false,
    skipUnauthorizedHandler = false,
    fallbackErrorMessage = 'تعذر رفع الملف إلى الخادم.',
  } = options;

  const targetUrl = resolveApiUrl(urlOrPath);

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError('تم إلغاء رفع الملف.'));
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open(method, targetUrl);
    xhr.timeout = typeof timeoutMs === 'number' && timeoutMs > 0 ? timeoutMs : 45000;

    if (!skipAuth) {
      const token = explicitToken || getStoredAuthToken();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }
    }

    let settled = false;
    const cleanup = () => {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      xhr.abort();
      reject(createAbortError('تم إلغاء رفع الملف.'));
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.addEventListener('progress', (event) => {
      if (settled || typeof onProgress !== 'function') return;
      const total = event.lengthComputable && event.total > 0 ? event.total : 0;
      const percent = total > 0 ? Math.min(100, Math.round((event.loaded / total) * 100)) : 0;
      onProgress({
        loaded: event.loaded,
        total,
        percent,
        lengthComputable: event.lengthComputable,
      });
    });

    xhr.addEventListener('timeout', () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new ApiError(
          'انتهت مهلة رفع الملف؛ قد يكون الاتصال بطيئاً أو منقطعاً. يرجى التحقق من الشبكة والمحاولة مرة أخرى.',
          {
            category: API_ERROR_CATEGORIES.STATE_SYNC,
            status: 408,
            code: 'UPLOAD_TIMEOUT',
          }
        )
      );
    });

    xhr.addEventListener('error', () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new ApiError(
          `انقطع الاتصال بالشبكة أثناء رفع الملف إلى (${getTargetLabel()}). تأكد من استقرار الاتصال وجاهزية الخادم ثم أعد المحاولة.`,
          {
            category: API_ERROR_CATEGORIES.STATE_SYNC,
            status: 0,
            code: 'UPLOAD_NETWORK_ERROR',
          }
        )
      );
    });

    xhr.addEventListener('abort', () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createAbortError('تم إلغاء رفع الملف.'));
    });

    xhr.addEventListener('load', () => {
      if (settled) return;
      settled = true;
      cleanup();

      let parsedBody = null;
      try {
        parsedBody = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        parsedBody = null;
      }

      if (xhr.status === 401 && !skipUnauthorizedHandler && unauthorizedHandler) {
        unauthorizedHandler(
          parsedBody?.message || 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى'
        );
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.({ loaded: 1, total: 1, percent: 100, lengthComputable: true });
        resolve(parsedBody);
        return;
      }

      const message = parsedBody?.message || fallbackErrorMessage;
      const fieldErrors =
        parsedBody?.errors && typeof parsedBody.errors === 'object'
          ? parsedBody.errors
          : null;
      const category = classifyApiError({
        status: xhr.status,
        url: targetUrl,
        message,
        fieldErrors,
        serverCategory: parsedBody?.category || '',
      });

      reject(
        new ApiError(message, {
          category,
          status: xhr.status,
          fieldErrors,
        })
      );
    });

    xhr.send(body);
  });
}

export const apiClient = {
  get: (urlOrPath, options = {}) =>
    apiRequest(urlOrPath, { ...options, method: 'GET' }),
  post: (urlOrPath, body, options = {}) =>
    apiRequest(urlOrPath, { ...options, method: 'POST', body }),
  put: (urlOrPath, body, options = {}) =>
    apiRequest(urlOrPath, { ...options, method: 'PUT', body }),
  patch: (urlOrPath, body, options = {}) =>
    apiRequest(urlOrPath, { ...options, method: 'PATCH', body }),
  delete: (urlOrPath, options = {}) =>
    apiRequest(urlOrPath, { ...options, method: 'DELETE' }),
  upload: (urlOrPath, body, options = {}) =>
    uploadWithProgress(urlOrPath, { ...options, body }),
};
