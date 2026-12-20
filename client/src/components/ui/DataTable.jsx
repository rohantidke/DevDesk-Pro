export const DataTable = ({ columns = [], rows = [], rowKey = '_id', footer, empty }) => {
  if (!rows.length && empty) {
    return empty;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f8fafc] text-[11px] font-semibold tracking-wider text-[#64748b] uppercase">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={`px-5 py-3 ${col.headerClassName || ''}`}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e8f0]">
            {rows.map((row) => (
              <tr
                key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey]}
                className="transition hover:bg-[#eff6ff]/60"
              >
                {columns.map((col) => (
                  <td key={col.key} className={`px-5 py-3.5 ${col.cellClassName || ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  );
};
