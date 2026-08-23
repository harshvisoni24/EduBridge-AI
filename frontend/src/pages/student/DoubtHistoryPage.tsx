import { useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { Doubt } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { AiResponseCard } from "@/components/ai/AiResponseCard";
import { History, ChevronDown, ChevronUp } from "lucide-react";

export default function DoubtHistoryPage() {
  const { data, loading, error, refetch } = useFetch<Doubt[]>("/student/doubts");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (loading) return <Spinner label="Loading your doubt history..." />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <History className="h-5 w-5 text-primary" />
          Doubt History
        </h1>
        <p className="mt-1 text-muted-foreground">Every question you've asked the AI tutor, with its grounded answer.</p>
      </div>

      {(!data || data.length === 0) && (
        <EmptyState title="No doubts asked yet" description="Head to the AI Tutor to ask your first question." />
      )}

      <div className="space-y-3">
        {data?.map((doubt) => {
          const isExpanded = expandedId === doubt.id;
          return (
            <Card key={doubt.id}>
              <button
                className="flex w-full items-start justify-between gap-3 p-5 text-left"
                onClick={() => setExpandedId(isExpanded ? null : doubt.id)}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{doubt.questionText}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {doubt.topic && <Badge variant="secondary">{doubt.topic.name}</Badge>}
                    <span>{new Date(doubt.createdAt).toLocaleDateString()}</span>
                    <Badge variant={doubt.status === "ANSWERED" ? "success" : doubt.status === "NEEDS_REVIEW" ? "warning" : "outline"}>
                      {doubt.status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
                {isExpanded ? <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
              </button>
              {isExpanded && doubt.aiResponse && (
                <CardContent className="pt-0">
                  <AiResponseCard response={doubt.aiResponse} />
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
