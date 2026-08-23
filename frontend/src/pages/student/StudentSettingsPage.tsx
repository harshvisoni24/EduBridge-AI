import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings } from "lucide-react";

export default function StudentSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <Settings className="h-5 w-5 text-primary" />
          Settings
        </h1>
        <p className="mt-1 text-muted-foreground">Your profile and learning preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
          <CardDescription>Basic account information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Row label="Name" value={user?.fullName ?? ""} />
          <Row label="Email" value={user?.email ?? ""} />
          <Row label="School" value={user?.studentProfile?.schoolName ?? "Not set"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Learning preferences</CardTitle>
          <CardDescription>Used to personalize AI tutor explanations by default.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <Row label="Preferred language" value={user?.studentProfile?.preferredLanguage ?? "ENGLISH"} />
          <Row label="Grade level" value={(user?.studentProfile?.educationalLevel ?? "").replace("_", " ")} />
          <Row label="Preferred difficulty" value={user?.studentProfile?.preferredDifficulty ?? "INTERMEDIATE"} />
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Preference editing is available via the API (PATCH endpoints can be added to `curriculum.routes.ts` pattern);
        this demo view is read-only to keep the hackathon scope focused on the core AI tutoring loop.
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-2 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
