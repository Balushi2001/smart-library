import { useCallback, useEffect, useMemo, useState } from 'react';
import { NAV_ITEMS } from './data/mockData';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { useAuth } from './hooks/useAuth';
import { useLanguage } from './hooks/useLanguage';
import { LoginPage } from './pages/LoginPage';
import { UsersManagementPage } from './pages/UsersManagementPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { TrashPage } from './pages/TrashPage';
import { useBooks } from './hooks/useBooks';
import { useLoans } from './hooks/useLoans';
import { useMembers } from './hooks/useMembers';
import { useReports } from './hooks/useReports';
import { useSettings } from './hooks/useSettings';
import { useUsers } from './hooks/useUsers';
import { useNotifications } from './hooks/useNotifications';
import { useAuditLogs } from './hooks/useAuditLogs';
import { useTrashBooks } from './hooks/useTrashBooks';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Icon } from './components/Icons';
import { WelcomeBanner } from './components/WelcomeBanner';
import { StatsGrid } from './components/StatsGrid';
import { BooksTable } from './components/BooksTable';
import { BorrowersSection } from './components/BorrowersSection';
import { LoansSection } from './components/LoansSection';
import { ReportsSection } from './components/ReportsSection';
import { SettingsSection } from './components/SettingsSection';
import { AccountProfileModal } from './components/AccountProfileModal';
import { SystemAlertsBar } from './components/SystemAlertsBar';
import { InteractiveCursor } from './components/InteractiveCursor';

function AuthenticatedDashboard() {
  const { user, logout, hasPermission, syncUser, updateProfile } = useAuth();
  const { t, dir, isArabic } = useLanguage();
  const canView = hasPermission('can_view');
  const canManageUsers = hasPermission('can_manage_users');
  const isSuperAdmin = user?.role === 'super_admin';
  const canAccessSettings = user?.role !== 'viewer';
  const isViewOnly =
    canView &&
    !hasPermission('can_create') &&
    !hasPermission('can_edit') &&
    !hasPermission('can_delete') &&
    !canManageUsers;
  const [activeSection, setActiveSection] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [borrowerSearchQuery, setBorrowerSearchQuery] = useState('');
  const [loanSearchQuery, setLoanSearchQuery] = useState('');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [debouncedAuditSearch, setDebouncedAuditSearch] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [auditPage, setAuditPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('الكل');
  const [categoryFilter, setCategoryFilter] = useState('الكل');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  useEffect(() => {
    const delay = searchQuery.trim() === '' ? 0 : 400;
    const timerId = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, delay);

    return () => clearTimeout(timerId);
  }, [searchQuery]);

  useEffect(() => {
    const delay = auditSearchQuery.trim() === '' ? 0 : 400;
    const timerId = setTimeout(() => {
      setDebouncedAuditSearch(auditSearchQuery);
      setAuditPage(1);
    }, delay);

    return () => clearTimeout(timerId);
  }, [auditSearchQuery]);

  const {
    books,
    totalCount,
    totalPages,
    currentPage,
    categories,
    availableBooks,
    bookStats,
    borrowersCount,
    isLoading,
    error,
    statsError,
    reload,
    addBook,
    updateBook,
    deleteBook,
    importBooks,
  } = useBooks({
    search: debouncedSearch,
    status: statusFilter,
    category: categoryFilter,
    dateFrom,
    dateTo,
    sortBy,
    order: sortOrder,
    page,
    limit,
  });

  const {
    report,
    period: reportPeriod,
    dateFrom: reportDateFrom,
    dateTo: reportDateTo,
    setPeriod: setReportPeriod,
    applyDateRange: applyReportDateRange,
    resetDateRange: resetReportDateRange,
    isLoading: isReportsLoading,
    error: reportsError,
    reload: reloadReports,
  } = useReports();

  const {
    notifications,
    unreadCount,
    isLoading: isNotificationsLoading,
    error: notificationsError,
    referenceNow: notificationsReferenceNow,
    refreshClock: refreshNotificationsClock,
    reload: reloadNotifications,
    markAsRead: markNotificationAsRead,
    markAllAsRead: markAllNotificationsAsRead,
  } = useNotifications();

  const {
    loans,
    isLoading: isLoansLoading,
    error: loansError,
    reload: reloadLoans,
    createLoan,
    returnLoan,
    deleteLoan,
  } = useLoans({
    onMutated: useCallback(() => {
      reload();
      reloadReports();
    }, [reload, reloadReports]),
  });

  const {
    members,
    isLoading: isMembersLoading,
    error: membersError,
    reload: reloadMembers,
    addMember,
    updateMember,
    deleteMember,
  } = useMembers({
    onMutated: useCallback(() => {
      reload();
      reloadLoans();
      reloadReports();
    }, [reload, reloadLoans, reloadReports]),
  });

  const handleCreateLoan = async (loanInput) => {
    const created = await createLoan(loanInput);
    reloadMembers();
    reloadNotifications();
    return created;
  };

  const handleReturnLoan = async (loanId) => {
    const updated = await returnLoan(loanId);
    reloadMembers();
    reloadNotifications();
    return updated;
  };

  const handleDeleteLoan = async (loanId) => {
    await deleteLoan(loanId);
    reloadMembers();
    reloadNotifications();
  };

  const {
    settings,
    isLoading: isSettingsLoading,
    error: settingsError,
    reload: reloadSettings,
    saveSettings,
    resetSettings,
  } = useSettings({ enabled: canAccessSettings });

  const {
    users: managedUsers,
    isLoading: isUsersLoading,
    error: usersError,
    reload: reloadUsers,
    createUser,
    updateUser,
    changeUserPassword,
    deleteUser,
  } = useUsers({
    enabled: canManageUsers,
    onCurrentUserUpdated: useCallback(
      (updatedUser) => {
        if (updatedUser.id === user?.id) {
          syncUser(updatedUser);
        }
      },
      [user?.id, syncUser]
    ),
  });

  const {
    logs: auditLogs,
    totalCount: auditTotalCount,
    totalPages: auditTotalPages,
    currentPage: auditCurrentPage,
    isLoading: isAuditLoading,
    error: auditError,
    reload: reloadAuditLogs,
  } = useAuditLogs({
    enabled: canManageUsers,
    search: debouncedAuditSearch,
    action: auditActionFilter,
    page: auditPage,
    limit: 15,
  });

  const {
    trashedBooks,
    isLoading: isTrashLoading,
    error: trashError,
    reload: reloadTrash,
    restoreBook,
    permanentDeleteBook,
  } = useTrashBooks({
    enabled: isSuperAdmin,
    onRestoredOrDeleted: () => {
      reload();
      reloadLoans();
      reloadReports();
      reloadNotifications();
      if (canManageUsers) reloadAuditLogs();
    },
  });

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];
  const currentNavLabel = t.nav[currentNav.id] || currentNav.label;
  const currentSectionDesc = t.sectionDescriptions[activeSection] || '';

  const liveBorrowersCount =
    !isMembersLoading && !membersError ? members.length : borrowersCount;

  const dashboardStats = useMemo(() => {
    if (isLoading && bookStats.totalBooks === 0) {
      return [
        {
          id: 'total-books',
          title: t.dashboardStats.totalBooks,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'primary',
          icon: 'books',
        },
        {
          id: 'total-borrowers',
          title: t.dashboardStats.totalBorrowers,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'info',
          icon: 'users',
        },
        {
          id: 'borrowed-books',
          title: t.dashboardStats.borrowedBooks,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'warning',
          icon: 'loans',
        },
        {
          id: 'available-books',
          title: t.dashboardStats.availableBooks,
          value: '...',
          note: t.dashboardStats.readingDb,
          tone: 'success',
          icon: 'available',
        },
      ];
    }

    if ((statsError || error) && bookStats.totalBooks === 0) {
      return [
        {
          id: 'total-books',
          title: t.dashboardStats.totalBooks,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'primary',
          icon: 'books',
        },
        {
          id: 'total-borrowers',
          title: t.dashboardStats.totalBorrowers,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'info',
          icon: 'users',
        },
        {
          id: 'borrowed-books',
          title: t.dashboardStats.borrowedBooks,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'warning',
          icon: 'loans',
        },
        {
          id: 'available-books',
          title: t.dashboardStats.availableBooks,
          value: '-',
          note: t.dashboardStats.dbError,
          tone: 'success',
          icon: 'available',
        },
      ];
    }

    const totalBooks = bookStats.totalBooks;
    const borrowedBooks = bookStats.borrowedBooks;
    const availableCount = bookStats.availableBooks;
    const borrowedPercent =
      totalBooks > 0 ? Math.round((borrowedBooks / totalBooks) * 100) : 0;

    return [
      {
        id: 'total-books',
        title: t.dashboardStats.totalBooks,
        value: totalBooks,
        note:
          totalBooks > 0
            ? t.dashboardStats.totalBooksSaved
            : t.dashboardStats.totalBooksEmpty,
        tone: 'primary',
        icon: 'books',
      },
      {
        id: 'total-borrowers',
        title: t.dashboardStats.totalBorrowers,
        value: liveBorrowersCount,
        note:
          liveBorrowersCount > 0
            ? t.dashboardStats.totalBorrowersSaved
            : t.dashboardStats.totalBorrowersEmpty,
        tone: 'info',
        icon: 'users',
      },
      {
        id: 'borrowed-books',
        title: t.dashboardStats.borrowedBooks,
        value: borrowedBooks,
        note: t.dashboardStats.borrowedRate(borrowedPercent),
        tone: 'warning',
        icon: 'loans',
      },
      {
        id: 'available-books',
        title: t.dashboardStats.availableBooks,
        value: availableCount,
        note:
          availableCount > 0
            ? t.dashboardStats.availableReady
            : t.dashboardStats.availableEmpty,
        tone: 'success',
        icon: 'available',
      },
    ];
  }, [
    bookStats,
    liveBorrowersCount,
    isLoading,
    error,
    statsError,
    t.dashboardStats,
  ]);

  const handleStatusFilterChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  const handleCategoryFilterChange = (nextCategory) => {
    setCategoryFilter(nextCategory);
    setPage(1);
  };

  const handleDateFromChange = (nextDate) => {
    setDateFrom(nextDate);
    setPage(1);
  };

  const handleDateToChange = (nextDate) => {
    setDateTo(nextDate);
    setPage(1);
  };

  const handleSortByChange = (nextSortBy) => {
    setSortBy(nextSortBy);
    setPage(1);
  };

  const handleSortOrderChange = (nextOrder) => {
    setSortOrder(nextOrder);
    setPage(1);
  };

  const handleLimitChange = (nextLimit) => {
    setLimit(Number(nextLimit) || 10);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setStatusFilter('الكل');
    setCategoryFilter('الكل');
    setDateFrom('');
    setDateTo('');
    setSortBy('id');
    setSortOrder('ASC');
    setPage(1);
  };

  const handleAddBook = async (bookInput, uploadOptions) => {
    const created = await addBook(bookInput, uploadOptions);
    await Promise.allSettled([reloadReports(), reloadNotifications()]);
    return created;
  };

  const handleUpdateBook = async (bookId, bookInput, uploadOptions) => {
    const updated = await updateBook(bookId, bookInput, uploadOptions);
    await Promise.allSettled([
      reloadLoans(),
      reloadReports(),
      reloadNotifications(),
    ]);
    return updated;
  };

  const handleDeleteBook = async (bookId) => {
    await deleteBook(bookId);
    reloadLoans();
    reloadMembers();
    reloadReports();
    reloadNotifications();
    if (isSuperAdmin) reloadTrash();
    if (canManageUsers) reloadAuditLogs();
  };

  const handleImportBooks = async (rows) => {
    const report = await importBooks(rows);
    reloadReports();
    reloadNotifications();
    if (canManageUsers) reloadAuditLogs();
    return report;
  };

  const booksTableProps = {
    books,
    totalCount,
    totalBooksOverall: bookStats.totalBooks,
    totalPages,
    currentPage,
    limit,
    categories,
    isLoading,
    error,
    onRetry: reload,
    onAddBook: handleAddBook,
    onUpdateBook: handleUpdateBook,
    onDeleteBook: handleDeleteBook,
    onImportBooks: handleImportBooks,
    libraryName: settings?.libraryName || t.libraryNameFallback,
    statusFilter,
    onStatusFilterChange: handleStatusFilterChange,
    categoryFilter,
    onCategoryFilterChange: handleCategoryFilterChange,
    dateFrom,
    onDateFromChange: handleDateFromChange,
    dateTo,
    onDateToChange: handleDateToChange,
    sortBy,
    onSortByChange: handleSortByChange,
    sortOrder,
    onSortOrderChange: handleSortOrderChange,
    onPageChange: setPage,
    onLimitChange: handleLimitChange,
    searchQuery,
    onSearchChange: setSearchQuery,
    onResetFilters: handleResetFilters,
  };

  const renderMainContent = () => {
    switch (activeSection) {
      case 'books':
        return <BooksTable {...booksTableProps} />;
      case 'borrowers':
        return (
          <BorrowersSection
            members={members}
            isLoading={isMembersLoading}
            error={membersError}
            onRetry={reloadMembers}
            onAddMember={addMember}
            onUpdateMember={updateMember}
            onDeleteMember={deleteMember}
            searchQuery={borrowerSearchQuery}
            onSearchChange={setBorrowerSearchQuery}
          />
        );
            case 'loans':
        return (
          <LoansSection
            loans={loans}
            members={members}
            availableBooks={availableBooks}
            defaultLoanDays={settings?.defaultLoanDays ?? 14}
            isMaintenanceMode={Boolean(settings?.maintenanceMode)}
            isLoading={isLoansLoading}
            error={loansError}
            onRetry={reloadLoans}
            onCreateLoan={handleCreateLoan}
            onReturnLoan={handleReturnLoan}
            onDeleteLoan={handleDeleteLoan}
            searchQuery={loanSearchQuery}
            onSearchChange={setLoanSearchQuery}
          />
        );
      case 'reports':
        return (
          <ReportsSection
            report={report}
            period={reportPeriod}
            dateFrom={reportDateFrom}
            dateTo={reportDateTo}
            onPeriodChange={setReportPeriod}
            onApplyDateRange={applyReportDateRange}
            onResetDateRange={resetReportDateRange}
            libraryName={settings?.libraryName || t.libraryNameFallback}
            isLoading={isReportsLoading}
            error={reportsError}
            onRetry={reloadReports}
          />
        );
      case 'users':
        if (!canManageUsers) {
          return (
            <>
              <StatsGrid stats={dashboardStats} />
              <BooksTable {...booksTableProps} />
            </>
          );
        }
        return (
          <UsersManagementPage
            users={managedUsers}
            currentUser={user}
            isLoading={isUsersLoading}
            error={usersError}
            onRetry={reloadUsers}
            onCreateUser={createUser}
            onUpdateUser={updateUser}
            onChangePassword={changeUserPassword}
            onDeleteUser={deleteUser}
            onOpenMyAccount={() => setIsAccountModalOpen(true)}
          />
        );
      case 'auditLogs':
        if (!canManageUsers) {
          return (
            <>
              <StatsGrid stats={dashboardStats} />
              <BooksTable {...booksTableProps} />
            </>
          );
        }
        return (
          <AuditLogsPage
            logs={auditLogs}
            totalCount={auditTotalCount}
            totalPages={auditTotalPages}
            currentPage={auditCurrentPage}
            limit={15}
            isLoading={isAuditLoading}
            error={auditError}
            searchQuery={auditSearchQuery}
            onSearchChange={setAuditSearchQuery}
            actionFilter={auditActionFilter}
            onActionFilterChange={(nextAction) => {
              setAuditActionFilter(nextAction);
              setAuditPage(1);
            }}
            onPageChange={setAuditPage}
            onResetFilters={() => {
              setAuditSearchQuery('');
              setDebouncedAuditSearch('');
              setAuditActionFilter('ALL');
              setAuditPage(1);
            }}
            onRetry={reloadAuditLogs}
          />
        );
      case 'trash':
        if (!isSuperAdmin) {
          return (
            <>
              <StatsGrid stats={dashboardStats} />
              <BooksTable {...booksTableProps} />
            </>
          );
        }
        return (
          <TrashPage
            trashedBooks={trashedBooks}
            isLoading={isTrashLoading}
            error={trashError}
            onRetry={reloadTrash}
            onRestore={restoreBook}
            onPermanentDelete={permanentDeleteBook}
          />
        );
      case 'settings':
        if (!canAccessSettings) {
          return (
            <>
              <StatsGrid stats={dashboardStats} />
              <BooksTable {...booksTableProps} />
            </>
          );
        }
        return (
          <SettingsSection
            settings={settings}
            isLoading={isSettingsLoading}
            error={settingsError}
            onReload={reloadSettings}
            onSave={saveSettings}
            onReset={resetSettings}
            onBackupDownloaded={canManageUsers ? reloadAuditLogs : undefined}
          />
        );
      case 'dashboard':
      default:
        return (
          <>
            <div className="dashboard-bento">
              <WelcomeBanner
                user={user}
                libraryName={
                  settings?.libraryName &&
                  (isArabic || settings.libraryName !== 'المكتبة الذكية')
                    ? settings.libraryName
                    : t.libraryNameFallback
                }
                onNavigate={setActiveSection}
              />
              <StatsGrid
                stats={dashboardStats}
                error={statsError}
                onRetry={reload}
              />
            </div>

            <section
              className="panel dashboard-reports-strip"
              aria-label={isArabic ? 'ملخص التقارير السريع' : 'Quick reports summary'}
            >
              {reportsError ? (
                <div className="partial-error-banner" role="alert">
                  <div className="partial-error-banner__lead">
                    <Icon name="alert-triangle" className="btn-action__icon" />
                    <span>
                      {isArabic
                        ? `تعذر تحميل ملخص التقارير (/api/reports/summary): ${reportsError}`
                        : `Could not load reports summary (/api/reports/summary): ${reportsError}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-with-icon partial-error-banner__btn"
                    onClick={reloadReports}
                  >
                    <Icon name="refresh" className="btn-action__icon" />
                    <span>{t.common.retry}</span>
                  </button>
                </div>
              ) : isReportsLoading && !report ? (
                <div className="dashboard-reports-strip__loading" role="status">
                  <span className="spinner spinner--xs" aria-hidden="true" />
                  <span>
                    {isArabic
                      ? 'جاري تحديث مؤشرات التقارير التحليلية...'
                      : 'Loading analytical report summary...'}
                  </span>
                </div>
              ) : report?.summary ? (
                <div className="dashboard-reports-strip__content">
                  <div className="dashboard-reports-strip__metrics">
                    <span className="category-chip">
                      <Icon name="reports" className="chip-icon" />
                      <span>
                        {isArabic
                          ? `نسبة الاستغلال: ${report.summary.utilizationRate}%`
                          : `Utilization: ${report.summary.utilizationRate}%`}
                      </span>
                    </span>
                    <span className="category-chip">
                      <Icon name="check-circle" className="chip-icon" />
                      <span>
                        {isArabic
                          ? `نسبة الإرجاع: ${report.summary.returnRate}%`
                          : `Return rate: ${report.summary.returnRate}%`}
                      </span>
                    </span>
                    <span className="category-chip">
                      <Icon name="clock" className="chip-icon" />
                      <span>
                        {isArabic
                          ? `إعارات متأخرة: ${report.summary.overdueLoans}`
                          : `Overdue loans: ${report.summary.overdueLoans}`}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary btn-with-icon"
                    onClick={() => setActiveSection('reports')}
                  >
                    <Icon name="reports" className="btn-action__icon" />
                    <span>{isArabic ? 'عرض التقارير الكاملة' : 'Open Reports'}</span>
                  </button>
                </div>
              ) : null}
            </section>

            <BooksTable {...booksTableProps} />
          </>
        );
    }
  };

  const headerSearchValue =
    activeSection === 'loans'
      ? loanSearchQuery
      : activeSection === 'borrowers'
        ? borrowerSearchQuery
        : searchQuery;

  const handleHeaderSearchChange = (value) => {
    if (activeSection === 'loans') {
      setLoanSearchQuery(value);
      return;
    }

    if (activeSection === 'borrowers') {
      setBorrowerSearchQuery(value);
      return;
    }

    setSearchQuery(value);
    if (activeSection !== 'dashboard' && activeSection !== 'books') {
      setActiveSection('books');
    }
  };

  const displayLibraryName =
    settings?.libraryName &&
    (isArabic || settings.libraryName !== 'المكتبة الذكية')
      ? settings.libraryName
      : t.libraryNameFallback;

  return (
    <div className="app-shell app-shell--command" dir={dir}>
      <div className="app-workspace">
        <div className="workspace-shape workspace-shape--orb" aria-hidden="true" />
        <div className="workspace-shape workspace-shape--ring" aria-hidden="true" />
        <div className="workspace-shape workspace-shape--cube" aria-hidden="true" />

        <Header
          libraryName={displayLibraryName}
          title={currentNavLabel}
          subtitle={currentSectionDesc}
          searchQuery={headerSearchValue}
          onSearchChange={handleHeaderSearchChange}
          onOpenSidebar={() => setSidebarOpen(true)}
          user={user}
          onOpenMyAccount={() => setIsAccountModalOpen(true)}
          onLogout={logout}
          notificationsProps={{
            notifications,
            unreadCount,
            isLoading: isNotificationsLoading,
            error: notificationsError,
            onRetry: reloadNotifications,
            referenceNow: notificationsReferenceNow,
            onOpenMenu: refreshNotificationsClock,
            onMarkAsRead: markNotificationAsRead,
            onMarkAllAsRead: markAllNotificationsAsRead,
          }}
        />

        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          libraryName={displayLibraryName}
          user={user}
          hasPermission={hasPermission}
          onOpenMyAccount={() => setIsAccountModalOpen(true)}
          onLogout={logout}
        />

        <main className="main-content">
          {isViewOnly && (
            <div className="view-only-banner" role="status">
              <Icon name="info" className="view-only-banner__icon" />
              <span>{t.common.viewOnlyBanner}</span>
            </div>
          )}
          <SystemAlertsBar
            settings={settings}
            loans={loans}
            activeSection={activeSection}
            onNavigate={setActiveSection}
          />
          {!canView ? (
            <section className="panel" aria-label={t.common.noViewTitle}>
              <div className="panel-state panel-state--error" role="alert">
                <p className="panel-state__title">{t.common.noViewTitle}</p>
                <p className="panel-state__desc">{t.common.noViewDesc}</p>
              </div>
            </section>
          ) : (
            renderMainContent()
          )}
        </main>
      </div>

      {isAccountModalOpen && user && (
        <AccountProfileModal
          key={`account-${user.id}-${user.username}-${user.full_name}`}
          user={user}
          onClose={() => setIsAccountModalOpen(false)}
          onSave={async (profilePayload) => {
            await updateProfile(profilePayload);
            if (canManageUsers) {
              reloadUsers();
            }
          }}
        />
      )}
    </div>
  );
}

function AppGate() {
  const { isAuthenticated, isCheckingSession } = useAuth();
  const { dir, t } = useLanguage();

  if (isCheckingSession) {
    return (
      <div className="session-loader" dir={dir} role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <p className="session-loader__title">{t.common.checkingSessionTitle}</p>
        <p className="session-loader__desc">{t.common.checkingSessionDesc}</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return <AuthenticatedDashboard />;
}

export function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <InteractiveCursor />
          <AppGate />
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

export default App;
