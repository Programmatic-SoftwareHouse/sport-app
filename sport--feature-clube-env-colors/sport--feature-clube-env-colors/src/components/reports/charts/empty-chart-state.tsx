import { Component, type ReactNode } from "react";

// ─── Empty State ──────────────────────────────────────────────────────────────

type EmptyChartStateProps = {
  message?: string;
};

export const EmptyChartState = ({
  message = "No data available for this chart.",
}: EmptyChartStateProps) => (
  <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[#dde3f0] bg-[#f8faff]">
    <p className="text-sm text-[#8da0c3]">{message}</p>
  </div>
);

// ─── Error Boundary ───────────────────────────────────────────────────────────

type BoundaryProps = { children: ReactNode; fallback?: ReactNode };
type BoundaryState = { hasError: boolean };

export class ChartErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <EmptyChartState message="Unable to display this section." />
        )
      );
    }
    return this.props.children;
  }
}
