"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export function GeneratedMessageBox({ workflowId }: { workflowId: string }) {
  const [message, setMessage] = useState<string>("");
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    const t = toast.loading("Generating manager message…");
    try {
      const res = await fetch(`/api/workflows/${workflowId}/generate-message`, {
        method: "POST",
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(err?.error || "Failed to generate message");
      }
      const data = (await res.json().catch(() => null)) as
        | { message?: string }
        | null;
      setMessage(data?.message ?? "");
      toast.success("Message ready to copy", { id: t });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed", { id: t });
    } finally {
      setLoading(false);
    }
  }

  function copy() {
    if (!message) return;
    navigator.clipboard.writeText(message).catch(() => {});
    toast.success("Copied to clipboard");
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-sm font-medium">Manager message</CardTitle>
        <Button size="sm" variant="outline" onClick={handleGenerate} disabled={loading}>
          {loading ? "Generating…" : "Generate"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        <Textarea
          readOnly
          rows={6}
          value={message}
          placeholder="Generate a manager-friendly approval message from the workflow data."
          className="font-mono text-xs"
        />
        <Button size="sm" variant="secondary" onClick={copy} disabled={!message}>
          Copy message
        </Button>
      </CardContent>
    </Card>
  );
}

