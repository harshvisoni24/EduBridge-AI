import { useFetch } from "@/hooks/useFetch";
import { Misconception } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { Lightbulb, Users } from "lucide-react";

export default function TeacherMisconceptionsPage() {
  const { data, loading, error, refetch } = useFetch<Misconception[]>("/teacher/insights/misconceptions");

  if (loading) return <Spinner label="Analyzing answer patterns..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-white">
          <Lightbulb className="h-5 w-5 text-accent" />
          Common Misconceptions
        </h1>
        <p className="mt-1 text-primary-foreground/60">
          Repeated incorrect-answer patterns detected across your students, with suggested interventions.
        </p>
      </div>

      {(!data || data.length === 0) && (
        <EmptyState title="No misconceptions detected yet" description="These surface once enough students have submitted practice answers." />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {data?.map((m) => (
          <Card key={m.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{m.topicName}</CardTitle>
                <Badge variant="warning">
                  <Users className="h-3 w-3" />
                  {m.affectedStudentCount} students
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Pattern observed</p>
                <p className="mt-1">{m.description}</p>
              </div>
              <div className="rounded-lg bg-secondary p-3">
                <p className="text-xs font-mono text-muted-foreground">{m.incorrectPattern}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-muted-foreground">Recommended intervention</p>
                <p className="mt-1">{m.interventionSuggestion}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
