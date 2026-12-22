const HEADER_ALIASES = {
  title: 'title',
  'book title': 'title',
  'اسم الكتاب': 'title',
  'عنوان الكتاب': 'title',
  author: 'author',
  'المؤلف': 'author',
  category: 'category',
  'التصنيف': 'category',
  status: 'status',
  'الحالة': 'status',
  'حالة الكتاب': 'status',
};

export const BOOKS_CSV_TEMPLATE_HEADERS = ['title', 'author', 'category', 'status'];

export function downloadBooksCsvTemplate() {
  const bomAndHeaders = `\uFEFF${BOOKS_CSV_TEMPLATE_HEADERS.join(',')}\r\n`;
  const blob = new Blob([bomAndHeaders], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'smart-library-books-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * تحليل نص CSV متوافق مع الاقتباسات والأسطر المتعددة وإزالة BOM.
 */
export function parseCsvMatrix(rawText) {
  const cleanText = String(rawText || '').replace(/^\uFEFF/, '');
  const matrix = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && ch === ',') {
      row.push(cell.trim());
      cell = '';
      continue;
    }

    if (!inQuotes && (ch === '\r' || ch === '\n')) {
      if (ch === '\r' && next === '\n') {
        i += 1;
      }
      row.push(cell.trim());
      if (row.some((value) => value !== '')) {
        matrix.push(row);
      }
      row = [];
      cell = '';
      continue;
    }

    cell += ch;
  }

  row.push(cell.trim());
  if (row.some((value) => value !== '')) {
    matrix.push(row);
  }

  return matrix;
}

export function parseBooksCsvText(rawText, isEn = false) {
  const matrix = parseCsvMatrix(rawText);
  if (matrix.length === 0) {
    return {
      error: isEn ? 'The selected CSV file is empty.' : 'ملف CSV المختار فارغ.',
      rows: [],
    };
  }

  const rawHeaders = matrix[0];
  const mappedFields = rawHeaders.map((header) => {
    const key = String(header || '').trim().toLowerCase();
    return HEADER_ALIASES[key] || null;
  });

  const hasTitleCol = mappedFields.includes('title');
  const hasAuthorCol = mappedFields.includes('author');
  const hasCategoryCol = mappedFields.includes('category');

  if (!hasTitleCol || !hasAuthorCol || !hasCategoryCol) {
    return {
      error: isEn
        ? 'Missing required CSV columns: title, author, category.'
        : 'ملف CSV لا يحتوي على الأعمدة المطلوبة (title, author, category). استخدم زر «تنزيل نموذج CSV».',
      rows: [],
    };
  }

  const dataRows = matrix.slice(1).map((cells, idx) => {
    const record = {
      rowNumber: idx + 2,
      title: '',
      author: '',
      category: '',
      status: 'متاح',
    };

    mappedFields.forEach((fieldKey, colIdx) => {
      if (!fieldKey) return;
      const val = String(cells[colIdx] ?? '').trim();
      if (fieldKey === 'status' && !val) return;
      record[fieldKey] = val;
    });

    return record;
  });

  if (dataRows.length === 0) {
    return {
      error: isEn
        ? 'The CSV file contains headers only and no data rows.'
        : 'ملف CSV يحتوي على العناوين فقط ولا توجد صفوف بيانات للاستيراد.',
      rows: [],
    };
  }

  return {
    error: '',
    rows: dataRows,
  };
}
