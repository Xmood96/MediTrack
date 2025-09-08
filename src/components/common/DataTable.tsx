type Column<T> = { key: keyof T; header: string; render?: (row: T) => React.ReactNode }

export default function DataTable<T extends { id: string }>({ data, columns }: { data: T[]; columns: Column<T>[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="table table-zebra table-sm">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={`${String(c.key)}-h-${i}`}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.id || Math.random().toString(36).slice(2)} className="hover">
              {columns.map((c, i) => (
                <td key={`${row.id ?? 'r'}-${String(c.key)}-${i}`}>{c.render ? c.render(row) : String(row[c.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
