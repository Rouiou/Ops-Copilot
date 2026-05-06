"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function SavingsTrendChart({
  savingsTrend,
}: {
  savingsTrend: { day: string; hours: number }[];
}) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={savingsTrend} margin={{ left: 6, right: 6 }}>
          <defs>
            <linearGradient id="hoursFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0f172a" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#0f172a" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="day" fontSize={12} />
          <YAxis fontSize={12} />
          <Tooltip />
          <Area
            type="monotone"
            dataKey="hours"
            stroke="#0f172a"
            strokeWidth={2}
            fill="url(#hoursFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WorkflowsByTypeChart({
  workflowsByType,
}: {
  workflowsByType: { type: string; count: number }[];
}) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={workflowsByType}>
          <XAxis dataKey="type" fontSize={12} />
          <YAxis allowDecimals={false} fontSize={12} />
          <Tooltip />
          <Bar dataKey="count" fill="#0f172a" radius={[10, 10, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function WorkflowsByStatusChart({
  workflowsByStatus,
}: {
  workflowsByStatus: { status: string; count: number }[];
}) {
  const chartColors = ["#0f172a", "#334155", "#64748b", "#94a3b8", "#e11d48"];
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={workflowsByStatus}
            dataKey="count"
            nameKey="status"
            outerRadius={90}
          >
            {workflowsByStatus.map((_, idx) => (
              <Cell key={idx} fill={chartColors[idx % chartColors.length]} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

