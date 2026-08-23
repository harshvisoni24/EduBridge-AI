import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/shared/BridgeMark";
import { MessageCircleQuestion, TrendingUp, Users, Languages, BookOpenCheck, Target } from "lucide-react";

const features = [
  {
    icon: MessageCircleQuestion,
    title: "Grounded doubt solving",
    description:
      "Ask any question in plain language. EduBridge AI retrieves real educational content and explains step-by-step — with citations, never invented sources.",
  },
  {
    icon: Target,
    title: "Adaptive practice",
    description: "Practice questions that target your weakest topics first, and adjust difficulty as you improve.",
  },
  {
    icon: TrendingUp,
    title: "Topic-level mastery",
    description: "See exactly where you stand — Fractions, Algebra, Linear Equations — not just one overall score.",
  },
  {
    icon: Languages,
    title: "Your language, your level",
    description: "Explanations in English, Hindi, or Gujarati, at Beginner, Intermediate, or Advanced depth.",
  },
  {
    icon: Users,
    title: "Teacher insight, explained",
    description: "Risk scores that show their reasoning, not a mystery number — so teachers know exactly who needs help and why.",
  },
  {
    icon: BookOpenCheck,
    title: "Open educational content",
    description: "Built on a knowledge base of open and public educational material, ingested from real source PDFs.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Wordmark />
        <div className="flex items-center gap-3">
          <Link to="/login">
            <Button variant="ghost">Log in</Button>
          </Link>
          <Link to="/register">
            <Button>Get started</Button>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-6 pb-16 pt-12 text-center sm:pt-20">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent-foreground">
          AI for Equitable Education Access
        </p>
        <h1 className="text-balance font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Every student's confusion deserves the right explanation, at the right level, in the right language.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-muted-foreground">
          EduBridge AI connects students to a grounded AI tutor, adaptive practice, and honest progress
          tracking — while giving teachers explainable insight into who's falling behind, before it's too late.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register">
            <Button size="lg" className="w-full sm:w-auto">
              Start learning free
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="outline" className="w-full sm:w-auto">
              I already have an account
            </Button>
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-10">
        <div className="bridge-divider rounded-full" />
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6 transition-shadow hover:shadow-md">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-muted-foreground sm:flex-row">
          <p>EduBridge AI — built for equitable education access.</p>
          <p>Grounded in open educational content.</p>
        </div>
      </footer>
    </div>
  );
}
