import { Eye, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reportTypeConfig } from "@/features/reports/report-registry";
import type { ReportRecord } from "@/types/reports";

type ReportsTableProps = {
  rows: ReportRecord[];
  onOpen: (reportId: string) => void;
  onEdit: (reportId: string) => void;
  onDelete: (report: ReportRecord) => void;
};

const formatDateTime = (value: string) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "N/A";
  return parsed.toLocaleString();
};

const formatReportType = (value: string) => reportTypeConfig[value as keyof typeof reportTypeConfig]?.displayTitle ?? value;

export const ReportsTable = ({ rows, onOpen, onEdit, onDelete }: ReportsTableProps) => {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[#dde3f0]">
      <table className="min-w-full border-collapse bg-white">
        <thead>
          <tr className="bg-[#f5f8ff]">
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6b7897]">Title</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6b7897]">Type</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6b7897]">Target</th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-[#6b7897]">Updated</th>
            <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[#6b7897]">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-[#edf1f8]">
              <td className="px-4 py-3 text-sm font-medium text-[var(--color-tertiary)]">{row.title}</td>
              <td className="px-4 py-3 text-sm text-[#4f5f83]">{formatReportType(row.reportType)}</td>
              <td className="px-4 py-3 text-sm text-[#4f5f83]">
                {row.targetName} <span className="text-xs text-[#7d8ba9]">({row.targetType})</span>
              </td>
              <td className="px-4 py-3 text-sm text-[#4f5f83]">{formatDateTime(row.updatedAt)}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" onClick={() => onOpen(row.id)}>
                    <Eye size={12} />
                    View
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onEdit(row.id)}>
                    <Pencil size={12} />
                    Edit
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => onDelete(row)}>
                    <Trash2 size={12} />
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
