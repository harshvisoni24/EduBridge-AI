import { Link } from "react-router-dom";
import { useFetch } from "@/hooks/useFetch";
import { StudentDashboard } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar, masteryColor } from "@/components/ui/progress-bar";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { MasteryPath } from "@/components/student/MasteryPath";
import { useAuth } from "@/context/AuthContext";
import {
  MessageCircleQuestion,
  Dumbbell,
  Sparkles,
  Flame,
  ArrowRight,
  Lightbulb,
} from "lucide-react";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useFetch<StudentDashboard>("/student/dashboard");

  if (loading) return <Spinner label="Loading your dashboard..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const firstName = user?.fullName?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Welcome back, {firstName} 👋</h1>
        <p className="mt-1 text-muted-foreground">Here's where your learning stands today.</p>
      </div>

      {/* Quick actions */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/student/tutor">
          <Card className="group h-full cursor-pointer border-primary/20 bg-primary/[0.03] transition-all hover:border-primary/40 hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <MessageCircleQuestion className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <p className="font-display font-semibold">Ask the AI Tutor</p>
                <p className="text-sm text-muted-foreground">Get a grounded, step-by-step explanation</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </CardContent>
          </Card>
        </Link>
        <Link to="/student/practice">
          <Card className="group h-full cursor-pointer border-accent/30 bg-accent/[0.04] transition-all hover:border-accent/50 hover:shadow-md">
            <CardContent className="flex items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Dumbbell className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <p className="font-display font-semibold">Practice adaptively</p>
                <p className="text-sm text-muted-foreground">Questions targeted at your weakest topics</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Overall mastery" value={`${data.overallMasteryPercent.toFixed(0)}%`} icon={Flame} />
        <StatCard label="Topics tracked" value={String(data.stats.topicsTracked)} icon={Sparkles} />
        <StatCard label="Doubts asked" value={String(data.stats.totalDoubtsAsked)} icon={MessageCircleQuestion} />
      </div>

      {/* Mastery path */}
      {data.topicMastery.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your learning path</CardTitle>
            <CardDescription>Each stepping stone represents a topic's mastery level.</CardDescription>
          </CardHeader>
          <CardContent>
            <MasteryPath mastery={data.topicMastery} />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-accent" />
              Recommended for you
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recommendations.length === 0 ? (
              <EmptyState title="No recommendations yet" description="Complete a diagnostic or some practice to get personalized suggestions." />
            ) : (
              data.recommendations.map((rec) => (
                <div key={rec.id} className="rounded-lg border border-border p-3">
                  <p className="text-sm font-medium">{rec.topicName}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{rec.reason}</p>
                  <Link to="/student/practice">
                    <Button size="sm" variant="link" className="mt-1 h-auto p-0">
                      {rec.actionLabel} <ArrowRight className="ml-1 h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Topic mastery list */}
        <Card>
          <CardHeader>
            <CardTitle>Topic mastery breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.topicMastery.length === 0 ? (
              <EmptyState title="No mastery data yet" description="Take a diagnostic assessment to get started." />
            ) : (
              data.topicMastery.slice(0, 6).map((m) => (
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
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon }: { label: string; value: string; icon: any }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-foreground">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-semibold font-display">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
