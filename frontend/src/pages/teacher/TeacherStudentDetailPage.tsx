import { useParams, Link } from "react-router-dom";
import { useFetch } from "@/hooks/useFetch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar, masteryColor } from "@/components/ui/progress-bar";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { User, StudentTopicMastery, StudentRiskScore, Doubt, QuizAttempt } from "@/types";

interface StudentDetail {
  user: User;
  mastery: StudentTopicMastery[];
  riskHistory: StudentRiskScore[];
  doubts: Doubt[];
  attempts: QuizAttempt[];
}

export default function TeacherStudentDetailPage() {
  const { studentUserId } = useParams();
  const { data, loading, error, refetch } = useFetch<StudentDetail>(`/teacher/students/${studentUserId}`);

  if (loading) return <Spinner label="Loading student profile..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const latestRisk = data.riskHistory[0];

  return (
    <div className="space-y-6">
      <Link to="/teacher/students" className="inline-flex items-center gap-1.5 text-sm text-primary-foreground/60 hover:text-primary-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to students
      </Link>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">{data.user.fullName}</h1>
          <p className="mt-1 text-primary-foreground/60">{data.user.email}</p>
        </div>
        {latestRisk && <RiskBadge level={latestRisk.riskLevel} />}
      </div>

      {latestRisk && latestRisk.riskLevel !== "LOW" && (
        <Card className="border-destructive/30 bg-destructive/[0.03]">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-destructive">
              <AlertCircle className="h-4 w-4" />
              Why this student is flagged
            </CardTitle>
            <CardDescription>Transparent, explainable signals — not a black-box score.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {latestRisk.reasons.map((reason, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />
                  {reason}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Topic mastery</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.mastery.length === 0 ? (
              <EmptyState title="No mastery data yet" />
            ) : (
              data.mastery
                .sort((a, b) => a.masteryPercent - b.masteryPercent)
                .map((m) => (
                  <div key={m.id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium">{m.topic.name}</span>
                      <span className="text-muted-foreground">{m.masteryPercent.toFixed(0)}%</span>
                    </div>
                    <ProgressBar value={m.masteryPercent} colorClassName={masteryColor(m.masteryPercent)} />
                  </div>
                ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent doubts asked</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.doubts.length === 0 ? (
              <EmptyState title="No doubts asked yet" />
            ) : (
              data.doubts.slice(0, 6).map((d) => (
                <div key={d.id} className="border-b border-border pb-2 text-sm last:border-0">
                  <p className="font-medium">{d.questionText}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.topic?.name ?? "General"} · {new Date(d.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent quiz/practice attempts</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Topic</th>
                  <th className="px-5 py-3 font-medium">Source</th>
                  <th className="px-5 py-3 font-medium">Score</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.attempts.map((a) => (
                  <tr key={a.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-3">{a.topic?.name ?? "—"}</td>
                    <td className="px-5 py-3">
                      <Badge variant="outline">{a.source}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      {a.correctCount}/{a.totalQuestions} ({a.scorePercent.toFixed(0)}%)
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{new Date(a.startedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
