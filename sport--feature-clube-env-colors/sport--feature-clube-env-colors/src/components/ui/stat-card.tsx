import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";

type StatCardProps = {
  title: string;
  value: string;
  delta?: string;
};

export const StatCard = ({ title, value, delta }: StatCardProps) => {
  return (
    <Card className="space-y-2">
      <p className="text-sm text-[#697794]">{title}</p>
      <p className="text-2xl font-bold text-[var(--color-tertiary)]">{value}</p>
      {delta ? (
        <p className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-secondary)]">
          <ArrowUpRight size={14} />
          {delta}
        </p>
      ) : null}
    </Card>
  );
};
