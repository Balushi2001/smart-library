import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AuthContext } from './authStore';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  setUnauthorizedHandler,
  wrapApiError,
} from '../services/api';

const TOKEN_STORAGE_KEY = 'smart_library_auth_token';
const USER_STORAGE_KEY = 'smart_library_auth_user';

function readStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistSession(token, user) {
  try {
    if (token && user) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // تجاهل أخطاء التخزين المحلي في المتصفحات المقيدة
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => readStoredToken());
  const [user, setUser] = useState(() => readStoredUser());
  const [isCheckingSession, setIsCheckingSession] = useState(() =>
    Boolean(readStoredToken())
  );
  const [sessionMessage, setSessionMessage] = useState('');
  const skipNextVerifyRef = useRef(false);

  const logout = useCallback((reason = '') => {
    persistSession(null, null);
    setToken(null);
    setUser(null);
    setIsCheckingSession(false);
    setSessionMessage(typeof reason === 'string' ? reason : '');
  }, []);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage('');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((reason) => {
      logout(reason || 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى');
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    if (skipNextVerifyRef.current) {
      skipNextVerifyRef.current = false;
      return undefined;
    }

    const controller = new AbortController();

    async function verifySession() {
      try {
        const payload = await apiClient.get('/api/auth/me', {
          token,
          signal: controller.signal,
          requestKey: 'auth:me',
          skipUnauthorizedHandler: true,
          fallbackErrorMessage:
            'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى',
        });

        if (!payload?.user) {
          logout('تعذر التحقق من الجلسة، يرجى تسجيل الدخول مرة أخرى');
          return;
        }

        persistSession(token, payload.user);
        setUser(payload.user);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }
        if (err.status === 401 || err.status === 403 || !readStoredUser()) {
          logout(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingSession(false);
        }
      }
    }

    verifySession();

    return () => {
      controller.abort();
    };
  }, [token, logout]);

  const login = useCallback(async (username, password) => {
    try {
      const payload = await apiClient.post(
        '/api/auth/login',
        { username, password },
        {
          skipAuth: true,
          skipUnauthorizedHandler: true,
          fallbackErrorMessage: 'اسم المستخدم أو كلمة المرور غير صحيحة',
          fallbackCategory: API_ERROR_CATEGORIES.CONTRACT_UI,
        }
      );

      if (!payload?.token || !payload?.user) {
        throw new ApiError('استجابة تسجيل الدخول من الخادم غير مكتملة.', {
          category: API_ERROR_CATEGORIES.CONTRACT_UI,
        });
      }

      skipNextVerifyRef.current = true;
      persistSession(payload.token, payload.user);
      setSessionMessage('');
      setToken(payload.token);
      setUser(payload.user);
      setIsCheckingSession(false);
      return payload.user;
    } catch (err) {
      throw wrapApiError(
        err,
        'تعذر إتمام تسجيل الدخول، يرجى المحاولة لاحقاً.',
        API_ERROR_CATEGORIES.CONTRACT_UI
      );
    }
  }, []);

  const hasPermission = useCallback(
    (permissionKey) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      return Boolean(user.permissions?.[permissionKey]);
    },
    [user]
  );

  const syncUser = useCallback(
    (nextUser) => {
      if (!nextUser) return;
      persistSession(token, nextUser);
      setUser(nextUser);
    },
    [token]
  );

  const updateProfile = useCallback(
    async (profileInput) => {
      try {
        const payload = await apiClient.patch('/api/auth/profile', profileInput, {
          fallbackErrorMessage: 'تعذر تحديث بيانات الحساب الشخصي.',
          fallbackCategory: API_ERROR_CATEGORIES.CONTRACT_UI,
        });

        if (payload?.user) {
          persistSession(token, payload.user);
          setUser(payload.user);
        }
        return payload;
      } catch (err) {
        throw wrapApiError(
          err,
          'حدث خطأ أثناء تحديث بيانات الحساب الشخصي.',
          API_ERROR_CATEGORIES.CONTRACT_UI
        );
      }
    },
    [token]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isCheckingSession,
      sessionMessage,
      clearSessionMessage,
      login,
      logout,
      hasPermission,
      syncUser,
      updateProfile,
    }),
    [
      token,
      user,
      isCheckingSession,
      sessionMessage,
      clearSessionMessage,
      login,
      logout,
      hasPermission,
      syncUser,
      updateProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
