import { BookOpen, ExternalLink } from "lucide-react";
import { Citation } from "@/types";

export function CitationCard({ citation, index }: { citation: Citation; index: number }) {
  return (
    <div className="flex gap-3 rounded-lg border border-border bg-secondary/50 p-3">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
        {index + 1}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-1.5">
          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <p className="text-sm font-medium leading-snug">{citation.sourceTitle}</p>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {citation.authorOrg}
          {citation.pageNumber ? ` · Page ${citation.pageNumber}` : ""}
        </p>
        {citation.snippet && (
          <p className="mt-1.5 text-xs italic text-muted-foreground line-clamp-2">"{citation.snippet}"</p>
        )}
        {citation.sourceUrl && (
          <a
            href={citation.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            View source <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}
