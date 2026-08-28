"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function RevenueChart({ data }: { data: { date: string; kes: number }[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00E676" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#00E676" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="date"
            tick={{ fill: "#8A97B4", fontSize: 10 }}
            tickFormatter={(d: string) => d.slice(5)}
            axisLine={{ stroke: "#1E2A44" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#8A97B4", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={54}
          />
          <Tooltip
            formatter={(v) => [`KSh ${Number(v).toLocaleString()}`, "Revenue"]}
          />
          <Area
            type="monotone"
            dataKey="kes"
            stroke="#00E676"
            strokeWidth={2}
            fill="url(#rev)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
