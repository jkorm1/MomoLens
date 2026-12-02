"use client";
import { useRef, useState } from "react";
import { FileUp, FileText, LoaderCircle, X } from "lucide-react";
import { parseStatement, type MomoTransaction } from "@/lib/momo-parser";
export function PdfUploader({
  onParsed,
}: {
  onParsed: (rows: MomoTransaction[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [passwordPrompt, setPasswordPrompt] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  async function parse(files: FileList | File[], pass?: string) {
    const pdfs = Array.from(files).filter(
      (f) =>
        f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
    );
    if (!pdfs.length) {
      setMessage("Please choose a PDF statement.");
      return;
    }
    setBusy(true);
    setMessage("");
    let all: MomoTransaction[] = [];
    for (const file of pdfs) {
      try {
        all = all.concat(await parseStatement(file, pass));
      } catch (e) {
        if (
          e instanceof Error &&
          (/password|encrypted/i.test(e.message) ||
            e.name === "PasswordException")
        ) {
          setPasswordPrompt(file);
          setBusy(false);
          return;
        }
        setMessage(
          `${file.name}: ${e instanceof Error ? e.message : "Could not read this PDF"}`,
        );
      }
    }
    if (all.length) {
      onParsed(all);
      const dates = all.map((row) => row.date).sort();
      const dateRange =
        dates[0] === dates.at(-1) ? dates[0] : `${dates[0]} – ${dates.at(-1)}`;
      setMessage(
        `${all.length} transactions extracted from ${pdfs.length} statement${pdfs.length > 1 ? "s" : ""} · statement dates ${dateRange}.`,
      );
    } else if (!message)
      setMessage(
        "No transaction rows with valid dates were found. Make sure this is a text-based MTN MoMo PDF statement; no sample dates were added.",
      );
    setBusy(false);
  }
  return (
    <>
      <div
        className={`upload-zone ${drag ? "is-dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void parse(e.dataTransfer.files);
        }}
      >
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          multiple
          hidden
          onChange={(e) => e.target.files && void parse(e.target.files)}
        />
        <div className="upload-icon">
          <FileUp size={21} />
        </div>
        <div>
          <strong>Drop your MoMo statement here</strong>
          <p>PDF files · multiple statements supported</p>
        </div>
        <button
          className="outline-button compact"
          onClick={() => input.current?.click()}
          disabled={busy}
        >
          {busy ? <LoaderCircle className="spin" size={15} /> : "Choose PDF"}
        </button>
      </div>
      {message && (
        <p className="upload-message">
          <FileText size={15} />
          {message}
        </p>
      )}
      {passwordPrompt && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="detail-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-title"
          >
            <button
              className="modal-close"
              onClick={() => setPasswordPrompt(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <div className="login-icon">
              <LockIcon />
            </div>
            <h3 id="password-title">Password-protected PDF</h3>
            <p>
              Enter the password for {passwordPrompt.name}. It is used only in
              your browser.
            </p>
            <input
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="PDF password"
            />
            <button
              className="primary-button"
              onClick={() => {
                const f = passwordPrompt;
                setPasswordPrompt(null);
                void parse([f], password);
              }}
            >
              Unlock &amp; parse
            </button>
          </div>
        </div>
      )}
    </>
  );
}
function LockIcon() {
  return <FileText size={19} />;
}
