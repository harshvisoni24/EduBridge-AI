import { cn } from "@/lib/utils";

export function BridgeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn("h-8 w-8", className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M6 22C6 22 10 14 16 14C22 14 26 22 26 22"
        stroke="hsl(var(--accent))"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="6" cy="22" r="2" className="fill-primary-foreground" />
      <circle cx="16" cy="14" r="2" className="fill-primary-foreground" />
      <circle cx="26" cy="22" r="2" className="fill-primary-foreground" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <BridgeMark />
      <span className="font-display text-lg font-semibold tracking-tight">EduBridge AI</span>
    </div>
  );
}
