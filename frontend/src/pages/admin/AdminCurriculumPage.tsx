import { useState, FormEvent } from "react";
import { useSubjects } from "@/hooks/useSubjects";
import { api, getErrorMessage } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/form-elements";
import { Badge } from "@/components/ui/badge";
import { Spinner, ErrorState } from "@/components/ui/states";
import { BookMarked, Plus } from "lucide-react";

export default function AdminCurriculumPage() {
  const { data: subjects, loading, error, refetch } = useSubjects();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleCreateSubject(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const slug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      await api.post("/curriculum/subjects", { name, slug, description: description || undefined });
      setName("");
      setDescription("");
      setShowForm(false);
      refetch();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner label="Loading curriculum..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
            <BookMarked className="h-5 w-5 text-primary" />
            Subjects & Topics
          </h1>
          <p className="mt-1 text-muted-foreground">Manage the curriculum structure used across the platform.</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" /> New subject
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create a subject</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSubject} className="space-y-3">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mathematics" />
              </div>
              <div>
                <Label htmlFor="description">Description</Label>
                <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              {formError && <p className="text-sm text-destructive">{formError}</p>}
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create subject"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {subjects?.map((subject) => (
          <Card key={subject.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">{subject.name}</CardTitle>
                <Badge variant="secondary">{subject.topics?.length ?? 0} topics</Badge>
              </div>
              <CardDescription>{subject.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-1.5">
                {subject.topics
                  ?.sort((a, b) => a.orderIndex - b.orderIndex)
                  .map((topic) => (
                    <li key={topic.id} className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-secondary">
                      <span>{topic.name}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {topic.difficultyBase}
                      </Badge>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
