import { CircleOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export const EmptyState = ({ title, description, actionLabel, onAction }: EmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#ccd5e8] bg-[#f8faff] p-10 text-center">
      <CircleOff className="mb-3 text-[#7b87a8]" size={24} />
      <h3 className="text-lg font-semibold text-[var(--color-tertiary)]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[#64708c]">{description}</p>
      {actionLabel && onAction ? (
        <Button className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
};
