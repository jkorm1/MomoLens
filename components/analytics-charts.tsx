"use client";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  PieChart,
  Pie,
} from "recharts";
import type { MomoTransaction } from "@/lib/momo-parser";
const COLORS = [
  "#0b1f3a",
  "#eab308",
  "#10b981",
  "#f43f5e",
  "#6366f1",
  "#f59e0b",
  "#14b8a6",
  "#8b5cf6",
];
const fmt = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export function AnalyticsCharts({ rows }: { rows: MomoTransaction[] }) {
  const [tab, setTab] = useState<"sent" | "received">("sent");
  const data = useMemo(() => {
    const days = new Map<
      string,
      { date: string; received: number; sent: number }
    >();
    [...rows]
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((t) => {
        const key = t.date.slice(5);
        const d = days.get(key) || { date: key, received: 0, sent: 0 };
        d[t.direction === "RECEIVED" ? "received" : "sent"] += t.amount;
        days.set(key, d);
      });
    const balances = [...rows]
      .sort(
        (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
      )
      .map((t) => ({ date: t.date.slice(5), balance: t.balanceAfter }));
    const top = new Map<
      string,
      { name: string; amount: number; count: number }
    >();
    rows
      .filter((t) => t.direction === (tab === "sent" ? "SENT" : "RECEIVED"))
      .forEach((t) => {
        const d = top.get(t.counterpartyName) || {
          name: t.counterpartyName,
          amount: 0,
          count: 0,
        };
        d.amount += t.amount;
        d.count++;
        top.set(t.counterpartyName, d);
      });
    const cats = new Map<string, number>();
    rows
      .filter((t) => t.direction === "SENT")
      .forEach((t) =>
        cats.set(t.category, (cats.get(t.category) || 0) + t.amount),
      );
    return {
      cash: [...days.values()].slice(-21),
      balance: balances.slice(-30),
      top: [...top.values()].sort((a, b) => b.amount - a.amount).slice(0, 8),
      cats: [...cats.entries()]
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value),
    };
  }, [rows, tab]);
  const axis = { fontSize: 10, fill: "#94a3b8" };
  return (
    <section className="chart-grid">
      <article className="chart-card">
        <div className="chart-title">
          <div>
            <h3>Cashflow over time</h3>
            <p>Daily movement across your wallet</p>
          </div>
          <span className="chart-legend">
            <i className="legend-in" />
            In <i className="legend-out" />
            Out
          </span>
        </div>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.cash}
              margin={{ top: 12, right: 4, left: -15, bottom: 0 }}
            >
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="date"
                tick={axis}
                tickLine={false}
                axisLine={false}
              />
              <YAxis tick={axis} tickLine={false} axisLine={false} />
              <Tooltip
                formatter={(v) => fmt(Number(v))}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #e2e8f0",
                  fontSize: 12,
                }}
              />
              <Bar
                dataKey="received"
                name="Received"
                fill="#10b981"
                radius={[3, 3, 0, 0]}
                maxBarSize={17}
              />
              <Bar
                dataKey="sent"
                name="Sent"
                fill="#f43f5e"
                radius={[3, 3, 0, 0]}
                maxBarSize={17}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
      <article className="chart-card">
        <div className="chart-title">
          <div>
            <h3>Counterparty leaders</h3>
            <p>
              {tab === "sent"
                ? "Your most frequent recipients"
                : "Your top sources of income"}
            </p>
          </div>
        </div>
        <div className="chart-tabs">
          <button
            className={tab === "sent" ? "active" : ""}
            onClick={() => setTab("sent")}
          >
            Top recipients
          </button>
          <button
            className={tab === "received" ? "active" : ""}
            onClick={() => setTab("received")}
          >
            Top senders
          </button>
        </div>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.top}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 6, bottom: 0 }}
            >
              <CartesianGrid stroke="#f1f5f9" horizontal={false} />
              <XAxis
                type="number"
                tick={axis}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={98}
                tick={{ ...axis, fontSize: 10 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip formatter={(v) => fmt(Number(v))} />
              <Bar
                dataKey="amount"
                name="Volume"
                fill="#0b1f3a"
                radius={[0, 4, 4, 0]}
                maxBarSize={17}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
      <article className="chart-card">
        <div className="chart-title">
          <div>
            <h3>Spending breakdown</h3>
            <p>Outflow by transaction category</p>
          </div>
        </div>
        <div className="donut-layout">
          <div className="donut">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.cats}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="62%"
                  outerRadius="88%"
                  paddingAngle={3}
                  stroke="none"
                >
                  {data.cats.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => fmt(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <strong>{data.cats.length}</strong>
              <span>categories</span>
            </div>
          </div>
          <div className="donut-legend">
            {data.cats.slice(0, 6).map((c, i) => (
              <div key={c.name}>
                <i style={{ background: COLORS[i % COLORS.length] }} />
                <span>{c.name}</span>
                <strong>{fmt(c.value)}</strong>
              </div>
            ))}
          </div>
        </div>
      </article>
      <article className="chart-card">
        <div className="chart-title">
          <div>
            <h3>Wallet balance trend</h3>
            <p>Running balance after each transaction</p>
          </div>
        </div>
        <div className="chart-area">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.balance}
              margin={{ top: 14, right: 8, left: -15, bottom: 0 }}
            >
              <defs>
                <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#eab308" stopOpacity={0.23} />
                  <stop offset="95%" stopColor="#eab308" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis
                dataKey="date"
                tick={axis}
                tickLine={false}
                axisLine={false}
              />
              <YAxis tick={axis} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => fmt(Number(v))} />
              <Area
                type="monotone"
                dataKey="balance"
                name="Wallet balance"
                stroke="#eab308"
                strokeWidth={2.3}
                fill="url(#balanceFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>
  );
}
