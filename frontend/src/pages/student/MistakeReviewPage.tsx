import { useFetch } from "@/hooks/useFetch";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { XCircle } from "lucide-react";

interface MistakeEntry {
  id: string;
  studentAnswer: string;
  question: {
    text: string;
    correctAnswer: string;
    explanation: string;
    topic: { name: string };
  };
  createdAt: string;
}

export default function MistakeReviewPage() {
  const { data, loading, error, refetch } = useFetch<MistakeEntry[]>("/student/assessment/mistakes");

  if (loading) return <Spinner label="Loading mistake review..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <XCircle className="h-5 w-5 text-destructive" />
          Mistake Review
        </h1>
        <p className="mt-1 text-muted-foreground">Learn from recent incorrect answers.</p>
      </div>

      {(!data || data.length === 0) && <EmptyState title="No mistakes recorded" description="Keep up the great work!" />}

      <div className="space-y-3">
        {data?.map((m) => (
          <Card key={m.id}>
            <CardContent className="p-5">
              <div className="mb-2 flex items-center gap-2">
                <Badge variant="secondary">{m.question.topic.name}</Badge>
                <span className="text-xs text-muted-foreground">{new Date(m.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="font-medium">{m.question.text}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg bg-destructive/5 p-2 text-sm">
                  <p className="text-xs font-medium text-destructive">Your answer</p>
                  <p>{m.studentAnswer}</p>
                </div>
                <div className="rounded-lg bg-success/5 p-2 text-sm">
                  <p className="text-xs font-medium text-success">Correct answer</p>
                  <p>{m.question.correctAnswer}</p>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{m.question.explanation}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
