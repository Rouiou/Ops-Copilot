"use client";

import { useState } from "react";
import { Settings } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export function SettingsClient({ initialSettings }: { initialSettings: Settings }) {
  const [s, setS] = useState<Settings>(initialSettings);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const t = toast.loading("Saving settings…");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(s),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      const data = (await res.json().catch(() => null)) as { settings?: Settings } | null;
      const next = data?.settings;
      if (next) setS(next);
      toast.success("Saved", { id: t });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm">ROI settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid gap-1">
            <div className="text-xs font-medium text-slate-600">Currency</div>
            <Select
              value={s.currency}
              onValueChange={(v) =>
                setS((prev) => ({ ...prev, currency: v as Settings["currency"] }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CAD">CAD</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1">
            <div className="text-xs font-medium text-slate-600">Hourly rate</div>
            <Input
              type="number"
              value={s.hourlyRate}
              onChange={(e) =>
                setS((prev) => ({ ...prev, hourlyRate: Number(e.target.value) }))
              }
            />
            <div className="text-xs text-slate-500">
              Used to compute estimated cost saved.
            </div>
          </div>

          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-sm">Default time saved</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid grid-cols-3 items-center gap-2">
            <div className="text-slate-600">invoice_review</div>
            <Input
              type="number"
              value={s.defaultTimeSavedMinutes.invoice_review}
              onChange={(e) =>
                setS((prev) => ({
                  ...prev,
                  defaultTimeSavedMinutes: {
                    ...prev.defaultTimeSavedMinutes,
                    invoice_review: Number(e.target.value),
                  },
                }))
              }
            />
            <div className="text-xs text-slate-500">min</div>
          </div>
          <div className="grid grid-cols-3 items-center gap-2">
            <div className="text-slate-600">employee_onboarding</div>
            <Input
              type="number"
              value={s.defaultTimeSavedMinutes.employee_onboarding}
              onChange={(e) =>
                setS((prev) => ({
                  ...prev,
                  defaultTimeSavedMinutes: {
                    ...prev.defaultTimeSavedMinutes,
                    employee_onboarding: Number(e.target.value),
                  },
                }))
              }
            />
            <div className="text-xs text-slate-500">min</div>
          </div>
          <div className="grid grid-cols-3 items-center gap-2">
            <div className="text-slate-600">customer_handoff</div>
            <Input
              type="number"
              value={s.defaultTimeSavedMinutes.customer_handoff}
              onChange={(e) =>
                setS((prev) => ({
                  ...prev,
                  defaultTimeSavedMinutes: {
                    ...prev.defaultTimeSavedMinutes,
                    customer_handoff: Number(e.target.value),
                  },
                }))
              }
            />
            <div className="text-xs text-slate-500">min</div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div>
              <div className="text-sm font-medium text-slate-900">Demo mode</div>
              <div className="text-xs text-slate-500">
                Seeds sample workflows for reliable demo flows.
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => setS((prev) => ({ ...prev, demoMode: !prev.demoMode }))}
            >
              <Badge
                variant="secondary"
                className={
                  s.demoMode
                    ? "rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "rounded-full border border-slate-200 bg-white text-slate-600"
                }
              >
                {s.demoMode ? "On" : "Off"}
              </Badge>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

