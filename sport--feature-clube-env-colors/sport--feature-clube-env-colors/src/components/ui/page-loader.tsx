import { LoaderCircle } from "lucide-react";

export const PageLoader = ({ label = "Loading..." }: { label?: string }) => {
  return (
    <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
      <LoaderCircle className="animate-spin text-[var(--color-primary)]" />
      <p className="text-sm text-[#5f6a87]">{label}</p>
    </div>
  );
};
