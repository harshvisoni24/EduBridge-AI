import { useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { useSubjects } from "@/hooks/useSubjects";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, Label } from "@/components/ui/form-elements";
import { Badge } from "@/components/ui/badge";
import { Spinner, EmptyState } from "@/components/ui/states";
import { QuestionPublic } from "@/types";
import { Dumbbell, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface PracticeSet {
  topic: { id: string; name: string };
  difficulty: string;
  questions: QuestionPublic[];
}

export default function PracticePage() {
  const { data: subjects } = useSubjects();
  const [topicId, setTopicId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [set, setSet] = useState<PracticeSet | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ correctCount: number; totalQuestions: number; scorePercent: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allTopics = subjects?.flatMap((s) => s.topics ?? []) ?? [];

  async function generateSet() {
    setLoading(true);
    setError(null);
    setSubmitted(false);
    setResult(null);
    setAnswers({});
    try {
      const res = await api.post("/student/practice/generate", { topicId: topicId || undefined, count: 5 });
      setSet(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submitAnswers() {
    if (!set) return;
    setLoading(true);
    setError(null);
    try {
      const payload = {
        source: "PRACTICE" as const,
        topicId: set.topic.id,
        answers: set.questions.map((q) => ({
          questionId: q.id,
          studentAnswer: answers[q.id] ?? "",
        })),
      };
      const res = await api.post("/student/assessment/submit", payload);
      setResult(res.data.data);
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <Dumbbell className="h-5 w-5 text-accent" />
          Adaptive Practice
        </h1>
        <p className="mt-1 text-muted-foreground">
          We prioritize your weakest topics. Difficulty adjusts automatically based on your recent performance.
        </p>
      </div>

      {!set && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Start a practice set</CardTitle>
            <CardDescription>Leave topic blank to let EduBridge AI pick your weakest area.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="topic">Topic</Label>
              <Select id="topic" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                <option value="">Recommend for me</option>
                {allTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <Button onClick={generateSet} disabled={loading}>
              {loading ? "Generating..." : "Generate practice set"}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {loading && !set && <Spinner label="Building your practice set..." />}

      {set && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">{set.topic.name}</CardTitle>
                <CardDescription>{set.questions.length} questions · {set.difficulty} difficulty</CardDescription>
              </div>
              <Badge variant="secondary">{set.difficulty}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {set.questions.map((q, idx) => (
              <div key={q.id} className="border-b border-border pb-5 last:border-0 last:pb-0">
                <p className="mb-3 text-sm font-medium">
                  {idx + 1}. {q.text}
                </p>
                <div className="space-y-2">
                  {q.options?.map((opt) => (
                    <label
                      key={opt}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm transition-colors",
                        answers[q.id] === opt && "border-primary bg-primary/5",
                        submitted && "cursor-default"
                      )}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={opt}
                        disabled={submitted}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className="h-4 w-4"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>
            ))}

            {!submitted ? (
              <Button
                onClick={submitAnswers}
                disabled={loading || Object.keys(answers).length < set.questions.length}
                className="w-full"
              >
                {loading ? "Submitting..." : "Submit answers"}
              </Button>
            ) : (
              result && (
                <div className="flex items-center gap-3 rounded-lg bg-secondary p-4">
                  {result.scorePercent >= 60 ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : (
                    <XCircle className="h-5 w-5 text-destructive" />
                  )}
                  <div>
                    <p className="font-medium">
                      {result.correctCount} / {result.totalQuestions} correct ({result.scorePercent.toFixed(0)}%)
                    </p>
                    <p className="text-sm text-muted-foreground">Your mastery has been updated.</p>
                  </div>
                </div>
              )
            )}

            {submitted && (
              <Button variant="outline" onClick={() => setSet(null)} className="w-full">
                Practice another topic
              </Button>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
