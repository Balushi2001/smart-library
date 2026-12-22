import { useMemo, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from './Icons';
import { StatsGrid } from './StatsGrid';

const PERIOD_IDS = ['all', '30d', '90d'];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  return `"${str.replaceAll('"', '""')}"`;
}

function exportReportToCsv(report, t, isEn) {
  const statusRows = (report.statusDistribution || []).map((item) => [
    t.bookStatus[item.status] || item.status,
    item.count,
    `${item.percent}%`,
  ]);

  const activityRows = (report.dailyActivity || []).map((item) => [
    item.date,
    item.booksAdded,
    item.loansCount,
    item.returnedCount,
    item.total,
  ]);

  const rows = [
    [isEn ? 'Metric' : 'المؤشر', isEn ? 'Value' : 'القيمة'],
    [
      isEn ? 'Total Books' : 'إجمالي الكتب',
      report.summary.totalBooks,
    ],
    [
      isEn ? 'Total Loans' : 'إجمالي الإعارات',
      report.summary.totalLoans,
    ],
    [
      isEn ? 'Total Members' : 'إجمالي المستعيرين',
      report.summary.totalMembers,
    ],
    [],
    [
      isEn ? 'Status' : 'الحالة',
      isEn ? 'Count' : 'العدد',
      isEn ? 'Percentage' : 'النسبة',
    ],
    ...statusRows,
    [],
    t.reports.csvCatHeader,
    ...report.categories.map((item) => [
      item.category,
      item.totalCount,
      item.availableCount,
      item.borrowedCount,
      `${item.percent}%`,
    ]),
    [],
    [
      isEn ? 'Date' : 'التاريخ',
      isEn ? 'Books Added' : 'كتب مضافة',
      isEn ? 'Loans Created' : 'إعارات مسجلة',
      isEn ? 'Books Returned' : 'كتب مرتجعة',
      isEn ? 'Total Activity' : 'إجمالي الحركة',
    ],
    ...activityRows,
    [],
    t.reports.csvBooksHeader,
    ...report.topBooks.map((book) => [
      book.title,
      book.author,
      book.category,
      t.bookStatus[book.status] || book.status,
      book.loanCount,
    ]),
  ];

  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const fileDate = (report.generatedAt || '').slice(0, 10) || 'report';
  link.download = `smart-library-report-${fileDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsSection({
  report,
  period,
  dateFrom = '',
  dateTo = '',
  onPeriodChange,
  onApplyDateRange,
  onResetDateRange,
  libraryName = 'نظام المكتبة الذكية',
  isLoading,
  error,
  onRetry,
}) {
  const { language, t } = useLanguage();
  const isEn = language === 'en';
  const [draftFrom, setDraftFrom] = useState(dateFrom);
  const [draftTo, setDraftTo] = useState(dateTo);
  const [dateError, setDateError] = useState('');

  const handleApplyDates = (event) => {
    event.preventDefault();
    if (draftFrom && draftTo && draftFrom > draftTo) {
      setDateError(
        isEn
          ? 'End date must be on or after start date.'
          : 'تاريخ النهاية يجب أن يكون مساوياً أو بعد تاريخ البداية.'
      );
      return;
    }
    setDateError('');
    onApplyDateRange?.({ from: draftFrom, to: draftTo });
  };

  const handleResetDates = () => {
    setDraftFrom('');
    setDraftTo('');
    setDateError('');
    onResetDateRange?.();
  };

  const statusChartMetrics = useMemo(() => {
    const dist = report?.statusDistribution || [];
    const available =
      dist.find((item) => item.status === 'متاح')?.percent ??
      (report?.summary?.totalBooks
        ? Math.round(
            (report.summary.availableBooks / report.summary.totalBooks) * 100
          )
        : 0);
    const borrowed = Math.max(0, 100 - available);
    return { available, borrowed, dist };
  }, [report]);

  const activityChartMeta = useMemo(() => {
    const list = report?.dailyActivity || [];
    const maxTotal = list.reduce((max, item) => Math.max(max, item.total), 0);
    const totalEvents = list.reduce((acc, item) => acc + item.total, 0);
    return { list, maxTotal: Math.max(1, maxTotal), totalEvents };
  }, [report]);

  const formattedGeneratedAt = useMemo(() => {
    if (!report?.generatedAt) return '';
    const parsed = new Date(report.generatedAt);
    if (Number.isNaN(parsed.getTime())) return report.generatedAt;
    return parsed.toLocaleString(isEn ? 'en-US' : 'ar-SA', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }, [report, isEn]);

  const kpiStats = useMemo(() => {
    if (isLoading || !report) {
      return [
        {
          id: 'rep-books',
          title: t.reports.kpiBooks,
          value: isLoading ? '...' : '-',
          note: t.dashboardStats.readingDb,
          tone: 'primary',
          icon: 'books',
        },
        {
          id: 'rep-util',
          title: t.reports.kpiUtil,
          value: isLoading ? '...' : '-',
          note: t.reports.kpiUtilDesc,
          tone: 'info',
          icon: 'reports',
        },
        {
          id: 'rep-loans',
          title: t.reports.kpiLoans,
          value: isLoading ? '...' : '-',
          note: t.reports.kpiLoansDesc,
          tone: 'success',
          icon: 'loans',
        },
        {
          id: 'rep-overdue',
          title: t.reports.kpiOverdue,
          value: isLoading ? '...' : '-',
          note: t.reports.kpiOverdueDesc,
          tone: 'warning',
          icon: 'clock',
        },
      ];
    }

    const { summary } = report;
    return [
      {
        id: 'rep-books',
        title: t.reports.kpiBooks,
        value: summary.totalBooks,
        note: t.reports.kpiBooksNote(
          summary.availableBooks,
          summary.borrowedBooks
        ),
        tone: 'primary',
        icon: 'books',
      },
      {
        id: 'rep-util',
        title: t.reports.kpiUtil,
        value: `${summary.utilizationRate}%`,
        note: t.reports.kpiUtilNote(summary.borrowedBooks, summary.totalBooks),
        tone: 'info',
        icon: 'reports',
      },
      {
        id: 'rep-loans',
        title: t.reports.kpiLoans,
        value: summary.totalLoans,
        note: t.reports.kpiLoansNote(
          summary.returnRate,
          summary.returnedLoans
        ),
        tone: 'success',
        icon: 'loans',
      },
      {
        id: 'rep-overdue',
        title: t.reports.kpiOverdue,
        value: summary.overdueLoans,
        note:
          summary.overdueLoans > 0
            ? t.reports.kpiOverdueSome
            : t.reports.kpiOverdueNone,
        tone: 'warning',
        icon: 'clock',
      },
    ];
  }, [report, isLoading, t.reports, t.dashboardStats]);

  if (error && !report) {
    return (
      <section className="panel" aria-label={t.reports.sectionAria}>
        <div className="panel-state panel-state--error" role="alert">
          <p className="panel-state__title">{t.reports.errorTitle}</p>
          <p className="panel-state__desc">{error}</p>
          <button
            type="button"
            className="btn-primary btn-with-icon"
            onClick={onRetry}
          >
            <Icon name="refresh" className="btn-action__icon" />
            <span>{t.common.retry}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="reports-layout">
      {/* ترويسة رسمية تظهر عند الطباعة / حفظ PDF فقط */}
      <div className="print-report-header">
        <div className="print-report-header__brand">
          <h1 className="print-report-header__title">{libraryName}</h1>
          <p className="print-report-header__subtitle">
            {isEn
              ? 'Official System Summary & Analytics Report'
              : 'التقرير التحليلي الرسمي لملخص بيانات النظام'}
          </p>
        </div>
        <div className="print-report-header__meta">
          <span>
            {isEn ? 'Extracted:' : 'تاريخ الاستخراج:'} {formattedGeneratedAt}
          </span>
          <span>
            {isEn ? 'Date Range:' : 'نطاق التاريخ:'}{' '}
            {dateFrom || dateTo
              ? `${dateFrom || '...'} → ${dateTo || '...'}`
              : t.reports.periods[period]}
          </span>
        </div>
      </div>

      <section
        className="panel reports-toolbar-panel no-print"
        aria-labelledby="reports-heading"
      >
        <div className="panel__header">
          <div>
            <h2 id="reports-heading" className="panel__title">
              {t.reports.heading}
            </h2>
            <p className="panel__subtitle">
              {report
                ? t.reports.liveSubtitle(
                    report.summary.activeMembers,
                    report.summary.totalMembers
                  )
                : t.reports.loadingSubtitle}
            </p>
          </div>

          <div className="panel__actions no-print">
            <div
              className="filter-pills"
              role="group"
              aria-label={t.reports.periodAria}
            >
              {PERIOD_IDS.map((periodId) => (
                <button
                  key={periodId}
                  type="button"
                  disabled={isLoading}
                  className={`filter-pill ${
                    period === periodId && !dateFrom && !dateTo
                      ? 'filter-pill--active'
                      : ''
                  }`}
                  onClick={() => {
                    setDraftFrom('');
                    setDraftTo('');
                    setDateError('');
                    onPeriodChange(periodId);
                  }}
                >
                  {t.reports.periods[periodId]}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-icon-tool"
              onClick={onRetry}
              disabled={isLoading}
              data-tooltip={t.common.refresh}
              aria-label={t.common.refresh}
            >
              <Icon
                name="refresh"
                className={`btn-icon-svg ${isLoading ? 'icon-spin' : ''}`}
              />
            </button>

            <button
              type="button"
              className="btn-secondary btn-with-icon"
              onClick={() => report && exportReportToCsv(report, t, isEn)}
              disabled={isLoading || !report}
              aria-label={t.reports.exportCsv}
            >
              <Icon name="download" className="btn-action__icon" />
              <span>{isEn ? 'Export Excel / CSV' : 'تصدير Excel / CSV'}</span>
            </button>

            <button
              type="button"
              className="btn-primary btn-with-icon"
              onClick={() => window.print()}
              disabled={isLoading || !report}
              aria-label={t.reports.print}
            >
              <Icon name="printer" className="btn-action__icon" />
              <span>{isEn ? 'Print / Save PDF' : 'طباعة / حفظ PDF'}</span>
            </button>
          </div>
        </div>

        <form className="reports-date-filters no-print" onSubmit={handleApplyDates}>
          <div className="reports-date-filters__field">
            <label htmlFor="report-date-from" className="form-field__label">
              {isEn ? 'From Date' : 'من تاريخ'}
            </label>
            <input
              id="report-date-from"
              type="date"
              value={draftFrom}
              onChange={(e) => {
                setDraftFrom(e.target.value);
                if (dateError) setDateError('');
              }}
              className="form-field__control"
              disabled={isLoading}
            />
          </div>

          <div className="reports-date-filters__field">
            <label htmlFor="report-date-to" className="form-field__label">
              {isEn ? 'To Date' : 'إلى تاريخ'}
            </label>
            <input
              id="report-date-to"
              type="date"
              value={draftTo}
              onChange={(e) => {
                setDraftTo(e.target.value);
                if (dateError) setDateError('');
              }}
              className="form-field__control"
              disabled={isLoading}
            />
          </div>

          <div className="reports-date-filters__actions">
            <button
              type="submit"
              className="btn-primary"
              disabled={isLoading}
            >
              {isEn ? 'Apply' : 'تطبيق'}
            </button>
            {(draftFrom || draftTo || dateFrom || dateTo) && (
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetDates}
                disabled={isLoading}
              >
                {isEn ? 'Reset' : 'إعادة تعيين'}
              </button>
            )}
          </div>

          {dateError && (
            <span className="field-error reports-date-filters__error" role="alert">
              {dateError}
            </span>
          )}
        </form>
      </section>

      <StatsGrid stats={kpiStats} />

      {!isLoading && report && (
        <div className="reports-grid">
          <section className="panel" aria-labelledby="status-donut-heading">
            <div className="panel__header">
              <div>
                <h3 id="status-donut-heading" className="panel__title">
                  {isEn ? 'Distribution by Status' : 'التوزيع حسب الحالة'}
                </h3>
                <p className="panel__subtitle">
                  {isEn
                    ? 'Live share of available vs borrowed records'
                    : 'نسبة الكتب المتاحة مقابل المعارة في القاعدة'}
                </p>
              </div>
            </div>

            <div className="donut-chart-card">
              <div
                className="donut-chart"
                style={{
                  background: `conic-gradient(#10b981 0% ${statusChartMetrics.available}%, #9E6752 ${statusChartMetrics.available}% 100%)`,
                }}
                aria-hidden="true"
              >
                <div className="donut-chart__hole">
                  <strong>{report.summary.totalBooks}</strong>
                  <span>{isEn ? 'Books' : 'إجمالي الكتب'}</span>
                </div>
              </div>

              <div className="donut-chart__legend">
                {statusChartMetrics.dist.length > 0 ? (
                  statusChartMetrics.dist.map((item) => (
                    <div key={item.status} className="donut-legend-item">
                      <span
                        className={`donut-legend-item__dot ${
                          item.status === 'متاح'
                            ? 'donut-legend-item__dot--available'
                            : 'donut-legend-item__dot--borrowed'
                        }`}
                      />
                      <span className="donut-legend-item__label">
                        {t.bookStatus[item.status] || item.status}
                      </span>
                      <strong className="donut-legend-item__value">
                        {item.count} ({item.percent}%)
                      </strong>
                    </div>
                  ))
                ) : (
                  <p className="panel__subtitle">{t.reports.noBooksData}</p>
                )}
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="activity-30d-heading">
            <div className="panel__header">
              <div>
                <h3 id="activity-30d-heading" className="panel__title">
                  {isEn
                    ? 'Last 30 Days Activity'
                    : 'حركة آخر 30 يوماً حسب التاريخ'}
                </h3>
                <p className="panel__subtitle">
                  {isEn
                    ? `Total recorded movements: ${activityChartMeta.totalEvents}`
                    : `إجمالي الحركات المسجلة في الفترة: ${activityChartMeta.totalEvents}`}
                </p>
              </div>
            </div>

            {activityChartMeta.list.length > 0 ? (
              <div className="activity-bar-chart" role="img" aria-label={isEn ? '30 days activity bar chart' : 'رسم بياني لحركة آخر 30 يوماً'}>
                {activityChartMeta.list.map((day) => {
                  const heightPercent =
                    day.total > 0
                      ? Math.max(12, Math.round((day.total / activityChartMeta.maxTotal) * 100))
                      : 4;
                  return (
                    <div
                      key={day.date}
                      className="activity-bar-col"
                      title={`${day.date}: ${day.total} (${isEn ? 'Books' : 'كتب'}: ${day.booksAdded}, ${isEn ? 'Loans' : 'إعارات'}: ${day.loansCount})`}
                    >
                      <div className="activity-bar-track">
                        <div
                          className={`activity-bar-fill ${day.total === 0 ? 'activity-bar-fill--empty' : ''}`}
                          style={{ height: `${heightPercent}%` }}
                        />
                      </div>
                      <span className="activity-bar-label">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="panel-state">
                <p className="panel-state__desc">{t.reports.noBooksData}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {isLoading && !report ? (
        <section className="panel">
          <div className="panel-state" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <p className="panel-state__title">{t.reports.loadingTitle}</p>
            <p className="panel-state__desc">{t.reports.loadingDesc}</p>
          </div>
        </section>
      ) : (
        report && (
          <>
            <div className="reports-grid">
              <section
                className="panel"
                aria-labelledby="categories-report-heading"
              >
                <div className="panel__header">
                  <div>
                    <h3 id="categories-report-heading" className="panel__title">
                      {t.reports.categoriesTitle}
                    </h3>
                    <p className="panel__subtitle">
                      {t.reports.categoriesSubtitle}
                    </p>
                  </div>
                </div>

                {report.categories.length > 0 ? (
                  <div className="progress-list">
                    {report.categories.map((item) => (
                      <div key={item.category} className="progress-item">
                        <div className="progress-item__row">
                          <span className="progress-item__label">
                            {item.category}
                          </span>
                          <span className="progress-item__value">
                            {t.reports.categoryLine(
                              item.totalCount,
                              item.availableCount,
                              item.borrowedCount,
                              item.percent
                            )}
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
                ) : (
                  <div className="panel-state">
                    <p className="panel-state__desc">
                      {t.reports.noCategories}
                    </p>
                  </div>
                )}
              </section>

              <section className="panel" aria-labelledby="loans-summary-heading">
                <div className="panel__header">
                  <div>
                    <h3 id="loans-summary-heading" className="panel__title">
                      {t.reports.loansSummaryTitle}
                    </h3>
                    <p className="panel__subtitle">
                      {t.reports.loansSummarySubtitle}
                    </p>
                  </div>
                </div>

                <div className="report-breakdown">
                  <div className="breakdown-group">
                    <h4 className="breakdown-group__title">
                      {t.reports.loansStatusGroup}
                    </h4>
                    <div className="breakdown-pills">
                      <div className="breakdown-stat">
                        <span className="breakdown-stat__label">
                          {t.reports.ongoing}
                        </span>
                        <strong className="breakdown-stat__value breakdown-stat__value--info">
                          {report.summary.activeLoans}
                        </strong>
                      </div>
                      <div className="breakdown-stat">
                        <span className="breakdown-stat__label">
                          {t.reports.overdue}
                        </span>
                        <strong className="breakdown-stat__value breakdown-stat__value--danger">
                          {report.summary.overdueLoans}
                        </strong>
                      </div>
                      <div className="breakdown-stat">
                        <span className="breakdown-stat__label">
                          {t.reports.returned}
                        </span>
                        <strong className="breakdown-stat__value breakdown-stat__value--success">
                          {report.summary.returnedLoans}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="breakdown-group">
                    <h4 className="breakdown-group__title">
                      {t.reports.membersDistGroup}
                    </h4>
                    {report.membershipBreakdown.length > 0 ? (
                      <div className="membership-bars">
                        {report.membershipBreakdown.map((tier) => (
                          <div
                            key={tier.membershipType}
                            className="membership-row"
                          >
                            <span className="category-chip">
                              {t.membershipType[tier.membershipType] ||
                                tier.membershipType}
                            </span>
                            <strong className="membership-row__count">
                              {t.reports.memberCount(tier.count)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="panel__subtitle">{t.reports.noMembers}</p>
                    )}
                  </div>
                </div>
              </section>
            </div>

            <div className="reports-grid">
              <section className="panel" aria-labelledby="top-books-heading">
                <div className="panel__header">
                  <div>
                    <h3 id="top-books-heading" className="panel__title">
                      {t.reports.topBooksTitle}
                    </h3>
                    <p className="panel__subtitle">
                      {t.reports.topBooksSubtitle}
                    </p>
                  </div>
                </div>

                <div className="table-wrapper">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th scope="col">{t.books.colBook}</th>
                        <th scope="col">{t.books.colCategory}</th>
                        <th scope="col">{t.common.status}</th>
                        <th scope="col">{t.reports.colLoanCount}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.topBooks.length > 0 ? (
                        report.topBooks.map((book) => (
                          <tr key={book.id}>
                            <td>
                              <div className="cell-stack">
                                <span className="data-table__book-title">
                                  {book.title}
                                </span>
                                <span className="cell-stack__sub">
                                  {book.author}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span className="category-chip">
                                {book.category}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`status-badge ${
                                  book.status === 'متاح'
                                    ? 'status-badge--available'
                                    : 'status-badge--borrowed'
                                }`}
                              >
                                <span
                                  className="status-badge__dot"
                                  aria-hidden="true"
                                />
                                {t.bookStatus[book.status] || book.status}
                              </span>
                            </td>
                            <td className="data-table__book-title">
                              {book.loanCount}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="data-table__empty">
                            <p>{t.reports.noBooksData}</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="panel" aria-labelledby="top-members-heading">
                <div className="panel__header">
                  <div>
                    <h3 id="top-members-heading" className="panel__title">
                      {t.reports.topMembersTitle}
                    </h3>
                    <p className="panel__subtitle">
                      {t.reports.topMembersSubtitle}
                    </p>
                  </div>
                </div>

                <div className="table-wrapper">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th scope="col">{t.reports.colMember}</th>
                        <th scope="col">{t.reports.colMembership}</th>
                        <th scope="col">{t.reports.colActive}</th>
                        <th scope="col">{t.reports.colTotal}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.topMembers.length > 0 ? (
                        report.topMembers.map((member) => (
                          <tr key={member.id}>
                            <td className="data-table__book-title">
                              {member.name}
                            </td>
                            <td>
                              <span className="category-chip">
                                {t.membershipType[member.membershipType] ||
                                  member.membershipType}
                              </span>
                            </td>
                            <td>{member.activeLoans}</td>
                            <td className="data-table__book-title">
                              {member.totalLoans}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="data-table__empty">
                            <p>{t.reports.noMembersData}</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <section className="panel" aria-labelledby="overdue-report-heading">
              <div className="panel__header">
                <div>
                  <h3 id="overdue-report-heading" className="panel__title">
                    {t.reports.overdueTitle}
                  </h3>
                  <p className="panel__subtitle">{t.reports.overdueSubtitle}</p>
                </div>
              </div>

              {report.overdueList.length > 0 ? (
                <div className="table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">{t.loans.colId}</th>
                        <th scope="col">{t.loans.colBook}</th>
                        <th scope="col">{t.loans.colBorrower}</th>
                        <th scope="col">{t.loans.colLoanDate}</th>
                        <th scope="col">{t.loans.colDueDate}</th>
                        <th scope="col">{t.reports.colDelayDays}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.overdueList.map((item) => (
                        <tr key={item.id}>
                          <td className="data-table__index">LN-{item.id}</td>
                          <td className="data-table__book-title">
                            {item.bookTitle}
                          </td>
                          <td>
                            <div className="cell-stack">
                              <span className="cell-stack__primary">
                                {item.borrowerName}
                              </span>
                              {item.borrowerPhone && (
                                <span className="cell-stack__sub" dir="ltr">
                                  {item.borrowerPhone}
                                </span>
                              )}
                            </div>
                          </td>
                          <td>{item.loanDate}</td>
                          <td>{item.dueDate}</td>
                          <td>
                            <span className="status-badge status-badge--overdue">
                              <span
                                className="status-badge__dot"
                                aria-hidden="true"
                              />
                              {t.reports.delayBadge(item.daysOverdue)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="panel-state">
                  <p className="panel-state__title">
                    {t.reports.noOverdueTitle}
                  </p>
                  <p className="panel-state__desc">{t.reports.noOverdueDesc}</p>
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}
