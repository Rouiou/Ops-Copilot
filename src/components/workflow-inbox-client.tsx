"use client";

import { useEffect, useMemo, useState } from "react";
import { Workflow, WorkflowStatus, WorkflowType, RiskLevel } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { buttonVariants } from "@/components/ui/button";
import { WorkflowTable } from "@/components/workflow-table";
import { EmptyState } from "@/components/empty-state";
import { LoadingState } from "@/components/loading-state";
import { toast } from "sonner";
import Link from "next/link";

type Filters = {
  search: string;
  status: WorkflowStatus | "all";
  workflowType: WorkflowType | "all";
  riskLevel: RiskLevel | "all";
  owner: string | "all";
  dateRange: "7d" | "30d" | "90d" | "all";
};

async function fetchWorkflows(filters: Filters) {
  const sp = new URLSearchParams();
  if (filters.search) sp.set("search", filters.search);
  if (filters.status !== "all") sp.set("status", filters.status);
  if (filters.workflowType !== "all") sp.set("workflowType", filters.workflowType);
  if (filters.riskLevel !== "all") sp.set("riskLevel", filters.riskLevel);
  if (filters.owner !== "all") sp.set("owner", filters.owner);
  if (filters.dateRange !== "all") {
    const now = new Date();
    const from = new Date(now);
    const days =
      filters.dateRange === "7d"
        ? 7
        : filters.dateRange === "30d"
          ? 30
          : 90;
    from.setDate(from.getDate() - days);
    sp.set("dateFrom", from.toISOString());
    sp.set("dateTo", now.toISOString());
  }

  const res = await fetch(`/api/workflows?${sp.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load workflows");
  const data = (await res.json()) as { workflows: Workflow[] };
  return data.workflows ?? [];
}

export function WorkflowInboxClient({ initialWorkflows }: { initialWorkflows: Workflow[] }) {
  const [filters, setFilters] = useState<Filters>({
    search: "",
    status: "all",
    workflowType: "all",
    riskLevel: "all",
    owner: "all",
    dateRange: "all",
  });

  const [workflows, setWorkflows] = useState<Workflow[]>(initialWorkflows);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // debounce search
  const debouncedSearch = useDebouncedValue(filters.search, 250);
  const effectiveFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setLoading(true);
    });
    fetchWorkflows(effectiveFilters)
      .then((wfs) => {
        if (!cancelled) {
          setWorkflows(wfs);
          setSelectedIds((prev) => {
            // Drop selections no longer visible after filtering.
            const next = new Set<string>();
            const visible = new Set(wfs.map((w) => w.id));
            for (const id of prev) if (visible.has(id)) next.add(id);
            return next;
          });
        }
      })
      .catch((e) => {
        if (!cancelled) toast.error(e?.message || "Failed to load workflows");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveFilters]);

  const owners = useMemo(() => {
    const set = new Set<string>();
    for (const w of initialWorkflows) set.add(w.owner);
    return Array.from(set).sort();
  }, [initialWorkflows]);

  const selectedCount = selectedIds.size;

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
      return new Set(workflows.map((w) => w.id));
    });
  }

  async function bulkDelete() {
    if (selectedIds.size === 0) return;
    const ok = window.confirm(
      `Delete ${selectedIds.size} workflow(s)? This will also delete their audit logs.`,
    );
    if (!ok) return;

    const t = toast.loading("Deleting…");
    try {
      const ids = Array.from(selectedIds);
      const res = await fetch("/api/workflows/bulk", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Failed to delete workflows");
      setWorkflows((prev) => prev.filter((w) => !selectedIds.has(w.id)));
      setSelectedIds(new Set());
      toast.success("Deleted", { id: t });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
    }
  }

  return (
    <div className="space-y-4">
      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="text-sm text-slate-700">
            <span className="font-medium">{selectedCount}</span> selected
          </div>
          <div className="flex gap-2">
            <button
              className={buttonVariants({ variant: "secondary" })}
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </button>
            <button
              className={buttonVariants({ variant: "destructive" })}
              onClick={bulkDelete}
            >
              Delete selected
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
        <div className="flex-1">
          <Input
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            placeholder="Search title or raw content…"
            className="bg-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 md:flex md:flex-row md:items-center">
          <Select
            value={filters.status}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, status: v as Filters["status"] }))
            }
          >
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="needs_review">Needs review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="exported">Exported</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.workflowType}
            onValueChange={(v) =>
              setFilters((f) => ({
                ...f,
                workflowType: v as Filters["workflowType"],
              }))
            }
          >
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="Workflow type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="invoice_review">Invoice review</SelectItem>
              <SelectItem value="employee_onboarding">Employee onboarding</SelectItem>
              <SelectItem value="customer_handoff">Customer handoff</SelectItem>
              <SelectItem value="unknown">Unknown</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.riskLevel}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, riskLevel: v as Filters["riskLevel"] }))
            }
          >
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder="Risk" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All risk</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.owner}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, owner: v as Filters["owner"] }))
            }
          >
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="Owner" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All owners</SelectItem>
              {owners.map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.dateRange}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, dateRange: v as Filters["dateRange"] }))
            }
          >
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All time</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/workflows/export"
            className={buttonVariants({ variant: "secondary" })}
          >
            Export CSV
          </a>
          <Link href="/workflows/new" className={buttonVariants({ variant: "default" })}>
            New workflow
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : workflows.length === 0 ? (
        <EmptyState
          title="No workflows match your filters"
          description="Try clearing filters or create a new workflow to see AI analysis, policy checks, and human approval."
          ctaHref="/workflows/new"
          ctaLabel="Analyze a workflow"
        />
      ) : (
        <WorkflowTable
          workflows={workflows}
          selectedIds={selectedIds}
          onToggleId={toggleId}
          onToggleAll={toggleAll}
        />
      )}
    </div>
  );
}

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

