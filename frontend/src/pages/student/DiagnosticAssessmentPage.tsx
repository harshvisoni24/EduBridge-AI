import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSubjects } from "@/hooks/useSubjects";
import { api, getErrorMessage } from "@/lib/api";
import { QuestionPublic } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, Label } from "@/components/ui/form-elements";
import { Spinner } from "@/components/ui/states";
import { ClipboardCheck, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DiagnosticAssessmentPage() {
  const { data: subjects } = useSubjects();
  const navigate = useNavigate();
  const [subjectId, setSubjectId] = useState("");
  const [questions, setQuestions] = useState<QuestionPublic[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startDiagnostic() {
    if (!subjectId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/student/assessment/diagnostic/${subjectId}`);
      setQuestions(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function submit() {
    if (!questions) return;
    setLoading(true);
    setError(null);
    try {
      // Group answers by topic to submit one attempt per topic represented
      const byTopic = new Map<string, { questionId: string; studentAnswer: string }[]>();
      for (const q of questions) {
        const arr = byTopic.get(q.topicId) ?? [];
        arr.push({ questionId: q.id, studentAnswer: answers[q.id] ?? "" });
        byTopic.set(q.topicId, arr);
      }
      for (const [topicId, topicAnswers] of byTopic) {
        await api.post("/student/assessment/submit", {
          source: "DIAGNOSTIC",
          topicId,
          answers: topicAnswers,
        });
      }
      setSubmitted(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Diagnostic complete!</h1>
        <p className="mt-2 text-muted-foreground">
          We've updated your topic mastery based on your answers. Check your progress page to see where you stand.
        </p>
        <Button className="mt-6" onClick={() => navigate("/student/progress")}>
          View my progress
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <ClipboardCheck className="h-5 w-5 text-primary" />
          Diagnostic Assessment
        </h1>
        <p className="mt-1 text-muted-foreground">
          A quick assessment across topics to establish your baseline mastery levels.
        </p>
      </div>

      {!questions && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Choose a subject</CardTitle>
            <CardDescription>We'll pull diagnostic questions across that subject's topics.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Select a subject...</option>
              {subjects?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Button onClick={startDiagnostic} disabled={!subjectId || loading}>
              {loading ? "Loading..." : "Start diagnostic"}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}

      {loading && !questions && <Spinner label="Preparing your diagnostic..." />}

      {questions && (
        <Card>
          <CardContent className="space-y-6 pt-6">
            {questions.map((q, idx) => (
              <div key={q.id} className="border-b border-border pb-5 last:border-0">
                <p className="mb-1 text-xs font-medium text-muted-foreground">{q.topicName}</p>
                <p className="mb-3 text-sm font-medium">
                  {idx + 1}. {q.text}
                </p>
                <div className="space-y-2">
                  {q.options?.map((opt) => (
                    <label
                      key={opt}
                      className={cn(
                        "flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm",
                        answers[q.id] === opt && "border-primary bg-primary/5"
                      )}
                    >
                      <input
                        type="radio"
                        name={q.id}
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
            <Button
              onClick={submit}
              disabled={loading || Object.keys(answers).length < questions.length}
              className="w-full"
            >
              {loading ? "Submitting..." : "Submit diagnostic"}
            </Button>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
