import { useFetch } from "@/hooks/useFetch";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner, ErrorState } from "@/components/ui/states";
import { Users, FileText, BookMarked, LayoutGrid } from "lucide-react";
import { User, EducationalDocument, Subject } from "@/types";

export default function AdminOverviewPage() {
  const { data: users, loading: l1, error: e1 } = useFetch<User[]>("/admin/users");
  const { data: docs, loading: l2, error: e2 } = useFetch<EducationalDocument[]>("/admin/documents");
  const { data: subjects, loading: l3, error: e3 } = useFetch<Subject[]>("/curriculum/subjects");

  if (l1 || l2 || l3) return <Spinner label="Loading admin overview..." />;
  if (e1 || e2 || e3) return <ErrorState message={e1 || e2 || e3 || "Failed to load"} />;

  const students = users?.filter((u) => u.role === "STUDENT").length ?? 0;
  const teachers = users?.filter((u) => u.role === "TEACHER").length ?? 0;
  const readyDocs = docs?.filter((d) => d.status === "READY").length ?? 0;
  const totalTopics = subjects?.reduce((sum, s) => sum + (s.topics?.length ?? 0), 0) ?? 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <LayoutGrid className="h-5 w-5 text-primary" />
          Admin Overview
        </h1>
        <p className="mt-1 text-muted-foreground">Platform-wide statistics.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Students" value={String(students)} />
        <StatCard icon={Users} label="Teachers" value={String(teachers)} />
        <StatCard icon={FileText} label="Documents ready" value={`${readyDocs} / ${docs?.length ?? 0}`} />
        <StatCard icon={BookMarked} label="Topics" value={String(totalTopics)} />
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <p className="mt-3 text-2xl font-semibold font-display">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
