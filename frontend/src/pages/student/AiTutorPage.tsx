import { useState, FormEvent } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { useSubjects } from "@/hooks/useSubjects";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-elements";
import { Select, Label } from "@/components/ui/form-elements";
import { AiResponseCard } from "@/components/ai/AiResponseCard";
import { Spinner } from "@/components/ui/states";
import { AiResponse, Doubt, Language, DifficultyLevel } from "@/types";
import { Sparkles, Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AiTutorPage() {
  const { user } = useAuth();
  const { data: subjects } = useSubjects();
  const [questionText, setQuestionText] = useState("");
  const [topicId, setTopicId] = useState<string>("");
  const [language, setLanguage] = useState<Language>(user?.studentProfile?.preferredLanguage ?? "ENGLISH");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    user?.studentProfile?.preferredDifficulty ?? "INTERMEDIATE"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ doubt: Doubt; aiResponse: AiResponse } | null>(null);

  const allTopics = subjects?.flatMap((s) => s.topics ?? []) ?? [];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!questionText.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await api.post("/student/doubts", {
        questionText,
        topicId: topicId || undefined,
        language,
        difficulty,
      });
      setResult(res.data.data);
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
          <Sparkles className="h-5 w-5 text-primary" />
          AI Tutor
        </h1>
        <p className="mt-1 text-muted-foreground">
          Ask about anything you're stuck on. Answers are grounded in real educational content, with citations —
          never fabricated sources.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ask your doubt</CardTitle>
          <CardDescription>Be specific — "I don't understand how to solve equations with variables on both sides" works better than "algebra help".</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="What's confusing you today?"
              rows={4}
              required
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="topic">Topic (optional)</Label>
                <Select id="topic" value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                  <option value="">Auto-detect</option>
                  {allTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="language">Language</Label>
                <Select id="language" value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
                  <option value="ENGLISH">English</option>
                  <option value="HINDI">Hindi</option>
                  <option value="GUJARATI">Gujarati</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select id="difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}>
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </Select>
              </div>
            </div>
            <Button type="submit" disabled={loading || !questionText.trim()} className="w-full sm:w-auto">
              {loading ? "Thinking..." : (
                <>
                  <Send className="h-4 w-4" /> Ask EduBridge AI
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && <Spinner label="Retrieving relevant material and preparing your explanation..." />}

      {error && (
        <div className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">{error}</div>
      )}

      {result && !loading && (
        <div className="animate-fade-in">
          <AiResponseCard response={result.aiResponse} />
        </div>
      )}
    </div>
  );
}
