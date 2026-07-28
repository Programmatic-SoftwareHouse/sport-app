import { cn } from "@/lib/cn";

type Column<TData> = {
  key: keyof TData;
  label: string;
  className?: string;
};

type DataTableProps<TData extends Record<string, string | number>> = {
  columns: Array<Column<TData>>;
  rows: TData[];
};

export const DataTable = <TData extends Record<string, string | number>>({
  columns,
  rows,
}: DataTableProps<TData>) => {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#dde3f0]">
      <table className="min-w-full border-collapse bg-white">
        <thead>
          <tr className="bg-[#f5f8ff]">
            {columns.map((column) => (
              <th key={String(column.key)} className={cn("px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6b7897]", column.className)}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-[#edf1f8]">
              {columns.map((column) => (
                <td key={String(column.key)} className={cn("px-4 py-3 text-sm text-[#0a0a0a]", column.className)}>
                  {row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
