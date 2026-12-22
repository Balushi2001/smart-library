import { API_BASE_URL } from '../services/api';

export const DEFAULT_BOOK_COVER = '/covers/cover-default.svg';

export const BOOK_COVER_PRESETS = [
  {
    id: 'default',
    label: 'كلاسيكي',
    url: '/covers/cover-default.svg',
  },
  {
    id: 'history',
    label: 'التاريخ',
    url: '/covers/cover-history.svg',
  },
  {
    id: 'biography',
    label: 'التراجم',
    url: '/covers/cover-biography.svg',
  },
  {
    id: 'literature',
    label: 'الأدب',
    url: '/covers/cover-literature.svg',
  },
  {
    id: 'software',
    label: 'البرمجيات',
    url: '/covers/cover-software.svg',
  },
  {
    id: 'ai',
    label: 'التقنية',
    url: '/covers/cover-ai.svg',
  },
];

export function resolveMediaUrl(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) {
    return '';
  }
  const clean = rawPath.trim();
  if (clean.startsWith('/uploads/')) {
    return `${API_BASE_URL}${clean}`;
  }
  return clean;
}

export function isImageAttachment(rawPath) {
  if (typeof rawPath !== 'string') return false;
  const clean = rawPath.trim().toLowerCase();
  return (
    clean.endsWith('.png') ||
    clean.endsWith('.jpg') ||
    clean.endsWith('.jpeg')
  );
}

export function isPdfAttachment(rawPath) {
  if (typeof rawPath !== 'string') return false;
  return rawPath.trim().toLowerCase().endsWith('.pdf');
}

export function getBookCoverUrl(book) {
  if (isImageAttachment(book?.filePath)) {
    return resolveMediaUrl(book.filePath);
  }
  if (typeof book?.coverImage === 'string' && book.coverImage.trim()) {
    return resolveMediaUrl(book.coverImage);
  }
  return DEFAULT_BOOK_COVER;
}

export function getBookAttachmentUrl(book) {
  if (typeof book?.filePath === 'string' && book.filePath.trim()) {
    return resolveMediaUrl(book.filePath);
  }
  return '';
}

export function getAttachmentFileName(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) return '';
  const parts = rawPath.trim().split('/');
  return parts[parts.length - 1] || rawPath.trim();
}
