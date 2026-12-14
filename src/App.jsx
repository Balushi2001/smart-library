import { useMemo, useState } from 'react';
import { LIBRARY_STATS, NAV_ITEMS, SAMPLE_BOOKS } from './data/mockData';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { StatsGrid } from './components/StatsGrid';
import { BooksTable } from './components/BooksTable';
import {
  BorrowersSection,
  LoansSection,
  ReportsSection,
  SettingsSection,
} from './components/SecondaryViews';

const SECTION_DESCRIPTIONS = {
  dashboard: 'نظرة عامة على إحصائيات المكتبة وحالة الكتب المسجلة',
  books: 'استعراض الكتب التجريبية وتصفيتها حسب الحالة أو البحث',
  borrowers: 'إدارة ومتابعة بيانات المستعيرين النشطين',
  loans: 'متابعة عمليات الإعارة الجارية وتواريخ الاستحقاق',
  reports: 'تقارير موجزة حول توزيع الكتب والتصنيفات',
  settings: 'تفضيلات النظام الأساسية وإعدادات الإعارة',
};

export function App() {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('الكل');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const filteredBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return SAMPLE_BOOKS.filter((book) => {
      const matchesStatus =
        statusFilter === 'الكل' || book.status === statusFilter;
      const matchesQuery =
        query === '' ||
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query) ||
        book.category.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [searchQuery, statusFilter]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('الكل');
  };

  const renderMainContent = () => {
    switch (activeSection) {
      case 'books':
        return (
          <BooksTable
            books={filteredBooks}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            searchQuery={searchQuery}
            onResetFilters={handleResetFilters}
          />
        );
      case 'borrowers':
        return <BorrowersSection />;
      case 'loans':
        return <LoansSection />;
      case 'reports':
        return <ReportsSection />;
      case 'settings':
        return <SettingsSection />;
      case 'dashboard':
      default:
        return (
          <>
            <StatsGrid stats={LIBRARY_STATS} />
            <BooksTable
              books={filteredBooks}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              searchQuery={searchQuery}
              onResetFilters={handleResetFilters}
            />
          </>
        );
    }
  };

  return (
    <div className="app-shell" dir="rtl">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-workspace">
        <Header
          title={currentNav.label}
          subtitle={SECTION_DESCRIPTIONS[activeSection]}
          searchQuery={searchQuery}
          onSearchChange={(value) => {
            setSearchQuery(value);
            if (activeSection !== 'dashboard' && activeSection !== 'books') {
              setActiveSection('books');
            }
          }}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className="main-content">{renderMainContent()}</main>
      </div>
    </div>
  );
}

export default App;
