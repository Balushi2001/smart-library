import {
  CATEGORY_DISTRIBUTION,
  SAMPLE_BORROWERS,
  SAMPLE_LOANS,
} from '../data/mockData';

export function BorrowersSection() {
  return (
    <section className="panel" aria-labelledby="borrowers-heading">
      <div className="panel__header">
        <div>
          <h2 id="borrowers-heading" className="panel__title">
            قائمة المستعيرين
          </h2>
          <p className="panel__subtitle">
            بيانات تجريبية لأعضاء المكتبة النشطين
          </p>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">الرمز</th>
              <th scope="col">اسم المستعير</th>
              <th scope="col">نوع العضوية</th>
              <th scope="col">الإعارات النشطة</th>
              <th scope="col">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_BORROWERS.map((borrower) => (
              <tr key={borrower.id}>
                <td className="data-table__index">{borrower.id}</td>
                <td className="data-table__book-title">{borrower.name}</td>
                <td>
                  <span className="category-chip">{borrower.membership}</span>
                </td>
                <td>{borrower.activeLoans}</td>
                <td>
                  <span
                    className={`status-badge ${
                      borrower.status === 'نشط'
                        ? 'status-badge--available'
                        : 'status-badge--borrowed'
                    }`}
                  >
                    <span className="status-badge__dot" aria-hidden="true" />
                    {borrower.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function LoansSection() {
  return (
    <section className="panel" aria-labelledby="loans-heading">
      <div className="panel__header">
        <div>
          <h2 id="loans-heading" className="panel__title">
            سجل عمليات الإعارة
          </h2>
          <p className="panel__subtitle">
            أحدث حركات الإعارة والإرجاع في النظام
          </p>
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">رقم العملية</th>
              <th scope="col">اسم الكتاب</th>
              <th scope="col">المستعير</th>
              <th scope="col">تاريخ الإعارة</th>
              <th scope="col">تاريخ الاستحقاق</th>
              <th scope="col">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_LOANS.map((loan) => (
              <tr key={loan.id}>
                <td className="data-table__index">{loan.id}</td>
                <td className="data-table__book-title">{loan.bookTitle}</td>
                <td>{loan.borrower}</td>
                <td>{loan.loanDate}</td>
                <td>{loan.dueDate}</td>
                <td>
                  <span
                    className={`status-badge ${
                      loan.status === 'مرتجعة'
                        ? 'status-badge--available'
                        : 'status-badge--borrowed'
                    }`}
                  >
                    <span className="status-badge__dot" aria-hidden="true" />
                    {loan.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ReportsSection() {
  return (
    <section className="panel" aria-labelledby="reports-heading">
      <div className="panel__header">
        <div>
          <h2 id="reports-heading" className="panel__title">
            ملخص توزيع الكتب حسب التصنيف
          </h2>
          <p className="panel__subtitle">
            توزيع تقريبي للمقتنيات المكتبية (بيانات تجريبية)
          </p>
        </div>
      </div>

      <div className="progress-list">
        {CATEGORY_DISTRIBUTION.map((item) => (
          <div key={item.name} className="progress-item">
            <div className="progress-item__row">
              <span className="progress-item__label">{item.name}</span>
              <span className="progress-item__value">
                {item.count} كتاباً ({item.percent}%)
              </span>
            </div>
            <div className="progress-track" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: `${item.percent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function SettingsSection() {
  return (
    <section className="panel" aria-labelledby="settings-heading">
      <div className="panel__header">
        <div>
          <h2 id="settings-heading" className="panel__title">
            إعدادات المكتبة الأساسية
          </h2>
          <p className="panel__subtitle">
            إعدادات واجهة أولية تجريبية قابلة للربط بالخادم لاحقاً
          </p>
        </div>
      </div>

      <div className="settings-grid">
        <div className="setting-item">
          <span className="setting-item__label">اسم المؤسسة</span>
          <strong className="setting-item__value">المكتبة الذكية المركزية</strong>
        </div>
        <div className="setting-item">
          <span className="setting-item__label">المدة الافتراضية للإعارة</span>
          <strong className="setting-item__value">14 يوماً</strong>
        </div>
        <div className="setting-item">
          <span className="setting-item__label">الحد الأقصى للكتب لكل مستعير</span>
          <strong className="setting-item__value">5 كتب</strong>
        </div>
        <div className="setting-item">
          <span className="setting-item__label">وضع الواجهة</span>
          <strong className="setting-item__value">عربي بالكامل (RTL) - بدون خادم</strong>
        </div>
      </div>
    </section>
  );
}
