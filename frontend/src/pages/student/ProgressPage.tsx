import { useFetch } from "@/hooks/useFetch";
import { StudentTopicMastery } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressBar, masteryColor } from "@/components/ui/progress-bar";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { MasteryPath } from "@/components/student/MasteryPath";
import { TrendingUp } from "lucide-react";

export default function ProgressPage() {
  const { data, loading, error, refetch } = useFetch<StudentTopicMastery[]>("/student/mastery");

  if (loading) return <Spinner label="Loading your progress..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const bySubject = new Map<string, StudentTopicMastery[]>();
  (data ?? []).forEach((m) => {
    const key = m.topic.subject?.name ?? "Other";
    if (!bySubject.has(key)) bySubject.set(key, []);
    bySubject.get(key)!.push(m);
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <TrendingUp className="h-5 w-5 text-primary" />
          My Progress
        </h1>
        <p className="mt-1 text-muted-foreground">Topic-by-topic mastery, not just one overall score.</p>
      </div>

      {(!data || data.length === 0) && (
        <EmptyState title="No progress data yet" description="Complete a diagnostic assessment or practice set to start tracking mastery." />
      )}

      {data && data.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Learning path</CardTitle>
          </CardHeader>
          <CardContent>
            <MasteryPath mastery={data} />
          </CardContent>
        </Card>
      )}

      {[...bySubject.entries()].map(([subject, topics]) => (
        <Card key={subject}>
          <CardHeader>
            <CardTitle>{subject}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {topics
              .sort((a, b) => a.topic.orderIndex - b.topic.orderIndex)
              .map((m) => (
                <div key={m.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium">{m.topic.name}</span>
                    <span className="text-muted-foreground">
                      {m.masteryPercent.toFixed(0)}% · {m.correctCount}/{m.attemptsCount} correct
                    </span>
                  </div>
                  <ProgressBar value={m.masteryPercent} colorClassName={masteryColor(m.masteryPercent)} />
                  {m.consecutiveWrong >= 2 && (
                    <p className="mt-1 text-xs text-destructive">
                      {m.consecutiveWrong} incorrect attempts in a row — consider reviewing this topic.
                    </p>
                  )}
                </div>
              ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
