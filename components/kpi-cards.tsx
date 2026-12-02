import {
  ArrowDownLeft,
  ArrowUpRight,
  Activity,
  ReceiptText,
} from "lucide-react";
export function KpiCards({
  received,
  sent,
  fees,
  inCount,
  outCount,
}: {
  received: number;
  sent: number;
  fees: number;
  inCount: number;
  outCount: number;
}) {
  const net = received - sent;
  const money = (n: number) =>
    `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const cards = [
    {
      label: "Money received",
      value: money(received),
      count: `${inCount} transactions`,
      icon: ArrowDownLeft,
      tone: "green",
    },
    {
      label: "Money sent",
      value: money(sent),
      count: `${outCount} transactions`,
      icon: ArrowUpRight,
      tone: "rose",
    },
    {
      label: "Net cashflow",
      value: `${net >= 0 ? "+" : "−"}${money(Math.abs(net)).replace("GH₵ ", "")}`,
      count: net >= 0 ? "Positive cashflow" : "Net outflow",
      icon: Activity,
      tone: net >= 0 ? "green" : "rose",
    },
    {
      label: "Fees & E-Levy",
      value: money(fees),
      count: `${((fees / (received + sent || 1)) * 100).toFixed(2)}% of volume`,
      icon: ReceiptText,
      tone: "amber",
    },
  ];
  return (
    <section className="kpi-grid" aria-label="Financial summary">
      {cards.map((c) => (
        <article className="kpi-card" key={c.label}>
          <div className="kpi-top">
            <span>{c.label}</span>
            <span className={`kpi-icon ${c.tone}`}>
              <c.icon size={17} />
            </span>
          </div>
          <strong className="kpi-value">{c.value}</strong>
          <span className="kpi-count">{c.count}</span>
        </article>
      ))}
    </section>
  );
}
