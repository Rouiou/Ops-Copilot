"use client";

import { useMemo, useState } from "react";
import { Policy } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

type PolicyDraft = {
  name: string;
  description: string;
  workflowType: Policy["workflowType"];
  ruleText: string;
  severity: Policy["severity"];
  enabled: boolean;
};

function toDraft(p?: Policy): PolicyDraft {
  return {
    name: p?.name ?? "",
    description: p?.description ?? "",
    workflowType: p?.workflowType ?? "all",
    ruleText: p?.ruleText ?? "",
    severity: p?.severity ?? "low",
    enabled: p?.enabled ?? true,
  };
}

export function PoliciesClient({ initialPolicies }: { initialPolicies: Policy[] }) {
  const [policies, setPolicies] = useState<Policy[]>(initialPolicies);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Policy | null>(null);
  const [draft, setDraft] = useState<PolicyDraft>(toDraft());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const enabledCount = useMemo(
    () => policies.filter((p) => p.enabled).length,
    [policies],
  );

  const selectedCount = selectedIds.size;
  const allSelected = policies.length > 0 && policies.every((p) => selectedIds.has(p.id));

  function toggleId(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(nextChecked: boolean) {
    setSelectedIds(() => {
      if (!nextChecked) return new Set();
      return new Set(policies.map((p) => p.id));
    });
  }

  async function bulkDelete() {
    if (selectedIds.size === 0) return;
    const ok = window.confirm(`Delete ${selectedIds.size} policy(s)?`);
    if (!ok) return;
    const t = toast.loading("Deleting…");
    try {
      const ids = Array.from(selectedIds);
      const res = await fetch("/api/policies/bulk", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Failed to delete policies");
      setPolicies((prev) => prev.filter((p) => !selectedIds.has(p.id)));
      setSelectedIds(new Set());
      toast.success("Deleted", { id: t });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
    }
  }

  async function createPolicy() {
    const t = toast.loading("Saving policy…");
    try {
      const res = await fetch("/api/policies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) throw new Error("Failed to create policy");
      const data = (await res.json().catch(() => null)) as { policy?: Policy } | null;
      const p = data?.policy;
      if (!p) throw new Error("Invalid response");
      setPolicies((prev) => [p, ...prev]);
      toast.success("Policy created", { id: t });
      setOpen(false);
      setSelectedIds(new Set());
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
    }
  }

  async function saveEdit() {
    if (!editing) return;
    const t = toast.loading("Updating policy…");
    try {
      const res = await fetch(`/api/policies/${editing.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) throw new Error("Failed to update policy");
      const data = (await res.json().catch(() => null)) as { policy?: Policy } | null;
      const p = data?.policy;
      if (!p) throw new Error("Invalid response");
      setPolicies((prev) => prev.map((x) => (x.id === p.id ? p : x)));
      toast.success("Policy updated", { id: t });
      setOpen(false);
      setSelectedIds(new Set());
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
    }
  }

  async function toggleEnabled(p: Policy) {
    const res = await fetch(`/api/policies/${p.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enabled: !p.enabled }),
    });
    if (!res.ok) {
      toast.error("Failed to update policy");
      return;
    }
    const data = (await res.json().catch(() => null)) as { policy?: Policy } | null;
    const next = data?.policy;
    if (!next) return;
    setPolicies((prev) => prev.map((x) => (x.id === next.id ? next : x)));
  }

  function openCreate() {
    setEditing(null);
    setDraft(toDraft());
    setOpen(true);
  }

  function openEdit(p: Policy) {
    setEditing(p);
    setDraft(toDraft(p));
    setOpen(true);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-slate-600">
          <span className="font-medium text-slate-900">{enabledCount}</span> enabled ·{" "}
          <span className="font-medium text-slate-900">{policies.length}</span> total
        </div>
        <div className="flex gap-2">
          {selectedCount > 0 && (
            <Button variant="destructive" onClick={bulkDelete}>
              Delete selected ({selectedCount})
            </Button>
          )}
          <Button onClick={openCreate}>Add policy</Button>
        </div>
      </div>

      <div className="overflow-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left w-[40px]">
                <input
                  aria-label="Select all"
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => toggleAll(e.target.checked)}
                />
              </th>
              <th className="px-4 py-3 text-left">Rule</th>
              <th className="px-4 py-3 text-left">Type</th>
              <th className="px-4 py-3 text-left">Severity</th>
              <th className="px-4 py-3 text-left">State</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => (
              <tr key={p.id} className="border-b last:border-b-0 hover:bg-slate-50">
                <td className="px-4 py-3 w-[40px]">
                  <input
                    aria-label={`Select ${p.id}`}
                    type="checkbox"
                    checked={selectedIds.has(p.id)}
                    onChange={() => toggleId(p.id)}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{p.name}</div>
                  <div className="mt-1 text-slate-600">{p.ruleText}</div>
                </td>
                <td className="px-4 py-3">
                  <Badge variant="secondary" className="rounded-full">
                    {p.workflowType}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant="secondary"
                    className={
                      p.severity === "high"
                        ? "rounded-full border border-red-200 bg-red-50 text-red-700"
                        : p.severity === "medium"
                          ? "rounded-full border border-amber-200 bg-amber-50 text-amber-700"
                          : "rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700"
                    }
                  >
                    {p.severity}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant="secondary"
                    className={
                      p.enabled
                        ? "rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "rounded-full border border-slate-200 bg-slate-50 text-slate-600"
                    }
                  >
                    {p.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => openEdit(p)}>
                      Edit
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => toggleEnabled(p)}>
                      {p.enabled ? "Disable" : "Enable"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            {policies.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-600">
                  No policies yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit policy" : "Add policy"}</DialogTitle>
          </DialogHeader>

          <div className="grid gap-3">
            <div className="grid gap-1">
              <div className="text-xs font-medium text-slate-600">Name</div>
              <Input value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} />
            </div>
            <div className="grid gap-1">
              <div className="text-xs font-medium text-slate-600">Rule text</div>
              <Textarea rows={3} value={draft.ruleText} onChange={(e) => setDraft((d) => ({ ...d, ruleText: e.target.value }))} />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="grid gap-1">
                <div className="text-xs font-medium text-slate-600">Workflow type</div>
                <Select
                  value={draft.workflowType}
                  onValueChange={(v) =>
                    setDraft((d) => ({
                      ...d,
                      workflowType: v as Policy["workflowType"],
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">all</SelectItem>
                    <SelectItem value="invoice_review">invoice_review</SelectItem>
                    <SelectItem value="employee_onboarding">employee_onboarding</SelectItem>
                    <SelectItem value="customer_handoff">customer_handoff</SelectItem>
                    <SelectItem value="unknown">unknown</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <div className="text-xs font-medium text-slate-600">Severity</div>
                <Select
                  value={draft.severity}
                  onValueChange={(v) =>
                    setDraft((d) => ({ ...d, severity: v as Policy["severity"] }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">low</SelectItem>
                    <SelectItem value="medium">medium</SelectItem>
                    <SelectItem value="high">high</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <div className="text-xs font-medium text-slate-600">Enabled</div>
                <Select
                  value={draft.enabled ? "true" : "false"}
                  onValueChange={(v) => setDraft((d) => ({ ...d, enabled: v === "true" }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">true</SelectItem>
                    <SelectItem value="false">false</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={editing ? saveEdit : createPolicy}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

