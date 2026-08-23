import { useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { api } from "@/lib/api";
import { User } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-elements";
import { Spinner, ErrorState } from "@/components/ui/states";
import { Users } from "lucide-react";

export default function AdminUsersPage() {
  const [roleFilter, setRoleFilter] = useState<string>("");
  const { data, loading, error, refetch } = useFetch<User[]>(
    `/admin/users${roleFilter ? `?role=${roleFilter}` : ""}`,
    [roleFilter]
  );

  async function toggleActive(userId: string, isActive: boolean) {
    await api.patch(`/admin/users/${userId}/active`, { isActive: !isActive });
    refetch();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-display text-2xl font-semibold tracking-tight">
            <Users className="h-5 w-5 text-primary" />
            Users
          </h1>
          <p className="mt-1 text-muted-foreground">Manage students, teachers, and administrators.</p>
        </div>
        <Select className="w-40" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          <option value="STUDENT">Students</option>
          <option value="TEACHER">Teachers</option>
          <option value="ADMIN">Admins</option>
        </Select>
      </div>

      {loading && <Spinner label="Loading users..." />}
      {error && <ErrorState message={error} onRetry={refetch} />}

      {data && (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                    <th className="px-5 py-3 font-medium">Name</th>
                    <th className="px-5 py-3 font-medium">Email</th>
                    <th className="px-5 py-3 font-medium">Role</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((u) => (
                    <tr key={u.id} className="border-b border-border last:border-0">
                      <td className="px-5 py-3 font-medium">{u.fullName}</td>
                      <td className="px-5 py-3 text-muted-foreground">{u.email}</td>
                      <td className="px-5 py-3">
                        <Badge variant="secondary">{u.role}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={u.isActive ? "success" : "destructive"}>
                          {u.isActive ? "Active" : "Disabled"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => toggleActive(u.id, u.isActive)}>
                          {u.isActive ? "Disable" : "Enable"}
                        </Button>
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
