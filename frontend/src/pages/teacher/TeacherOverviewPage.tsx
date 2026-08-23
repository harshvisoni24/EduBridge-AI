import { useState } from "react";
import { Link } from "react-router-dom";
import { useFetch } from "@/hooks/useFetch";
import { ClassRecord } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { Users, ArrowRight, LayoutGrid } from "lucide-react";

export default function TeacherOverviewPage() {
  const { data: classes, loading, error, refetch } = useFetch<ClassRecord[]>("/teacher/classes");

  if (loading) return <Spinner label="Loading your classes..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-white">
          <LayoutGrid className="h-5 w-5 text-accent" />
          Overview
        </h1>
        <p className="mt-1 text-primary-foreground/60">Your classes at a glance.</p>
      </div>

      {(!classes || classes.length === 0) && (
        <EmptyState title="No classes yet" description="Classes are set up via the seed data or API for this demo." />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {classes?.map((cls) => (
          <Link key={cls.id} to={`/teacher/students?classId=${cls.id}`}>
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{cls.name}</CardTitle>
                  <Badge variant="secondary">{cls.gradeLevel.replace("_", " ")}</Badge>
                </div>
                <CardDescription>{cls.subjectName ?? "Mixed subjects"}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {cls.students?.length ?? 0} students
                  </span>
                  <span className="flex items-center gap-1 text-primary">
                    View students <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Join code: {cls.joinCode}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
