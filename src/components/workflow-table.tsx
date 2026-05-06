"use client";

import Link from "next/link";
import { Workflow } from "@/lib/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { RiskBadge } from "@/components/risk-badge";
import { workflowTypeLabel } from "@/lib/workflow-ui";

function formatDateTimeUtc(isoLike: string) {
  const d = new Date(isoLike);
  if (Number.isNaN(d.getTime())) return isoLike;
  // Stable across server/client regardless of locale/timezone.
  // Example: 2026-05-06 08:20:53 (UTC)
  const iso = d.toISOString().replace("T", " ").slice(0, 19);
  return `${iso} (UTC)`;
}

export function WorkflowTableSelectable({
  workflows,
  selectedIds,
  onToggleId,
  onToggleAll,
}: {
  workflows: Workflow[];
  selectedIds?: Set<string>;
  onToggleId?: (id: string) => void;
  onToggleAll?: (next: boolean) => void;
}) {
  const selectable = Boolean(selectedIds && onToggleId);
  const allSelected =
    selectable && workflows.length > 0
      ? workflows.every((w) => selectedIds!.has(w.id))
      : false;
  return (
    <div className="overflow-auto rounded-2xl border border-slate-200 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            {selectable && (
              <TableHead className="w-[40px]">
                <input
                  aria-label="Select all"
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) => onToggleAll?.(e.target.checked)}
                />
              </TableHead>
            )}
            <TableHead>ID</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>Owner</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Risk</TableHead>
            <TableHead>Time saved</TableHead>
            <TableHead>Created</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {workflows.map((w) => (
            <TableRow key={w.id} className="hover:bg-slate-50">
              {selectable && (
                <TableCell className="w-[40px]">
                  <input
                    aria-label={`Select ${w.id}`}
                    type="checkbox"
                    checked={selectedIds!.has(w.id)}
                    onChange={() => onToggleId?.(w.id)}
                  />
                </TableCell>
              )}
              <TableCell className="font-mono text-[11px]">
                <Link
                  href={`/workflows/${w.id}`}
                  className="underline underline-offset-2"
                >
                  {w.id}
                </Link>
              </TableCell>
              <TableCell className="text-sm text-slate-700">
                {workflowTypeLabel(w.workflowType)}
              </TableCell>
              <TableCell className="max-w-[260px] truncate text-sm">
                {w.title}
              </TableCell>
              <TableCell className="text-sm text-slate-600">
                {w.sourceType}
              </TableCell>
              <TableCell className="text-sm text-slate-600">
                {w.owner}
              </TableCell>
              <TableCell>
                <StatusBadge status={w.status} />
              </TableCell>
              <TableCell>
                <RiskBadge risk={w.riskLevel} />
              </TableCell>
              <TableCell className="text-sm text-slate-700">
                {w.estimatedTimeSavedMinutes} min
              </TableCell>
              <TableCell className="text-xs text-slate-500">
                {formatDateTimeUtc(w.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function WorkflowTable(props: {
  workflows: Workflow[];
  selectedIds?: Set<string>;
  onToggleId?: (id: string) => void;
  onToggleAll?: (next: boolean) => void;
}) {
  return <WorkflowTableSelectable {...props} />;
}

