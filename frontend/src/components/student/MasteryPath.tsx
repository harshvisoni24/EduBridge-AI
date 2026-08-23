import { StudentTopicMastery } from "@/types";
import { cn } from "@/lib/utils";

/**
 * The signature visual element of EduBridge AI: topics are rendered as
 * stepping-stones along a bridge path, ordered by the curriculum's actual
 * prerequisite sequence. Stone height/fill reflects mastery, making the
 * literal "bridge to understanding" metaphor concrete rather than
 * decorative — it visualizes real prerequisite-chain data.
 */
export function MasteryPath({ mastery }: { mastery: StudentTopicMastery[] }) {
  const sorted = [...mastery].sort((a, b) => a.topic.orderIndex - b.topic.orderIndex);

  if (sorted.length === 0) return null;

  return (
    <div className="relative overflow-x-auto py-6">
      <div className="relative flex min-w-max items-end gap-8 px-4">
        <svg className="pointer-events-none absolute left-0 top-1/2 h-px w-full" style={{ zIndex: 0 }}>
          <line x1="0" y1="0" x2="100%" y2="0" stroke="hsl(var(--border))" strokeWidth="2" strokeDasharray="4 4" />
        </svg>
        {sorted.map((m) => {
          const pct = m.masteryPercent;
          const color = pct >= 70 ? "bg-success" : pct >= 40 ? "bg-accent" : "bg-destructive";
          const stoneSize = 44 + Math.round((pct / 100) * 20);
          return (
            <div key={m.id} className="relative z-10 flex w-24 flex-col items-center gap-2 text-center">
              <div
                className={cn(
                  "flex items-center justify-center rounded-full text-xs font-bold text-white shadow-md transition-all",
                  color
                )}
                style={{ width: stoneSize, height: stoneSize }}
                title={`${m.topic.name}: ${pct.toFixed(0)}% mastery`}
              >
                {pct.toFixed(0)}%
              </div>
              <p className="line-clamp-2 text-xs font-medium text-muted-foreground">{m.topic.name}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
