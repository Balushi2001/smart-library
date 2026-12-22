export const VALIDATION_SUMMARY_MESSAGE = 'يرجى تصحيح الأخطاء';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_ALLOWED_RE = /^\+?[0-9\s()-]{8,20}$/;
export const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;
export const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function trimString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isValidIsoDate(value) {
  const clean = trimString(value);
  if (!ISO_DATE_RE.test(clean)) return false;

  const [year, month, day] = clean.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function validateTextLength(
  value,
  label,
  { min = 2, max = 120, required = true } = {}
) {
  const clean = trimString(value);
  if (!clean) {
    return required ? `${label} مطلوب ولا يمكن تركه فارغاً` : null;
  }
  if (clean.length < min) {
    return `${label} يجب أن لا يقل عن ${min} أحرف`;
  }
  if (clean.length > max) {
    return `${label} يجب أن لا يتجاوز ${max} حرفاً`;
  }
  return null;
}

export function validateEmailValue(
  value,
  label = 'البريد الإلكتروني',
  { required = true, max = 160 } = {}
) {
  const clean = trimString(value);
  if (!clean) {
    return required ? `${label} مطلوب ولا يمكن تركه فارغاً` : null;
  }
  if (clean.length > max) {
    return `${label} يجب أن لا يتجاوز ${max} حرفاً`;
  }
  if (!EMAIL_RE.test(clean)) {
    return `صيغة ${label} غير صحيحة`;
  }
  return null;
}

export function validatePhoneValue(
  value,
  label = 'رقم الهاتف',
  { required = false } = {}
) {
  const clean = trimString(value);
  if (!clean) {
    return required ? `${label} مطلوب ولا يمكن تركه فارغاً` : null;
  }

  const digits = clean.replace(/\D/g, '');
  if (!PHONE_ALLOWED_RE.test(clean) || digits.length < 8 || digits.length > 15) {
    return `صيغة ${label} غير صالحة (يجب أن يحتوي على 8 إلى 15 رقماً)`;
  }
  return null;
}

export function validatePositiveIntValue(
  value,
  label,
  { min = 1, max = Number.MAX_SAFE_INTEGER, required = true } = {}
) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return {
      error: required ? `${label} مطلوب` : null,
      value: null,
    };
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return {
      error: `${label} يجب أن يكون رقماً صحيحاً موجباً`,
      value: null,
    };
  }
  if (parsed < min || parsed > max) {
    return {
      error: `${label} يجب أن يكون بين ${min} و ${max}`,
      value: null,
    };
  }
  return { error: null, value: parsed };
}

export function sendValidationError(res, errors, statusCode = 400) {
  return res.status(statusCode).json({
    success: false,
    message: VALIDATION_SUMMARY_MESSAGE,
    errors,
  });
}

export function validateBookInput(body, { validStatuses }) {
  const raw = body ?? {};
  const title = trimString(raw.title);
  const author = trimString(raw.author);
  const category = trimString(raw.category);
  const status = raw.status !== undefined ? trimString(raw.status) : 'متاح';
  const coverImage = trimString(raw.coverImage);

  const errors = {};

  const titleErr = validateTextLength(title, 'عنوان الكتاب', { min: 2, max: 160 });
  if (titleErr) errors.title = titleErr;

  const authorErr = validateTextLength(author, 'اسم المؤلف', { min: 2, max: 120 });
  if (authorErr) errors.author = authorErr;

  const categoryErr = validateTextLength(category, 'التصنيف', { min: 2, max: 80 });
  if (categoryErr) errors.category = categoryErr;

  if (!validStatuses.includes(status)) {
    errors.status = 'قيمة حالة الكتاب غير صالحة (المسموح: متاح، معار)';
  }

  if (coverImage) {
    const isValidCoverUrl =
      coverImage.startsWith('/') ||
      coverImage.startsWith('http://') ||
      coverImage.startsWith('https://');
    if (!isValidCoverUrl || coverImage.length > 500) {
      errors.coverImage = 'رابط صورة الغلاف غير صالح';
    }
  }

  return {
    hasErrors: Object.keys(errors).length > 0,
    errors,
    data: { title, author, category, status, coverImage },
  };
}

export function validateMemberInput(body, { validMembershipTypes, validStatuses }) {
  const raw = body ?? {};
  const name = trimString(raw.name);
  const email = trimString(raw.email).toLowerCase();
  const phone = trimString(raw.phone);
  const membershipType =
    raw.membershipType !== undefined ? trimString(raw.membershipType) : 'عضو قياسي';
  const status = raw.status !== undefined ? trimString(raw.status) : 'نشط';

  const errors = {};

  const nameErr = validateTextLength(name, 'اسم المستعير', { min: 2, max: 120 });
  if (nameErr) errors.name = nameErr;

  const emailErr = validateEmailValue(email, 'البريد الإلكتروني', { required: true });
  if (emailErr) errors.email = emailErr;

  const phoneErr = validatePhoneValue(phone, 'رقم الهاتف', { required: false });
  if (phoneErr) errors.phone = phoneErr;

  if (!validMembershipTypes.includes(membershipType)) {
    errors.membershipType = 'نوع العضوية غير صالح (قياسي، باحث، مميز)';
  }

  if (!validStatuses.includes(status)) {
    errors.status = 'حالة العضوية غير صالحة (نشط، موقوف)';
  }

  return {
    hasErrors: Object.keys(errors).length > 0,
    errors,
    data: { name, email, phone, membershipType, status },
  };
}

export function validateLoanInput(body) {
  const raw = body ?? {};
  const loanDate = trimString(raw.loanDate);
  const dueDate = trimString(raw.dueDate);

  const errors = {};

  const bookCheck = validatePositiveIntValue(raw.bookId, 'الكتاب');
  if (bookCheck.error) errors.bookId = bookCheck.error;

  const memberCheck = validatePositiveIntValue(raw.memberId, 'المستعير');
  if (memberCheck.error) errors.memberId = memberCheck.error;

  if (!loanDate) {
    errors.loanDate = 'تاريخ الإعارة مطلوب';
  } else if (!isValidIsoDate(loanDate)) {
    errors.loanDate = 'صيغة تاريخ الإعارة غير صالحة';
  }

  if (!dueDate) {
    errors.dueDate = 'تاريخ الإرجاع المتوقع مطلوب';
  } else if (!isValidIsoDate(dueDate)) {
    errors.dueDate = 'صيغة تاريخ الإرجاع المتوقع غير صالحة';
  } else if (!errors.loanDate && dueDate < loanDate) {
    errors.dueDate = 'لا يمكن أن يسبق تاريخ الإرجاع تاريخ الإعارة';
  }

  return {
    hasErrors: Object.keys(errors).length > 0,
    errors,
    data: {
      bookId: bookCheck.value,
      memberId: memberCheck.value,
      loanDate,
      dueDate,
    },
  };
}

export function validateSettingsInput(body) {
  const raw = body ?? {};
  const libraryName = trimString(raw.libraryName);
  const libraryEmail = trimString(raw.libraryEmail);
  const libraryPhone = trimString(raw.libraryPhone);

  const errors = {};

  const nameErr = validateTextLength(libraryName, 'اسم المكتبة', { min: 2, max: 120 });
  if (nameErr) errors.libraryName = nameErr;

  const emailErr = validateEmailValue(libraryEmail, 'البريد الإلكتروني الرسمي', {
    required: true,
  });
  if (emailErr) errors.libraryEmail = emailErr;

  const phoneErr = validatePhoneValue(libraryPhone, 'رقم هاتف المكتبة', {
    required: true,
  });
  if (phoneErr) errors.libraryPhone = phoneErr;

  const loanDaysCheck = validatePositiveIntValue(
    raw.defaultLoanDays,
    'مدة الإعارة الافتراضية',
    { min: 1, max: 90 }
  );
  if (loanDaysCheck.error) errors.defaultLoanDays = loanDaysCheck.error;

  const maxBooksCheck = validatePositiveIntValue(
    raw.maxBooksPerMember,
    'الحد الأقصى للكتب لكل مستعير',
    { min: 1, max: 20 }
  );
  if (maxBooksCheck.error) errors.maxBooksPerMember = maxBooksCheck.error;

  return {
    hasErrors: Object.keys(errors).length > 0,
    errors,
    data: {
      libraryName,
      libraryEmail,
      libraryPhone,
      defaultLoanDays: loanDaysCheck.value,
      maxBooksPerMember: maxBooksCheck.value,
      allowOverdueBorrowing: Boolean(raw.allowOverdueBorrowing),
      maintenanceMode: Boolean(raw.maintenanceMode),
    },
  };
}

export function validateUsernameValue(value) {
  const clean = trimString(value);
  if (!clean) {
    return 'اسم المستخدم مطلوب ولا يمكن تركه فارغاً';
  }
  if (clean.length < 3 || clean.length > 30) {
    return 'اسم المستخدم يجب أن يكون بين 3 و 30 حرفاً';
  }
  if (!USERNAME_RE.test(clean)) {
    return 'اسم المستخدم يقبل أحرفاً إنجليزية وأرقاماً و(. _ -) فقط بدون مسافات';
  }
  return null;
}

export function validatePasswordValue(value, label = 'كلمة المرور') {
  const clean = typeof value === 'string' ? value : '';
  if (!clean.trim()) {
    return `${label} مطلوبة ولا يمكن تركها فارغة`;
  }
  if (clean.length < 6) {
    return `${label} يجب أن لا تقل عن 6 أحرف`;
  }
  if (clean.length > 72) {
    return `${label} يجب أن لا تتجاوز 72 حرفاً`;
  }
  return null;
}

export function validateUserInput(
  body,
  { validRoles, requirePassword = true } = {}
) {
  const raw = body ?? {};
  const full_name = trimString(raw.full_name);
  const username = trimString(raw.username);
  const password = typeof raw.password === 'string' ? raw.password : '';
  const role = trimString(raw.role || 'staff');

  const errors = {};

  const fullNameErr = validateTextLength(full_name, 'الاسم الكامل', { min: 2, max: 100 });
  if (fullNameErr) errors.full_name = fullNameErr;

  const usernameErr = validateUsernameValue(username);
  if (usernameErr) errors.username = usernameErr;

  if (requirePassword) {
    const passErr = validatePasswordValue(password, 'كلمة المرور');
    if (passErr) errors.password = passErr;
  }

  if (Array.isArray(validRoles) && !validRoles.includes(role)) {
    errors.role = 'الدور الوظيفي المختار غير صالح';
  }

  return {
    hasErrors: Object.keys(errors).length > 0,
    errors,
    data: { full_name, username, password, role },
  };
}
