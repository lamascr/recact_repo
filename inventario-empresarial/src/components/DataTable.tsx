import { ReactNode } from 'react';

interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => ReactNode;
  width?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (item: T) => void;
  loading?: boolean;
}

export function DataTable<T extends { id: string }>({ 
  columns, 
  data, 
  onRowClick,
  loading = false 
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="bg-bg-surface rounded-lg border border-neutral-200 p-12 text-center">
        <p className="text-neutral-500">Cargando datos...</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="bg-bg-surface rounded-lg border border-neutral-200 p-12 text-center">
        <p className="text-neutral-500">No hay datos disponibles</p>
      </div>
    );
  }

  return (
    <div className="bg-bg-surface rounded-lg border border-neutral-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={index}
                  className="px-6 py-4 text-left text-sm font-semibold text-neutral-900"
                  style={{ width: column.width }}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((item, rowIndex) => (
              <tr
                key={item.id}
                className={`
                  border-b border-neutral-200 last:border-0
                  transition-colors duration-fast
                  ${onRowClick ? 'cursor-pointer hover:bg-neutral-100' : ''}
                  ${rowIndex % 2 === 0 ? 'bg-white' : 'bg-neutral-50'}
                `}
                onClick={() => onRowClick?.(item)}
              >
                {columns.map((column, colIndex) => (
                  <td
                    key={colIndex}
                    className="px-6 py-4 text-base font-regular text-neutral-900"
                  >
                    {column.render 
                      ? column.render(item) 
                      : String((item as any)[column.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
