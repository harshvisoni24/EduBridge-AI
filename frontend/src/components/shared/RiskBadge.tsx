import { Badge } from "@/components/ui/badge";
import { RiskLevel } from "@/types";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";

export function RiskBadge({ level }: { level: RiskLevel }) {
  const config = {
    HIGH: { variant: "destructive" as const, icon: AlertCircle, label: "High Risk" },
    MEDIUM: { variant: "warning" as const, icon: AlertTriangle, label: "Medium Risk" },
    LOW: { variant: "success" as const, icon: CheckCircle2, label: "Low Risk" },
  }[level];

  const Icon = config.icon;
  return (
    <Badge variant={config.variant}>
      <Icon className="h-3 w-3" />
      {config.label}
    </Badge>
  );
}
