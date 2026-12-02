"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  CloudUpload,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  LockKeyhole,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { LoginGate } from "@/components/login-gate";
import { PdfUploader } from "@/components/pdf-uploader";
import { KpiCards } from "@/components/kpi-cards";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { TransactionsTable } from "@/components/transactions-table";
import {
  makeSampleTransactions,
  categories,
  type Category,
  type MomoTransaction,
} from "@/lib/momo-parser";
import {
  clearTransactions,
  loadTransactions,
  saveTransactions,
} from "@/lib/storage";
import { downloadCsv, downloadPdf } from "@/lib/report-generator";
const money = (n: number) =>
  `GH₵ ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
type DatePreset =
  | "All time"
  | "Last 7 days"
  | "Last 30 days"
  | "This month"
  | "Last month"
  | "Custom";
export function MoMoLens({ initialSubscriber }: { initialSubscriber: string }) {
  const [subscriber, setSubscriber] = useState(initialSubscriber),
    [rows, setRows] = useState<MomoTransaction[]>([]),
    [ready, setReady] = useState(false),
    [preset, setPreset] = useState<DatePreset>("All time"),
    [direction, setDirection] = useState("All transactions"),
    [person, setPerson] = useState(""),
    [reference, setReference] = useState(""),
    [category, setCategory] = useState("All categories"),
    [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [exportOpen, setExportOpen] = useState(false),
    [mobileMenu, setMobileMenu] = useState(false),
    [notice, setNotice] = useState("");
  useEffect(() => {
    if (!subscriber) return;
    void loadTransactions().then((data) => {
      setRows(data);
      setReady(true);
    });
  }, [subscriber]);
  useEffect(() => {
    if (ready) void saveTransactions(rows);
  }, [rows, ready]);
  const unlock = (name: string) => {
    setSubscriber(name);
    setReady(true);
  };
  const reset = () => {
    setPreset("All time");
    setDirection("All transactions");
    setPerson("");
    setReference("");
    setCategory("All categories");
    setStart("");
    setEnd("");
  };
  const filtered = useMemo(() => {
    const now = new Date();
    let from = "",
      to = "";
    if (preset === "Last 7 days") {
      const d = new Date(now);
      d.setDate(d.getDate() - 6);
      from = d.toISOString().slice(0, 10);
      to = now.toISOString().slice(0, 10);
    }
    if (preset === "Last 30 days") {
      const d = new Date(now);
      d.setDate(d.getDate() - 29);
      from = d.toISOString().slice(0, 10);
      to = now.toISOString().slice(0, 10);
    }
    if (preset === "This month") {
      from = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .slice(0, 10);
      to = now.toISOString().slice(0, 10);
    }
    if (preset === "Last month") {
      from = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        .toISOString()
        .slice(0, 10);
      to = new Date(now.getFullYear(), now.getMonth(), 0)
        .toISOString()
        .slice(0, 10);
    }
    if (preset === "Custom") {
      from = start;
      to = end;
    }
    return rows.filter(
      (t) =>
        (!from || t.date >= from) &&
        (!to || t.date <= to) &&
        (direction === "All transactions" ||
          (direction === "Money received"
            ? t.direction === "RECEIVED"
            : t.direction === "SENT")) &&
        (!person ||
          `${t.counterpartyName} ${t.counterpartyPhone}`
            .toLowerCase()
            .includes(person.toLowerCase())) &&
        (!reference ||
          t.reference.toLowerCase().includes(reference.toLowerCase())) &&
        (category === "All categories" || t.category === category),
    );
  }, [rows, preset, direction, person, reference, category, start, end]);
  const received = filtered
      .filter((t) => t.direction === "RECEIVED")
      .reduce((s, t) => s + t.amount, 0),
    sent = filtered
      .filter((t) => t.direction === "SENT")
      .reduce((s, t) => s + t.amount, 0),
    fees = filtered.reduce((s, t) => s + t.fee, 0);
  const spotlight = person
    ? rows.filter((t) =>
        `${t.counterpartyName} ${t.counterpartyPhone}`
          .toLowerCase()
          .includes(person.toLowerCase()),
      )
    : [];
  const sentTo = spotlight
      .filter((t) => t.direction === "SENT")
      .reduce((s, t) => s + t.amount, 0),
    receivedFrom = spotlight
      .filter((t) => t.direction === "RECEIVED")
      .reduce((s, t) => s + t.amount, 0);
  const refTotal = reference
    ? rows
        .filter((t) =>
          t.reference.toLowerCase().includes(reference.toLowerCase()),
        )
        .reduce((s, t) => s + t.amount, 0)
    : 0;
  const addRows = (incoming: MomoTransaction[]) => {
    const importingStatement = incoming.some((t) => t.source === "statement");
    setRows((prev) => {
      const existing = importingStatement
        ? prev.filter(
            (t) =>
              t.source !== "sample" &&
              !/^MM202610(?:[0-6]\d|7[0-7])$/.test(t.id),
          )
        : prev;
      const map = new Map(existing.map((t) => [t.id, t]));
      incoming.forEach((t) => map.set(t.id, t));
      return [...map.values()].sort((a, b) => b.date.localeCompare(a.date));
    });
    setNotice(
      importingStatement
        ? `${incoming.length} statement transactions imported using dates from the PDF. Demo sample rows were removed.`
        : `${incoming.length} sample transactions added. Duplicate transaction IDs were updated.`,
    );
  };
  const retag = useCallback(
    (id: string, cat: Category) =>
      setRows((prev) =>
        prev.map((t) => (t.id === id ? { ...t, category: cat } : t)),
      ),
    [],
  );
  async function signOut() {
    await fetch("/api/auth", { method: "DELETE" });
    setSubscriber("");
    setRows([]);
    setReady(false);
  }
  async function clearData() {
    if (
      !window.confirm(
        "Clear all locally stored MoMo transactions? This cannot be undone.",
      )
    )
      return;
    await clearTransactions();
    setRows([]);
    setNotice("Your local transaction data has been cleared.");
  }
  const filterSummary = {
    date: preset === "Custom" ? `${start || "—"} to ${end || "—"}` : preset,
    direction,
    person,
    reference,
    category,
  };
  if (!subscriber) return <LoginGate onUnlock={unlock} />;
  if (!ready)
    return (
      <main className="loading-screen">
        <div className="brand light-brand">
          <img
            src="/logo.png"
            alt="MoMoLens"
            className="brand-logo"
            style={{ width: "50px", height: "50px" }}
          />
          <span>
            MoMo<span className="brand-accent">Lens</span>
          </span>
        </div>
        <p>Opening your private workspace…</p>
      </main>
    );
  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <a className="brand" href="#overview">
          <img
            src="/logo.png"
            alt="MoMoLens"
            className="brand-logo"
            style={{ width: "50px", height: "50px" }}
          />
          <span>
            MoMo<span className="brand-accent">Lens</span>
          </span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          <a className="nav-item active" href="#overview">
            <BarChart3 size={17} />
            Overview
          </a>
          <a className="nav-item" href="#transactions">
            <Activity size={17} />
            Transactions<span className="nav-count">{rows.length}</span>
          </a>
          <a className="nav-item" href="#statements">
            <CloudUpload size={17} />
            Statements
          </a>
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card">
            <ShieldCheck size={17} />
            <div>
              <strong>Private by design</strong>
              <span>Your data stays on this device.</span>
            </div>
          </div>
          <button className="side-action" onClick={() => void clearData()}>
            <Trash2 size={15} />
            Clear stored data
          </button>
          <button className="side-action" onClick={() => void signOut()}>
            <LogOut size={15} />
            Sign out
          </button>
          <div className="profile-row">
            <div className="avatar">{subscriber.slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{subscriber}</strong>
              <span>MoMoLens member</span>
            </div>
            <LockKeyhole size={15} className="profile-lock" />
          </div>
        </div>
      </aside>
      <section className="main-column">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            <span>Workspace</span>
            <span>/</span>
            <strong>Overview</strong>
          </div>
          <div className="top-actions">
            <span className="local-badge">
              <span />
              Local data only
            </span>
            <div className="export-wrap">
              <button
                className="primary-button export-button"
                onClick={() => setExportOpen(!exportOpen)}
              >
                <Download size={16} />
                Export filtered report
                <ChevronDown size={14} />
              </button>
              {exportOpen && (
                <div className="export-menu">
                  <button
                    onClick={() => {
                      void downloadPdf(filtered, subscriber, filterSummary);
                      setExportOpen(false);
                    }}
                  >
                    <FileText size={16} />
                    <span>
                      <strong>Executive PDF report</strong>
                      <small>Summary and itemized transactions</small>
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      downloadCsv(filtered);
                      setExportOpen(false);
                    }}
                  >
                    <FileSpreadsheet size={16} />
                    <span>
                      <strong>Filtered CSV spreadsheet</strong>
                      <small>Ready for accounting</small>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="content" id="overview">
          <div className="page-heading">
            <div>
              <div className="eyebrow muted">
                {new Date()
                  .toLocaleDateString("en-GH", {
                    weekday: "long",
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })
                  .toUpperCase()}
              </div>
              <h1>
                Good morning, {subscriber.split(" ")[0]}{" "}
                <Sparkles className="wave" size={16} aria-hidden="true" />
              </h1>
              <p>Your mobile money, with a little more clarity.</p>
            </div>
            <div className="heading-wallet">
              <div className="wallet-icon">
                <Wallet size={19} />
              </div>
              <div>
                <span>Wallet activity</span>
                <strong>{rows.length} transactions</strong>
              </div>
            </div>
          </div>
          <section className="upload-card" id="statements">
            <div className="upload-card-heading">
              <div>
                <div className="upload-card-icon">
                  <CloudUpload size={19} />
                </div>
                <div>
                  <h2>Bring in a statement</h2>
                  <p>Import a PDF or explore with a sample wallet.</p>
                </div>
              </div>
              <button
                className="sample-button"
                onClick={() => addRows(makeSampleTransactions())}
              >
                <Sparkles size={15} />
                Load realistic sample
              </button>
            </div>
            <PdfUploader onParsed={addRows} />
            {notice && (
              <div className="notice">
                <Check size={15} />
                {notice}
                <button
                  onClick={() => setNotice("")}
                  aria-label="Dismiss message"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            <p className="privacy-caption">
              <ShieldCheck size={13} />
              Your PDF is parsed entirely in this browser. No statement data
              leaves your device.
            </p>
          </section>
          <div className="filters-card">
            <div className="filter-header">
              <div>
                <Filter size={16} />
                <strong>Filters</strong>
                <span>{filtered.length} results</span>
              </div>
              <button className="text-button" onClick={reset}>
                <RefreshCw size={13} />
                Reset all
              </button>
            </div>
            <div className="preset-row">
              {(
                [
                  "All time",
                  "Last 7 days",
                  "Last 30 days",
                  "This month",
                  "Last month",
                  "Custom",
                ] as DatePreset[]
              ).map((p) => (
                <button
                  key={p}
                  className={`preset-pill ${preset === p ? "selected" : ""}`}
                  onClick={() => setPreset(p)}
                >
                  {p === "Custom" && <CalendarDays size={13} />} {p}
                </button>
              ))}
            </div>
            {preset === "Custom" && (
              <div className="date-range">
                <label>
                  From
                  <input
                    type="date"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </label>
                <label>
                  To
                  <input
                    type="date"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </label>
              </div>
            )}
            <div className="filter-controls">
              <div className="direction-pills">
                {["All transactions", "Money received", "Money sent"].map(
                  (d) => (
                    <button
                      key={d}
                      className={direction === d ? "active" : ""}
                      onClick={() => setDirection(d)}
                    >
                      {d === "Money received" && <ArrowDownLeft size={13} />}
                      {d === "Money sent" && <ArrowUpRight size={13} />}
                      {d}
                    </button>
                  ),
                )}
              </div>
              <label className="search-field">
                <Search size={15} />
                <input
                  value={person}
                  onChange={(e) => setPerson(e.target.value)}
                  placeholder="Person or phone"
                  aria-label="Search person or phone"
                />
                {person && (
                  <button
                    onClick={() => setPerson("")}
                    aria-label="Clear person search"
                  >
                    <X size={13} />
                  </button>
                )}
              </label>
              <label className="search-field reference-search">
                <FileText size={15} />
                <input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Search reference"
                  aria-label="Search reference"
                />
                {reference && (
                  <span className="filter-total">{money(refTotal)}</span>
                )}
              </label>
              <select
                className="filter-select"
                aria-label="Filter by category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>All categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          {person && spotlight.length > 0 && (
            <section className="spotlight">
              <div className="spotlight-identity">
                <div className="spotlight-avatar">
                  {spotlight[0].counterpartyName.slice(0, 1)}
                </div>
                <div>
                  <span>COUNTERPARTY SPOTLIGHT</span>
                  <strong>{spotlight[0].counterpartyName}</strong>
                  <small>{spotlight[0].counterpartyPhone}</small>
                </div>
              </div>
              <div className="spotlight-stat">
                <span>Sent to them</span>
                <strong className="rose-text">{money(sentTo)}</strong>
              </div>
              <div className="spotlight-stat">
                <span>Received from them</span>
                <strong className="green-text">{money(receivedFrom)}</strong>
              </div>
              <div className="spotlight-stat">
                <span>Net with them</span>
                <strong>{money(receivedFrom - sentTo)}</strong>
              </div>
              <div className="spotlight-stat">
                <span>Activity</span>
                <strong>{spotlight.length} transactions</strong>
                <small>
                  {spotlight.at(-1)?.date} — {spotlight[0]?.date}
                </small>
              </div>
            </section>
          )}
          <KpiCards
            received={received}
            sent={sent}
            fees={fees}
            inCount={filtered.filter((t) => t.direction === "RECEIVED").length}
            outCount={filtered.filter((t) => t.direction === "SENT").length}
          />
          <div className="section-label">
            <div>
              <span className="section-kicker">YOUR MONEY, IN FOCUS</span>
              <h2>Financial overview</h2>
            </div>
            <span className="period-label">
              <CalendarDays size={14} />
              {preset}
            </span>
          </div>
          {rows.length ? (
            <AnalyticsCharts rows={filtered} />
          ) : (
            <div className="welcome-state">
              <div className="welcome-icon">
                <BarChart3 size={24} />
              </div>
              <h3>Your financial picture starts here</h3>
              <p>
                Load the realistic sample statement above or import your MTN
                MoMo PDF to explore your cashflow.
              </p>
              <button
                className="primary-button"
                onClick={() => addRows(makeSampleTransactions())}
              >
                <Sparkles size={15} />
                Explore sample dashboard
                <ArrowRight size={15} />
              </button>
            </div>
          )}
          <div id="transactions">
            <TransactionsTable
              rows={filtered}
              onRetag={retag}
              search={person || reference}
            />
          </div>
          <footer className="app-footer">
            <span>MoMoLens</span>
            <span>Ghanaian cedi · GHS</span>
            <span>
              <ShieldCheck size={13} /> Your financial data stays on this device
            </span>
          </footer>
        </div>
      </section>
      {mobileMenu && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
        />
      )}
    </main>
  );
}
