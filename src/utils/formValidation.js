const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_ALLOWED_RE = /^\+?[0-9\s()-]{8,20}$/;
const USERNAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const msg = (isEn, ar, en) => (isEn ? en : ar);

export function isValidIsoDate(value) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!ISO_DATE_RE.test(clean)) return false;

  const [year, month, day] = clean.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function validateTextBounds(
  value,
  { min = 2, max = 120, required = true, isEn = false, arLabel, enLabel }
) {
  const clean = typeof value === 'string' ? value.trim() : '';
  const label = isEn ? enLabel : arLabel;
  if (!clean) {
    return required ? msg(isEn, `${label} مطلوب`, `${label} is required`) : '';
  }
  if (clean.length < min) {
    return msg(
      isEn,
      `${label} يجب أن لا يقل عن ${min} أحرف`,
      `${label} must be at least ${min} characters`
    );
  }
  if (clean.length > max) {
    return msg(
      isEn,
      `${label} يجب أن لا يتجاوز ${max} حرفاً`,
      `${label} cannot exceed ${max} characters`
    );
  }
  return '';
}

export function validateEmailField(value, { isEn = false, required = true } = {}) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean) {
    return required
      ? msg(isEn, 'البريد الإلكتروني مطلوب', 'Email address is required')
      : '';
  }
  if (clean.length > 160 || !EMAIL_RE.test(clean)) {
    return msg(isEn, 'صيغة البريد الإلكتروني غير صحيحة', 'Invalid email address format');
  }
  return '';
}

export function validatePhoneField(value, { isEn = false, required = false } = {}) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean) {
    return required ? msg(isEn, 'رقم الهاتف مطلوب', 'Phone number is required') : '';
  }
  const digits = clean.replace(/\D/g, '');
  if (!PHONE_ALLOWED_RE.test(clean) || digits.length < 8 || digits.length > 15) {
    return msg(
      isEn,
      'صيغة رقم الهاتف غير صالحة (8 إلى 15 رقماً)',
      'Invalid phone number (8 to 15 digits)'
    );
  }
  return '';
}

export function validatePositiveIntField(
  value,
  { min = 1, max = Number.MAX_SAFE_INTEGER, isEn = false, arLabel, enLabel }
) {
  const raw = value === undefined || value === null ? '' : String(value).trim();
  const label = isEn ? enLabel : arLabel;
  if (!raw) {
    return msg(isEn, `${label} مطلوب`, `${label} is required`);
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return msg(
      isEn,
      `${label} يجب أن يكون رقماً صحيحاً موجباً`,
      `${label} must be a positive whole number`
    );
  }
  if (parsed < min || parsed > max) {
    return msg(
      isEn,
      `${label} يجب أن يكون بين ${min} و ${max}`,
      `${label} must be between ${min} and ${max}`
    );
  }
  return '';
}

export function validateUsernameField(value, { isEn = false } = {}) {
  const clean = typeof value === 'string' ? value.trim() : '';
  if (!clean) {
    return msg(isEn, 'اسم المستخدم مطلوب', 'Username is required');
  }
  if (clean.length < 3 || clean.length > 30) {
    return msg(
      isEn,
      'اسم المستخدم يجب أن يكون بين 3 و 30 حرفاً',
      'Username must be between 3 and 30 characters'
    );
  }
  if (!USERNAME_RE.test(clean)) {
    return msg(
      isEn,
      'يقبل أحرفاً إنجليزية وأرقاماً و(. _ -) فقط بدون مسافات',
      'Only English letters, digits, and (. _ -) allowed without spaces'
    );
  }
  return '';
}

export function validatePasswordField(
  value,
  { isEn = false, min = 6, max = 72, required = true, arLabel = 'كلمة المرور', enLabel = 'Password' } = {}
) {
  const clean = typeof value === 'string' ? value : '';
  const label = isEn ? enLabel : arLabel;
  if (!clean.trim()) {
    return required ? msg(isEn, `${label} مطلوبة`, `${label} is required`) : '';
  }
  if (clean.length < min) {
    return msg(
      isEn,
      `${label} يجب أن لا تقل عن ${min} أحرف`,
      `${label} must be at least ${min} characters`
    );
  }
  if (clean.length > max) {
    return msg(
      isEn,
      `${label} يجب أن لا تتجاوز ${max} حرفاً`,
      `${label} cannot exceed ${max} characters`
    );
  }
  return '';
}

export function validateBookForm(form, isEn = false) {
  const errors = {};
  const title = validateTextBounds(form.title, {
    min: 2,
    max: 160,
    isEn,
    arLabel: 'عنوان الكتاب',
    enLabel: 'Book title',
  });
  if (title) errors.title = title;

  const author = validateTextBounds(form.author, {
    min: 2,
    max: 120,
    isEn,
    arLabel: 'اسم المؤلف',
    enLabel: 'Author name',
  });
  if (author) errors.author = author;

  const category = validateTextBounds(form.category, {
    min: 2,
    max: 80,
    isEn,
    arLabel: 'التصنيف',
    enLabel: 'Category',
  });
  if (category) errors.category = category;

  if (!['متاح', 'معار'].includes(form.status)) {
    errors.status = msg(isEn, 'حالة الكتاب غير صالحة', 'Invalid book status');
  }

  return errors;
}

export function validateMemberForm(form, isEn = false) {
  const errors = {};
  const name = validateTextBounds(form.name, {
    min: 2,
    max: 120,
    isEn,
    arLabel: 'اسم المستعير',
    enLabel: 'Member name',
  });
  if (name) errors.name = name;

  const email = validateEmailField(form.email, { isEn, required: true });
  if (email) errors.email = email;

  const phone = validatePhoneField(form.phone, { isEn, required: false });
  if (phone) errors.phone = phone;

  if (!['عضو قياسي', 'عضو باحث', 'عضو مميز'].includes(form.membershipType)) {
    errors.membershipType = msg(isEn, 'نوع العضوية غير صالح', 'Invalid membership type');
  }

  if (!['نشط', 'متأخر', 'موقوف'].includes(form.status)) {
    errors.status = msg(isEn, 'حالة العضوية غير صالحة', 'Invalid member status');
  }

  return errors;
}

export function validateLoanForm(form, isEn = false) {
  const errors = {};
  const bookErr = validatePositiveIntField(form.bookId, {
    isEn,
    arLabel: 'الكتاب',
    enLabel: 'Book',
  });
  if (bookErr) errors.bookId = bookErr;

  const memberErr = validatePositiveIntField(form.memberId, {
    isEn,
    arLabel: 'المستعير',
    enLabel: 'Member',
  });
  if (memberErr) errors.memberId = memberErr;

  const cleanLoanDate = typeof form.loanDate === 'string' ? form.loanDate.trim() : '';
  const cleanDueDate = typeof form.dueDate === 'string' ? form.dueDate.trim() : '';

  if (!cleanLoanDate) {
    errors.loanDate = msg(isEn, 'تاريخ الإعارة مطلوب', 'Loan date is required');
  } else if (!isValidIsoDate(cleanLoanDate)) {
    errors.loanDate = msg(isEn, 'صيغة تاريخ الإعارة غير صالحة', 'Invalid loan date');
  }

  if (!cleanDueDate) {
    errors.dueDate = msg(isEn, 'تاريخ الإرجاع المتوقع مطلوب', 'Due date is required');
  } else if (!isValidIsoDate(cleanDueDate)) {
    errors.dueDate = msg(isEn, 'صيغة تاريخ الإرجاع غير صالحة', 'Invalid due date');
  } else if (!errors.loanDate && cleanDueDate < cleanLoanDate) {
    errors.dueDate = msg(
      isEn,
      'لا يمكن أن يسبق تاريخ الإرجاع تاريخ الإعارة',
      'Due date cannot be before loan date'
    );
  }

  return errors;
}

export function validateSettingsForm(form, isEn = false) {
  const errors = {};
  const libraryName = validateTextBounds(form.libraryName, {
    min: 2,
    max: 120,
    isEn,
    arLabel: 'اسم المكتبة',
    enLabel: 'Library name',
  });
  if (libraryName) errors.libraryName = libraryName;

  const libraryEmail = validateEmailField(form.libraryEmail, { isEn, required: true });
  if (libraryEmail) errors.libraryEmail = libraryEmail;

  const libraryPhone = validatePhoneField(form.libraryPhone, { isEn, required: true });
  if (libraryPhone) errors.libraryPhone = libraryPhone;

  const defaultLoanDays = validatePositiveIntField(form.defaultLoanDays, {
    min: 1,
    max: 90,
    isEn,
    arLabel: 'مدة الإعارة الافتراضية',
    enLabel: 'Default loan duration',
  });
  if (defaultLoanDays) errors.defaultLoanDays = defaultLoanDays;

  const maxBooksPerMember = validatePositiveIntField(form.maxBooksPerMember, {
    min: 1,
    max: 20,
    isEn,
    arLabel: 'الحد الأقصى للكتب',
    enLabel: 'Max books per member',
  });
  if (maxBooksPerMember) errors.maxBooksPerMember = maxBooksPerMember;

  return errors;
}

export function validateUserForm(form, { isEdit = false, isEn = false } = {}) {
  const errors = {};
  const fullName = validateTextBounds(form.full_name, {
    min: 2,
    max: 100,
    isEn,
    arLabel: 'الاسم الكامل',
    enLabel: 'Full name',
  });
  if (fullName) errors.full_name = fullName;

  const username = validateUsernameField(form.username, { isEn });
  if (username) errors.username = username;

  if (!isEdit) {
    const password = validatePasswordField(form.password, { isEn, required: true });
    if (password) errors.password = password;
  }

  if (!['super_admin', 'admin', 'staff', 'viewer'].includes(form.role)) {
    errors.role = msg(isEn, 'الدور الوظيفي غير صالح', 'Invalid role selected');
  }

  return errors;
}

export function validateChangePasswordForm(form, isEn = false) {
  const errors = {};
  const newPassErr = validatePasswordField(form.newPassword, {
    isEn,
    required: true,
    arLabel: 'كلمة المرور الجديدة',
    enLabel: 'New password',
  });
  if (newPassErr) errors.newPassword = newPassErr;

  if (!form.confirmPassword) {
    errors.confirmPassword = msg(
      isEn,
      'يرجى تأكيد كلمة المرور الجديدة',
      'Please confirm the new password'
    );
  } else if (form.newPassword !== form.confirmPassword) {
    errors.confirmPassword = msg(
      isEn,
      'كلمتا المرور غير متطابقتين',
      'Passwords do not match'
    );
  }

  return errors;
}

export function validateProfileForm(form, isEn = false) {
  const errors = {};
  const fullName = validateTextBounds(form.full_name, {
    min: 2,
    max: 100,
    isEn,
    arLabel: 'الاسم الكامل',
    enLabel: 'Full name',
  });
  if (fullName) errors.full_name = fullName;

  const username = validateUsernameField(form.username, { isEn });
  if (username) errors.username = username;

  if (form.newPassword) {
    if (!form.currentPassword) {
      errors.currentPassword = msg(
        isEn,
        'يرجى إدخال كلمة المرور الحالية لتأكيد تغيير كلمة المرور',
        'Enter current password to confirm the change'
      );
    }

    const newPassErr = validatePasswordField(form.newPassword, {
      isEn,
      required: true,
      arLabel: 'كلمة المرور الجديدة',
      enLabel: 'New password',
    });
    if (newPassErr) errors.newPassword = newPassErr;

    if (form.newPassword !== form.confirmNewPassword) {
      errors.confirmNewPassword = msg(
        isEn,
        'كلمتا المرور الجديدتان غير متطابقتين',
        'New passwords do not match'
      );
    }
  }

  return errors;
}
