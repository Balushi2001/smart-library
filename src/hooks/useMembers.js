import { useCallback, useEffect, useState } from 'react';
import {
  API_ERROR_CATEGORIES,
  ApiError,
  apiClient,
  formatNetworkError,
  wrapApiError,
} from '../services/api';

const MEMBERS_ENDPOINT = '/api/members';

/**
 * هوك مخصص لإدارة المستعيرين (جلب، إضافة، تعديل، حذف) عبر خادم Express.
 */
export function useMembers({ onMutated } = {}) {
  const [members, setMembers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadMembers() {
      try {
        const payload = await apiClient.get(MEMBERS_ENDPOINT, {
          signal: controller.signal,
          requestKey: 'members:list',
          fallbackErrorMessage: 'تعذر جلب قائمة المستعيرين.',
        });
        const membersList = Array.isArray(payload) ? payload : payload?.data;

        if (!Array.isArray(membersList)) {
          throw new ApiError('تنسيق بيانات المستعيرين المستلمة غير صالح.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setMembers(membersList);
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') {
          return;
        }

        setMembers([]);
        setError(
          formatNetworkError(
            err,
            'حدث خطأ غير متوقع أثناء جلب قائمة المستعيرين.'
          )
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadMembers();

    return () => {
      controller.abort();
    };
  }, [reloadToken]);

  const reload = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadToken((prev) => prev + 1);
  }, []);

  const addMember = useCallback(
    async (memberInput) => {
      try {
        const payload = await apiClient.post(MEMBERS_ENDPOINT, memberInput, {
          fallbackErrorMessage: 'تعذر إضافة المستعير.',
        });
        const createdMember = payload?.data ?? payload;

        if (!createdMember || !createdMember.id) {
          throw new ApiError('لم يتم إرجاع بيانات المستعير المضاف من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setMembers((prev) => [...prev, createdMember]);
        setError(null);
        onMutated?.();
        return createdMember;
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء إضافة المستعير.');
      }
    },
    [onMutated]
  );

  const updateMember = useCallback(
    async (memberId, memberInput) => {
      try {
        const payload = await apiClient.put(
          `${MEMBERS_ENDPOINT}/${memberId}`,
          memberInput,
          {
            fallbackErrorMessage: 'تعذر تعديل بيانات المستعير.',
          }
        );
        const updatedMember = payload?.data ?? payload;

        if (!updatedMember || !updatedMember.id) {
          throw new ApiError('لم يتم إرجاع بيانات المستعير المعدّل من الخادم.', {
            category: API_ERROR_CATEGORIES.CONTRACT_UI,
          });
        }

        setMembers((prev) =>
          prev.map((member) =>
            member.id === updatedMember.id ? updatedMember : member
          )
        );
        setError(null);
        onMutated?.();
        return updatedMember;
      } catch (err) {
        throw wrapApiError(
          err,
          'حدث خطأ غير متوقع أثناء تعديل بيانات المستعير.'
        );
      }
    },
    [onMutated]
  );

  const deleteMember = useCallback(
    async (memberId) => {
      try {
        await apiClient.delete(`${MEMBERS_ENDPOINT}/${memberId}`, {
          fallbackErrorMessage: 'تعذر حذف المستعير.',
        });

        setMembers((prev) => prev.filter((member) => member.id !== memberId));
        setError(null);
        onMutated?.();
      } catch (err) {
        throw wrapApiError(err, 'حدث خطأ غير متوقع أثناء حذف المستعير.');
      }
    },
    [onMutated]
  );

  return {
    members,
    isLoading,
    error,
    reload,
    addMember,
    updateMember,
    deleteMember,
  };
}
