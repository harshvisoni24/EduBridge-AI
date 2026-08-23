import { AiResponse } from "@/types";
import { CitationCard } from "./CitationCard";
import { Sparkles, ShieldAlert, BookOpenCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function AiResponseCard({ response }: { response: AiResponse }) {
  return (
    <div className="rounded-xl border border-primary/15 bg-gradient-to-b from-primary/[0.03] to-transparent p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Sparkles className="h-4 w-4" />
          EduBridge AI Tutor
        </div>
        {response.hadSufficientContext ? (
          <Badge variant="success">
            <BookOpenCheck className="h-3 w-3" />
            Grounded in {response.citations.length} source{response.citations.length !== 1 ? "s" : ""}
          </Badge>
        ) : (
          <Badge variant="warning">
            <ShieldAlert className="h-3 w-3" />
            Limited source coverage
          </Badge>
        )}
      </div>

      <div className="whitespace-pre-line text-sm leading-relaxed text-foreground">{response.explanationText}</div>

      {response.citations.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sources</p>
          {response.citations.map((c, i) => (
            <CitationCard key={c.id} citation={c} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
