"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, ListChecks, ShieldCheck, Settings2 } from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workflows", label: "Workflows", icon: ListChecks },
  { href: "/policies", label: "Policies", icon: ShieldCheck },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-col border-r bg-white/80 px-4 py-6 text-sm shadow-sm lg:flex">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-2xl bg-slate-900 text-slate-50 text-sm font-semibold shadow-sm">
              OC
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight">Ops Copilot</span>
              <span className="text-xs text-slate-500">
                Automate internal workflows
              </span>
            </div>
          </Link>
        </div>
        <nav className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || (item.href !== "/dashboard" && pathname?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors",
                  "data-[active=true]:bg-slate-900 data-[active=true]:text-slate-50",
                )}
                data-active={active}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-4 border-t pt-4 text-xs text-slate-500">
          <div>Hackathon MVP · AI Powered</div>
          <div className="mt-1">
            Estimated savings are calculated from time saved per workflow and hourly ops cost.
          </div>
        </div>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white/80 px-4 py-3 shadow-sm backdrop-blur lg:px-8">
          <Link href="/dashboard" className="text-sm font-semibold tracking-tight lg:hidden">
            Ops Copilot
          </Link>
          <div className="hidden flex-col text-sm text-slate-600 lg:flex">
            <span className="font-medium">Ops Copilot</span>
            <span className="text-xs text-slate-500">
              Automate repetitive internal workflows with policy-aware AI.
            </span>
          </div>
          <div className="text-xs text-slate-500">
            Human approval is required for medium and high-risk workflows.
          </div>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

