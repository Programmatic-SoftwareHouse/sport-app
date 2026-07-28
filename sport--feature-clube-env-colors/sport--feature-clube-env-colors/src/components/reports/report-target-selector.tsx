import { useMemo } from "react";
import { Select } from "@/components/ui/select";
import type { ReportTargetType } from "@/types/reports";

type TargetOption = {
  id: string;
  name: string;
};

type ReportTargetSelectorProps = {
  targetType: ReportTargetType;
  targetId: string;
  targetName: string;
  groupTargets: TargetOption[];
  memberTargets: TargetOption[];
  clubTarget: TargetOption | null;
  onTargetTypeChange: (targetType: ReportTargetType) => void;
  onTargetChange: (targetId: string, targetName: string) => void;
};

const targetTypeOptions = [
  { value: "club", label: "Club" },
  { value: "group", label: "Group" },
  { value: "member", label: "Member" },
] as const;

export const ReportTargetSelector = ({
  targetType,
  targetId,
  groupTargets,
  memberTargets,
  clubTarget,
  onTargetTypeChange,
  onTargetChange,
}: ReportTargetSelectorProps) => {
  const activeOptions = useMemo(() => {
    if (targetType === "club") return clubTarget ? [clubTarget] : [];
    if (targetType === "group") return groupTargets;
    return memberTargets;
  }, [clubTarget, groupTargets, memberTargets, targetType]);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <label className="mb-1 block text-sm font-medium">Target type</label>
        <Select options={targetTypeOptions.map((item) => ({ ...item }))} value={targetType} onChange={(value) => onTargetTypeChange(value as ReportTargetType)} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Target</label>
        <Select
          options={activeOptions.map((option) => ({ value: option.id, label: option.name }))}
          value={targetId}
          placeholder={`Select ${targetType}`}
          onChange={(value) => {
            const target = activeOptions.find((item) => item.id === value);
            onTargetChange(value, target?.name ?? "");
          }}
        />
      </div>
    </div>
  );
};
