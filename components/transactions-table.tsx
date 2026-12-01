"use client";
import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  ChevronLeft,
  ChevronRight,
  ReceiptText,
} from "lucide-react";
import {
  categories,
  type MomoTransaction,
  type Category,
} from "@/lib/momo-parser";
const money = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
type SortKey = "date" | "amount" | "fee" | "balanceAfter";
export function TransactionsTable({
  rows,
  onRetag,
  search,
}: {
  rows: MomoTransaction[];
  onRetag: (id: string, category: Category) => void;
  search: string;
}) {
  const [sort, setSort] = useState<SortKey>("date"),
    [asc, setAsc] = useState(false),
    [page, setPage] = useState(1),
    [limit, setLimit] = useState(15),
    [selected, setSelected] = useState<MomoTransaction | null>(null);
  const sorted = useMemo(
    () =>
      [...rows].sort((a, b) => {
        const x = a[sort],
          y = b[sort];
        return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1);
      }),
    [rows, sort, asc],
  );
  const pages = Math.max(1, Math.ceil(sorted.length / limit));
  const visible = sorted.slice((page - 1) * limit, page * limit);
  function order(key: SortKey) {
    if (sort === key) setAsc(!asc);
    else {
      setSort(key);
      setAsc(false);
    }
    setPage(1);
  }
  return (
    <section className="ledger-card">
      <div className="section-heading ledger-heading">
        <div>
          <div className="eyebrow muted">YOUR ACTIVITY</div>
          <h2>
            Transactions <span className="row-count">{rows.length}</span>
          </h2>
        </div>
        <div className="ledger-search">
          <Search size={15} />
          <span>
            {search
              ? `Filtered by “${search}”`
              : "Click a row for receipt details"}
          </span>
        </div>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>
                <button onClick={() => order("date")}>
                  Date & time <SortIcon active={sort === "date"} asc={asc} />
                </button>
              </th>
              <th>Direction</th>
              <th>Counterparty</th>
              <th>Phone</th>
              <th>Reference</th>
              <th>Category</th>
              <th>
                <button onClick={() => order("amount")}>
                  Amount <SortIcon active={sort === "amount"} asc={asc} />
                </button>
              </th>
              <th>
                <button onClick={() => order("fee")}>
                  Fee <SortIcon active={sort === "fee"} asc={asc} />
                </button>
              </th>
              <th>
                <button onClick={() => order("balanceAfter")}>
                  Balance{" "}
                  <SortIcon active={sort === "balanceAfter"} asc={asc} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((t) => (
              <tr
                key={t.id}
                onClick={() => setSelected(t)}
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && setSelected(t)}
              >
                <td>
                  <strong>{t.date}</strong>
                  <small>{t.time}</small>
                </td>
                <td>
                  <span
                    className={`direction-badge ${t.direction.toLowerCase()}`}
                  >
                    {t.direction === "RECEIVED" ? (
                      <ArrowDownLeft size={13} />
                    ) : (
                      <ArrowUpRight size={13} />
                    )}{" "}
                    {t.direction === "RECEIVED" ? "IN" : "OUT"}
                  </span>
                </td>
                <td>
                  <strong>{t.counterpartyName}</strong>
                </td>
                <td>{t.counterpartyPhone || "—"}</td>
                <td className="reference-cell">{t.reference || "—"}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <select
                    aria-label={`Category for ${t.id}`}
                    className="category-select"
                    value={t.category}
                    onChange={(e) => onRetag(t.id, e.target.value as Category)}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </td>
                <td className={`amount-cell ${t.direction.toLowerCase()}`}>
                  {t.direction === "RECEIVED" ? "+" : "−"}
                  {money(t.amount)}
                </td>
                <td>{money(t.fee)}</td>
                <td>{money(t.balanceAfter)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && (
          <div className="empty-table">
            <div className="empty-icon">
              <ReceiptText size={21} />
            </div>
            <strong>No transactions match these filters</strong>
            <p>Try adjusting your search or reset filters.</p>
          </div>
        )}
      </div>
      <div className="table-footer">
        <span>
          Showing {rows.length ? (page - 1) * limit + 1 : 0}–
          {Math.min(page * limit, rows.length)} of {rows.length}
        </span>
        <label>
          Rows{" "}
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
          >
            <option>15</option>
            <option>30</option>
            <option>50</option>
          </select>
        </label>
        <div className="pagination">
          <button
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span>
            {page} / {pages}
          </span>
          <button
            aria-label="Next page"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div
            className="detail-modal receipt-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close"
            >
              <span>×</span>
            </button>
            <div className="receipt-symbol">
              <ReceiptText size={20} />
            </div>
            <div className="eyebrow muted">TRANSACTION RECEIPT</div>
            <h3 id="receipt-title">
              {selected.direction === "RECEIVED"
                ? "Money received"
                : "Money sent"}
            </h3>
            <div
              className={`receipt-amount ${selected.direction.toLowerCase()}`}
            >
              {selected.direction === "RECEIVED" ? "+" : "−"}
              {money(selected.amount)}
            </div>
            <div className="receipt-details">
              {[
                ["Transaction ID", selected.id],
                ["Date & time", `${selected.date} · ${selected.time}`],
                ["Counterparty", selected.counterpartyName],
                ["Phone", selected.counterpartyPhone || "—"],
                ["Reference", selected.reference],
                ["Category", selected.category],
                ["Transaction fee", money(selected.fee)],
                ["Balance after", money(selected.balanceAfter)],
              ].map(([k, v]) => (
                <div key={k}>
                  <span>{k}</span>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <button
              className="outline-button full-button"
              onClick={() => setSelected(null)}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
function SortIcon({ active, asc }: { active: boolean; asc: boolean }) {
  return active ? (
    asc ? (
      <ChevronUp size={13} />
    ) : (
      <ChevronDown size={13} />
    )
  ) : null;
}
