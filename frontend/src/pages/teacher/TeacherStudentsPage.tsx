import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useFetch } from "@/hooks/useFetch";
import { ClassRecord, ClassStudentSummary } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/form-elements";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ProgressBar, masteryColor } from "@/components/ui/progress-bar";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { Users, ArrowRight } from "lucide-react";

export default function TeacherStudentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: classes } = useFetch<ClassRecord[]>("/teacher/classes");
  const classId = searchParams.get("classId") ?? classes?.[0]?.id ?? "";

  const { data, loading, error, refetch } = useFetch<{ class: ClassRecord; students: ClassStudentSummary[] }>(
    classId ? `/teacher/classes/${classId}/students` : null,
    [classId]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-white">
            <Users className="h-5 w-5 text-accent" />
            Students
          </h1>
          <p className="mt-1 text-primary-foreground/60">Performance and risk across your class.</p>
        </div>
        {classes && classes.length > 0 && (
          <Select
            className="w-56 bg-white"
            value={classId}
            onChange={(e) => setSearchParams({ classId: e.target.value })}
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      {loading && <Spinner label="Loading students..." />}
      {error && <ErrorState message={error} onRetry={refetch} />}

      {data && data.students.length === 0 && (
        <EmptyState title="No students in this class" />
      )}

      {data && data.students.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Student</th>
                    <th className="px-5 py-3 font-medium">Overall mastery</th>
                    <th className="px-5 py-3 font-medium">Avg. score</th>
                    <th className="px-5 py-3 font-medium">Risk</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.students
                    .sort((a, b) => b.riskScore - a.riskScore)
                    .map((s) => (
                      <tr key={s.studentId} className="border-b border-border last:border-0 hover:bg-secondary/50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
                              style={{ backgroundColor: s.avatarColor }}
                            >
                              {s.fullName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium">{s.fullName}</p>
                              <p className="text-xs text-muted-foreground">{s.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="w-40 px-5 py-3">
                          <div className="flex items-center gap-2">
                            <ProgressBar value={s.overallMastery} colorClassName={masteryColor(s.overallMastery)} size="sm" className="w-24" />
                            <span className="text-xs text-muted-foreground">{s.overallMastery.toFixed(0)}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">{s.averageScore !== null ? `${s.averageScore.toFixed(0)}%` : "—"}</td>
                        <td className="px-5 py-3">
                          <RiskBadge level={s.riskLevel} />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            to={`/teacher/students/${s.userId}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            View detail <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
