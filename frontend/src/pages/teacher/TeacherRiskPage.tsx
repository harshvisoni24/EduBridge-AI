import { Link } from "react-router-dom";
import { useFetch } from "@/hooks/useFetch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { RiskLevel } from "@/types";

interface RiskEntry {
  userId: string;
  fullName?: string;
  risk: { riskLevel: RiskLevel; riskScore: number; reasons: string[]; averageScore?: number | null; weakestTopic?: string | null } | null;
}

interface RiskOverview {
  highRisk: RiskEntry[];
  mediumRisk: RiskEntry[];
  lowRisk: RiskEntry[];
  total: number;
}

export default function TeacherRiskPage() {
  const { data, loading, error, refetch } = useFetch<RiskOverview>("/teacher/insights/risk-overview");

  if (loading) return <Spinner label="Computing risk insights..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-white">
          <AlertTriangle className="h-5 w-5 text-accent" />
          Risk Insights
        </h1>
        <p className="mt-1 text-primary-foreground/60">
          Explainable, deterministic risk signals across {data.total} students — every flag comes with its reasons.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="High risk" count={data.highRisk.length} variant="destructive" />
        <SummaryCard label="Medium risk" count={data.mediumRisk.length} variant="warning" />
        <SummaryCard label="Low risk" count={data.lowRisk.length} variant="success" />
      </div>

      {data.highRisk.length === 0 ? (
        <EmptyState title="No high-risk students right now" description="Great news — everyone in your classes is trending well." />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Students needing attention</CardTitle>
            <CardDescription>Sorted by highest risk score.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[...data.highRisk, ...data.mediumRisk]
              .sort((a, b) => (b.risk?.riskScore ?? 0) - (a.risk?.riskScore ?? 0))
              .map((entry) => (
                <div key={entry.userId} className="rounded-lg border border-border p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{entry.fullName}</p>
                    {entry.risk && <RiskBadge level={entry.risk.riskLevel} />}
                  </div>
                  {entry.risk && (
                    <>
                      <ul className="mt-2 space-y-1">
                        {entry.risk.reasons.slice(0, 3).map((r, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                            {r}
                          </li>
                        ))}
                      </ul>
                      <Link
                        to={`/teacher/students/${entry.userId}`}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        View full profile <ArrowRight className="h-3 w-3" />
                      </Link>
                    </>
                  )}
                </div>
              ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function SummaryCard({ label, count, variant }: { label: string; count: number; variant: "destructive" | "warning" | "success" }) {
  const colorMap = {
    destructive: "text-destructive bg-destructive/10",
    warning: "text-warning-foreground bg-warning/15",
    success: "text-success bg-success/10",
  };
  return (
    <Card>
      <CardContent className="p-5">
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold ${colorMap[variant]}`}>
          {count}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
