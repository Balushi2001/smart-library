export function BooksTable({
  books,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onResetFilters,
}) {
  const filterOptions = ['الكل', 'متاح', 'معار'];

  return (
    <section className="panel" aria-labelledby="books-table-heading">
      <div className="panel__header">
        <div>
          <h2 id="books-table-heading" className="panel__title">
            قائمة الكتب التجريبية
          </h2>
          <p className="panel__subtitle">
            عرض {books.length} من أصل 5 كتب مسجلة في البيانات التجريبية
          </p>
        </div>

        <div className="filter-pills" role="group" aria-label="تصفية حسب الحالة">
          {filterOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={`filter-pill ${
                statusFilter === option ? 'filter-pill--active' : ''
              }`}
              onClick={() => onStatusFilterChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">اسم الكتاب</th>
              <th scope="col">المؤلف</th>
              <th scope="col">التصنيف</th>
              <th scope="col">حالة الكتاب</th>
            </tr>
          </thead>
          <tbody>
            {books.length > 0 ? (
              books.map((book, index) => {
                const isAvailable = book.status === 'متاح';
                return (
                  <tr key={book.id}>
                    <td className="data-table__index">{index + 1}</td>
                    <td className="data-table__book-title">{book.title}</td>
                    <td>{book.author}</td>
                    <td>
                      <span className="category-chip">{book.category}</span>
                    </td>
                    <td>
                      <span
                        className={`status-badge ${
                          isAvailable
                            ? 'status-badge--available'
                            : 'status-badge--borrowed'
                        }`}
                      >
                        <span className="status-badge__dot" aria-hidden="true" />
                        {book.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="data-table__empty">
                  <p>
                    لا توجد كتب مطابقة لبحثك
                    {searchQuery ? ` "${searchQuery}"` : ''}.
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onResetFilters}
                  >
                    إعادة ضبط التصفية
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
