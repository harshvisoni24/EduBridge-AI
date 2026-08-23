import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number; // 0-100
  className?: string;
  colorClassName?: string;
  showLabel?: boolean;
  size?: "sm" | "md";
}

export function masteryColor(value: number): string {
  if (value >= 70) return "bg-success";
  if (value >= 40) return "bg-accent";
  return "bg-destructive";
}

export function ProgressBar({ value, className, colorClassName, showLabel, size = "md" }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={cn("w-full", className)}>
      <div className={cn("w-full rounded-full bg-muted overflow-hidden", size === "sm" ? "h-1.5" : "h-2.5")}>
        <div
          className={cn("h-full rounded-full transition-all duration-500", colorClassName ?? masteryColor(clamped))}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showLabel && (
        <div className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>{clamped.toFixed(0)}%</span>
        </div>
      )}
    </div>
  );
}
