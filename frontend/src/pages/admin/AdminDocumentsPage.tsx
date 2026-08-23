import { useState, FormEvent, useRef } from "react";
import { useFetch } from "@/hooks/useFetch";
import { useSubjects } from "@/hooks/useSubjects";
import { api, getErrorMessage } from "@/lib/api";
import { EducationalDocument } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, Select } from "@/components/ui/form-elements";
import { Badge } from "@/components/ui/badge";
import { Spinner, ErrorState, EmptyState } from "@/components/ui/states";
import { FileText, Upload, PlayCircle, Trash2 } from "lucide-react";

export default function AdminDocumentsPage() {
  const { data: docs, loading, error, refetch } = useFetch<EducationalDocument[]>("/admin/documents");
  const { data: subjects } = useSubjects();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [authorOrg, setAuthorOrg] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [ingestingId, setIngestingId] = useState<string | null>(null);

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file || !title) return;

    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title);
      if (authorOrg) formData.append("authorOrg", authorOrg);
      if (sourceUrl) formData.append("sourceUrl", sourceUrl);
      if (subjectId) formData.append("subjectId", subjectId);

      await api.post("/admin/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setTitle("");
      setAuthorOrg("");
      setSourceUrl("");
      setSubjectId("");
      if (fileRef.current) fileRef.current.value = "";
      refetch();
    } catch (err) {
      setUploadError(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function handleIngest(id: string) {
    setIngestingId(id);
    try {
      await api.post(`/admin/documents/${id}/ingest`, {});
      refetch();
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setIngestingId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this document and all its indexed chunks?")) return;
    await api.delete(`/admin/documents/${id}`);
    refetch();
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
          <FileText className="h-5 w-5 text-primary" />
          Educational Documents
        </h1>
        <p className="mt-1 text-muted-foreground">
          Upload open/public PDF educational content. Only use materials you have the legal right to use —
          NCERT, OpenStax, CK-12, and similar open-license sources work well.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload a new document</CardTitle>
          <CardDescription>PDF only, up to the configured size limit (see backend .env MAX_UPLOAD_SIZE_MB).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="title">Title *</Label>
                <Input id="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="authorOrg">Author / Organization</Label>
                <Input id="authorOrg" value={authorOrg} onChange={(e) => setAuthorOrg(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="sourceUrl">Source URL</Label>
                <Input id="sourceUrl" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." />
              </div>
              <div>
                <Label htmlFor="subject">Subject</Label>
                <Select id="subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {subjects?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="file">PDF file *</Label>
              <input
                id="file"
                ref={fileRef}
                type="file"
                accept="application/pdf"
                required
                className="block w-full text-sm text-muted-foreground file:mr-4 file:rounded-lg file:border-0 file:bg-primary file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary-foreground hover:file:bg-primary/90"
              />
            </div>
            {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
            <Button type="submit" disabled={uploading}>
              {uploading ? "Uploading..." : (
                <>
                  <Upload className="h-4 w-4" /> Upload document
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading && <Spinner label="Loading documents..." />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {docs && docs.length === 0 && <EmptyState title="No documents uploaded yet" />}

      {docs && docs.length > 0 && (
        <div className="space-y-3">
          {docs.map((doc) => (
            <Card key={doc.id}>
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{doc.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {doc.authorOrg} {doc.chunkCount > 0 && `· ${doc.chunkCount} chunks indexed`}
                    {doc.pageCount ? ` · ${doc.pageCount} pages` : ""}
                  </p>
                  {doc.ingestErrorMessage && (
                    <p className="mt-1 text-xs text-destructive">{doc.ingestErrorMessage}</p>
                  )}
                </div>
                <StatusBadge status={doc.status} />
                <div className="flex items-center gap-2">
                  {(doc.status === "PENDING" || doc.status === "FAILED") && (
                    <Button size="sm" variant="outline" onClick={() => handleIngest(doc.id)} disabled={ingestingId === doc.id}>
                      <PlayCircle className="h-3.5 w-3.5" />
                      {ingestingId === doc.id ? "Ingesting..." : "Ingest"}
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(doc.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: EducationalDocument["status"] }) {
  const map = {
    PENDING: { variant: "outline" as const, label: "Pending ingestion" },
    PROCESSING: { variant: "warning" as const, label: "Processing" },
    READY: { variant: "success" as const, label: "Ready" },
    FAILED: { variant: "destructive" as const, label: "Failed" },
  };
  const { variant, label } = map[status];
  return <Badge variant={variant}>{label}</Badge>;
}
