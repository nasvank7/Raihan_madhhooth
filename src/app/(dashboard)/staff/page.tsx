"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Shield, UserCheck, UserX, Pencil, Key, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import { GRANTABLE, ROLE_DEFAULTS, getEffectivePermissions } from "@/lib/permissions";
import type { Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  isActive: boolean;
  permissions: string;
  createdAt: string;
}

const roleColors: Record<string, string> = {
  SUPER_ADMIN: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  MANAGER:     "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  CASHIER:     "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
};

export default function StaffPage() {
  const qc = useQueryClient();
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StaffMember | null>(null);

  const { data: rawStaff, isLoading } = useQuery({
    queryKey: ["staff"],
    queryFn: () => fetch("/api/staff").then((r) => r.json()),
  });
  const staff: StaffMember[] = Array.isArray(rawStaff) ? rawStaff : [];

  const toggleActive = useMutation({
    mutationFn: (m: StaffMember) =>
      fetch(`/api/staff/${m.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !m.isActive }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["staff"] }),
    onError: () => toast({ title: "Failed to update", variant: "destructive" }),
  });

  const admins   = staff.filter((s) => s.role === "SUPER_ADMIN");
  const managers = staff.filter((s) => s.role === "MANAGER");
  const cashiers = staff.filter((s) => s.role === "CASHIER");

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Staff Management</h1>
          <p className="text-muted-foreground text-sm">{staff.length} members · Super Admin only</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" /> Add Staff
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
      ) : (
        <div className="space-y-6">
          {[
            { title: "Super Admins", members: admins },
            { title: "Managers", members: managers },
            { title: "Cashiers", members: cashiers },
          ].map(({ title, members }) =>
            members.length === 0 ? null : (
              <section key={title}>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">{title}</h2>
                <div className="space-y-2">
                  {members.map((m) => (
                    <StaffCard
                      key={m.id}
                      member={m}
                      onEdit={() => setEditTarget(m)}
                      onToggleActive={() => toggleActive.mutate(m)}
                    />
                  ))}
                </div>
              </section>
            )
          )}
        </div>
      )}

      {addOpen && (
        <AddStaffDialog
          onClose={() => setAddOpen(false)}
          onSaved={() => { qc.invalidateQueries({ queryKey: ["staff"] }); setAddOpen(false); }}
        />
      )}

      {editTarget && (
        <EditStaffDialog
          member={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => { qc.invalidateQueries({ queryKey: ["staff"] }); setEditTarget(null); }}
        />
      )}
    </div>
  );
}

/* ── Staff Card ── */
function StaffCard({
  member,
  onEdit,
  onToggleActive,
}: {
  member: StaffMember;
  onEdit: () => void;
  onToggleActive: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const effective = getEffectivePermissions(member.role, member.permissions);
  const isCustom = member.role !== "SUPER_ADMIN" && !!member.permissions?.trim();

  return (
    <div className={cn("border rounded-xl bg-card transition-shadow", !member.isActive && "opacity-60")}>
      <div className="flex items-center gap-3 p-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-base">{member.name[0]?.toUpperCase()}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{member.name}</span>
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", roleColors[member.role])}>
              {member.role.replace("_", " ")}
            </span>
            {isCustom && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                Custom Permissions
              </span>
            )}
            {!member.isActive && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-600">Inactive</span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{member.email}</p>
          {member.phone && <p className="text-xs text-muted-foreground">{member.phone}</p>}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {member.role !== "SUPER_ADMIN" && (
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs gap-1"
              onClick={() => setExpanded((e) => !e)}>
              <Shield className="w-3.5 h-3.5" />
              {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-8 w-8" title="Edit" onClick={onEdit}>
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost" size="icon"
            className={cn("h-8 w-8", member.isActive ? "text-green-500" : "text-gray-400")}
            title={member.isActive ? "Deactivate" : "Activate"}
            onClick={onToggleActive}
          >
            {member.isActive ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Permission pills — expandable */}
      {member.role !== "SUPER_ADMIN" && expanded && (
        <div className="px-4 pb-4 border-t pt-3">
          <p className="text-xs text-muted-foreground mb-2">
            {isCustom ? "Custom permissions (overrides role defaults):" : "Default role permissions:"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {GRANTABLE.map((p) => {
              const granted = effective.includes(p.key);
              return (
                <span
                  key={p.key}
                  className={cn(
                    "text-xs px-2 py-1 rounded-full font-medium",
                    granted
                      ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                      : "bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500 line-through"
                  )}
                >
                  {p.label}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Add Staff Dialog ── */
function AddStaffDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "CASHIER", phone: "" });
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!form.name || !form.email || !form.password) {
      toast({ title: "Name, email and password are required", variant: "destructive" });
      return;
    }
    setSaving(true);
    const res = await fetch("/api/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json();
      toast({ title: d.error || "Failed to add staff", variant: "destructive" });
      return;
    }
    toast({ title: "Staff member added" });
    onSaved();
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Add Staff Member</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Field label="Full Name *">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" />
          </Field>
          <Field label="Email *">
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@raihan.com" />
          </Field>
          <Field label="Password *">
            <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 6 characters" />
          </Field>
          <Field label="Role *">
            <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CASHIER">Cashier</SelectItem>
                <SelectItem value="MANAGER">Manager</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Phone">
            <Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 9876543210" />
          </Field>
          <div className="bg-muted rounded-lg p-3 text-xs text-muted-foreground">
            <p className="font-medium mb-1">Default permissions for {form.role}:</p>
            <p>{ROLE_DEFAULTS[form.role]?.join(", ")}</p>
            <p className="mt-1">You can customise permissions after creating the account.</p>
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={handleAdd} disabled={saving}>
              {saving ? "Adding..." : "Add Staff"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Edit Staff Dialog ── */
function EditStaffDialog({
  member,
  onClose,
  onSaved,
}: {
  member: StaffMember;
  onClose: () => void;
  onSaved: () => void;
}) {
  const parsePerms = (): Permission[] => {
    if (member.permissions?.trim()) {
      try { return JSON.parse(member.permissions); } catch { /* fall through */ }
    }
    return ROLE_DEFAULTS[member.role] ?? ROLE_DEFAULTS.CASHIER;
  };

  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone || "");
  const [role, setRole] = useState(member.role);
  const [perms, setPerms] = useState<Permission[]>(parsePerms);
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  // When role changes, reset perms to that role's defaults
  const handleRoleChange = (r: string) => {
    setRole(r);
    setPerms(ROLE_DEFAULTS[r] ?? ROLE_DEFAULTS.CASHIER);
  };

  const togglePerm = (p: Permission) => {
    setPerms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  // Whether custom perms differ from role defaults
  const defaultPerms = ROLE_DEFAULTS[role] ?? [];
  const isCustomised =
    perms.length !== defaultPerms.length ||
    perms.some((p) => !defaultPerms.includes(p));

  const resetToDefaults = () => setPerms(defaultPerms);

  const handleSave = async () => {
    setSaving(true);
    const body: Record<string, unknown> = {
      name,
      phone,
      // Only save custom perms if they differ from defaults; empty string = use defaults
      permissions: isCustomised ? perms : [],
    };
    if (role !== member.role && member.role !== "SUPER_ADMIN") body.role = role;
    if (newPassword) body.newPassword = newPassword;

    const res = await fetch(`/api/staff/${member.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const d = await res.json();
      toast({ title: d.error || "Save failed", variant: "destructive" });
      return;
    }
    toast({ title: "Staff member updated" });
    onSaved();
  };

  const isSuperAdmin = member.role === "SUPER_ADMIN";

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Edit — {member.name}</span>
            <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", roleColors[member.role])}>
              {member.role.replace("_", " ")}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Basic info */}
          <div className="space-y-3">
            <Field label="Full Name">
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Phone">
              <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91..." />
            </Field>
            {!isSuperAdmin && (
              <Field label="Role">
                <Select value={role} onValueChange={handleRoleChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASHIER">Cashier</SelectItem>
                    <SelectItem value="MANAGER">Manager</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </div>

          {/* Permission grid — not shown for Super Admin */}
          {!isSuperAdmin && (
            <div className="border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-primary" /> Module Access
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isCustomised ? "Custom — differs from role defaults" : `Using ${role} defaults`}
                  </p>
                </div>
                {isCustomised && (
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={resetToDefaults}>
                    Reset to defaults
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {GRANTABLE.map((p) => {
                  const checked = perms.includes(p.key);
                  return (
                    <label
                      key={p.key}
                      className={cn(
                        "flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors select-none",
                        checked
                          ? "bg-primary/5 border-primary/30 dark:bg-primary/10"
                          : "bg-muted/40 border-transparent opacity-60"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePerm(p.key)}
                        className="mt-0.5 h-4 w-4 accent-orange-500 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">{p.label}</p>
                        <p className="text-xs text-muted-foreground leading-tight mt-0.5">{p.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reset password */}
          <div className="border rounded-xl p-4 space-y-2">
            <p className="text-sm font-semibold flex items-center gap-1.5">
              <Key className="w-4 h-4 text-primary" /> Reset Password
            </p>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── Tiny helper ── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
