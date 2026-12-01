export type Category =
  | "Transfers"
  | "Merchant & MoMoPay"
  | "Airtime & Data"
  | "Utilities & Bills"
  | "Cash In / Out"
  | "Fuel & Transport"
  | "Food & Supplies"
  | "Fees & Levies"
  | "Uncategorized"

export type MomoTransaction = {
  id: string
  date: string
  time: string
  source?: "sample" | "statement"
  type: "TRANSFER" | "PAYMENT" | "CASH_OUT" | "CASH_IN" | "AIRTIME_DATA" | "FEE" | "OTHER"
  direction: "RECEIVED" | "SENT"
  counterpartyName: string
  counterpartyPhone: string
  amount: number
  fee: number
  balanceAfter: number
  reference: string
  category: Category
}

export const categories: Category[] = [
  "Transfers",
  "Merchant & MoMoPay",
  "Airtime & Data",
  "Utilities & Bills",
  "Cash In / Out",
  "Fuel & Transport",
  "Food & Supplies",
  "Fees & Levies",
  "Uncategorized",
]

export function classifyCategory(text: string): Category {
  const s = text.toLowerCase()
  if (/ecg|electric|water|telecel bill|utility/.test(s)) return "Utilities & Bills"
  if (/airtime|data bundle|telecel data/.test(s)) return "Airtime & Data"
  if (/fuel|petrol|uber|bolt|indrive|transport|taxi/.test(s)) return "Fuel & Transport"
  if (/food|market|suppl|provision|shop|inventory/.test(s)) return "Food & Supplies"
  if (/fee|levy|e-levy/.test(s)) return "Fees & Levies"
  if (/cash in|cash out|withdraw|deposit/.test(s)) return "Cash In / Out"
  if (/momopay|merchant|payment|store|restaurant/.test(s)) return "Merchant & MoMoPay"
  if (/transfer|sent|received|salary|kwame|ama|kofi/.test(s)) return "Transfers"
  return "Uncategorized"
}

// ---------------------------------------------------------------------------
// Sample data (unchanged)
// ---------------------------------------------------------------------------

const names = ["Kwame Mensah", "Ama Serwaa", "Kofi Asare", "Akosua Boateng", "Yaw Osei", "Abena Owusu", "Kojo Antwi", "Efua Sarpong", "Nana Yeboah", "Adwoa Frimpong", "ECG Power", "Telecel Ghana", "Shell Ridge", "Market Supplies", "Bolt Ghana"]
const refs = ["Stock for Osu shop", "Weekly sales settlement", "ECG prepaid meter", "Telecel data bundle", "Fuel for delivery van", "MoMoPay - Melcom", "Salary payment", "Market supplies", "Lunch meeting", "Delivery charge", "Family support", "Customer order 1042", "Cash withdrawal", "Business transfer", "Water bill"]

export function makeSampleTransactions(): MomoTransaction[] {
  const rows: MomoTransaction[] = []
  const now = new Date()
  for (let i = 0; i < 78; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - (i % 60))
    const name = names[(i * 7 + 3) % names.length]
    const reference = refs[(i * 11 + 2) % refs.length]
    const incoming = i % 4 === 0 || i % 9 === 0
    const amount = Number((18 + ((i * 137) % 2400) + ((i * 17) % 100) / 100).toFixed(2))
    const fee = incoming ? 0 : Number((i % 3 === 0 ? 0.5 : 0.2).toFixed(2))
    rows.push({
      id: `DEMO-MM-${i}`,
      date: d.toISOString().slice(0, 10),
      time: `${String(8 + (i % 12)).padStart(2, "0")}:${String((i * 7) % 60).padStart(2, "0")}:00`,
      source: "sample",
      type: /airtime|data/i.test(reference)
        ? "AIRTIME_DATA"
        : /cash withdrawal/i.test(reference)
          ? "CASH_OUT"
          : /momopay/i.test(reference)
            ? "PAYMENT"
            : "TRANSFER",
      direction: incoming ? "RECEIVED" : "SENT",
      counterpartyName: name,
      counterpartyPhone: `0${[24, 55, 59, 20, 27][i % 5]}${String(1000000 + ((i * 7919) % 8999999)).slice(0, 7)}`,
      amount,
      fee,
      balanceAfter: Number((3200 + i * 19 + (incoming ? amount : -amount)).toFixed(2)),
      reference,
      category: classifyCategory(reference),
    })
  }
  return rows
}

// ---------------------------------------------------------------------------
// Statement parsing
// ---------------------------------------------------------------------------

const statementDateTimePattern =
  /(\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})\s*(\d{1,2}:\d{2}(?::\d{2})?)/i

const monthNumbers: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
}

function normalizeStatementDate(value: string): string | null {
  const normalized = value.trim()
  const namedDate = normalized.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/)
  let year: number, month: number, day: number
  if (namedDate) {
    day = Number(namedDate[1])
    month = monthNumbers[namedDate[2].slice(0, 3).toLowerCase()] || 0
    year = Number(namedDate[3])
  } else {
    const parts = normalized.split(/[./-]/).map(Number)
    if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) return null
    ;[year, month, day] = parts[0] > 999 ? parts : [parts[2], parts[1], parts[0]]
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

type Piece = { x: number; y: number; text: string }
type Layout = { party: number; reference: number; amount?: number }

const TOL = 6
const dateStart =
  /^\s*(?:\d{4}[./-]\d{1,2}[./-]\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/
const footerLine = /^\s*(?:Page\s+\d+\s+of\s+\d+|Disclaimer|MTN\s*\(PTY\)\s*LTD|Website:)/i

const join = (pieces: Piece[]) => pieces.map((p) => p.text).join(" ").replace(/\s+/g, " ").trim()
const round2 = (n: number) => Number(n.toFixed(2))

// A piece made only of amounts / GHS / long digit strings (transaction IDs) belongs to the money columns.
const isMoneyText = (text: string) =>
  text.replace(/(?:GHS|GH₵)|[+-]?\s*[\d,]+\.\d{2}|\b\d{10,}\b/gi, "").trim() === ""

function findLayout(pieces: Piece[]): Layout | null {
  const xOf = (re: RegExp) => pieces.find((p) => re.test(p.text))?.x
  const party = xOf(/^To\/From/i)
  const reference = xOf(/^Reference$/i)
  if (party === undefined || reference === undefined) return null
  return { party, reference, amount: xOf(/^Amount$/i) }
}

function parseStatementRow(
  pieces: Piece[],
  layout: Layout,
  fileName: string,
  page: number,
  index: number,
): MomoTransaction | null {
  const amountCut = layout.amount !== undefined ? layout.amount - 20 : Infinity
  const left: Piece[] = []
  const party: Piece[] = []
  const money: Piece[] = []
  const ref: Piece[] = []

  for (const p of pieces) {
    if (p.x >= layout.reference - TOL) ref.push(p)
    else if (p.x >= amountCut || isMoneyText(p.text)) money.push(p)
    else if (p.x < layout.party - TOL) left.push(p)
    else party.push(p)
  }

  // Date, time and payment type
  const leftText = join(left)
  const dt = statementDateTimePattern.exec(leftText)
  if (!dt) return null
  const date = normalizeStatementDate(dt[1])
  if (!date) return null
  const time = dt[2].length === 5 ? `${dt[2]}:00` : dt[2]
  const typeText = leftText.replace(dt[0], " ").replace(/\s+/g, " ").trim()

  // Amount, transaction ID, fees, tax, balance
  const moneyText = join(money)
  const decimals = [...moneyText.matchAll(/([+-])?\s*(?:GH₵|GHS)?\s*([\d,]+\.\d{2})/gi)]
  if (decimals.length < 2) return null
  const toNum = (m: RegExpMatchArray) => Number(m[2].replaceAll(",", ""))
  const amount = toNum(decimals[0])
  const balanceAfter = toNum(decimals[decimals.length - 1])
  const fee = round2(decimals.slice(1, -1).reduce((sum, m) => sum + toNum(m), 0)) // fees + tax (E-levy)
  const transactionId = moneyText.match(/\b\d{8,}\b/)?.[0]

// Counterparty: phone (possibly wrapped over lines) + name
  // The number wraps over several lines and the name sits beside it, so lines interleave
  // ("+233 25 70" / "OWEN SMITH" / "47 74 1" / "BENTIL"). Split every piece into its leading
  // digits (phone fragment) and the rest (name), then check the digits form a real phone number.
  // Counterparty: split into word tokens; digit-only tokens are phone fragments
let phoneDigits = ""
const nameBits: string[] = []
for (const p of party) {
  for (const tok of p.text.split(/\s+/)) {
    if (/^\+?[\d-]+$/.test(tok)) phoneDigits += tok.replace(/\D/g, "")
    else if (tok) nameBits.push(tok)
  }
}

let counterpartyPhone = ""
let partyName = nameBits.join(" ")

if (/^233\d{9}$/.test(phoneDigits)) {
  counterpartyPhone = `0${phoneDigits.slice(3)}`
} else if (/^0\d{9}$/.test(phoneDigits)) {
  counterpartyPhone = phoneDigits
} else {
  // Not a phone (e.g. "DEBIT 135625925 JUNIPAY"): keep everything as the name
  partyName = join(party)
}
const counterpartyName = partyName.replace(/\s+/g, " ").trim() || "Statement counterparty"

  const reference = join(ref) || "—"

  const sign = decimals[0][1]
  const direction: MomoTransaction["direction"] =
    sign === "+" ? "RECEIVED" : sign === "-" ? "SENT" : /cash\s*in|credit/i.test(typeText) ? "RECEIVED" : "SENT"

  const lower = `${typeText} ${reference}`.toLowerCase()
  const type: MomoTransaction["type"] = /airtime|data|bundle/.test(lower)
    ? "AIRTIME_DATA"
    : /cash\s*out|withdraw/.test(lower)
      ? "CASH_OUT"
      : /cash\s*in|deposit/.test(lower)
        ? "CASH_IN"
        : /momopay|debit|payment/.test(lower)
          ? "PAYMENT"
          : "TRANSFER"

  // Person names can contain keywords, so only use the name as a hint for non-transfers.
  const hint = type === "TRANSFER" ? `${typeText} ${reference}` : `${typeText} ${counterpartyName} ${reference}`
  const classified = classifyCategory(hint)
  const fallback: Record<MomoTransaction["type"], Category> = {
    TRANSFER: "Transfers",
    PAYMENT: "Merchant & MoMoPay",
    CASH_IN: "Cash In / Out",
    CASH_OUT: "Cash In / Out",
    AIRTIME_DATA: "Airtime & Data",
    FEE: "Fees & Levies",
    OTHER: "Uncategorized",
  }
  const category = classified === "Uncategorized" ? fallback[type] : classified

  return {
    id: transactionId || `${fileName}-${page}-${index}`,
    date,
    time,
    source: "statement",
    type,
    direction,
    counterpartyName,
    counterpartyPhone,
    amount,
    fee,
    balanceAfter,
    reference,
    category,
  }
}

export async function parseStatement(file: File, password?: string): Promise<MomoTransaction[]> {
  const pdfjs = await import("pdfjs-dist")
  pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`
  const data = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data, password }).promise
  const result: MomoTransaction[] = []
  let layout: Layout | null = null

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
    const page = await doc.getPage(pageNumber)
    const content = await page.getTextContent()
    const pieces: Piece[] = content.items
      .filter(
        (item): item is typeof item & { str: string; transform: number[] } =>
          "str" in item && typeof item.str === "string",
      )
      .map((item) => ({
        x: item.transform[4],
        y: Math.round(item.transform[5] / 3) * 3,
        text: item.str.trim(),
      }))
      .filter((p) => p.text)

    layout = findLayout(pieces) ?? layout // header may only appear on some pages
    if (!layout) continue
    const cols: Layout = layout

    const lineMap = new Map<number, Piece[]>()
    for (const p of pieces) {
      const line = lineMap.get(p.y)
      if (line) line.push(p)
      else lineMap.set(p.y, [p])
    }
    const lines = [...lineMap.entries()]
      .sort(([a], [b]) => b - a)
      .map(([, parts]) => parts.sort((a, b) => a.x - b.x))

    let block: Piece[] = []
    const flush = () => {
      if (block.length) {
        const tx = parseStatementRow(block, cols, file.name, pageNumber, result.length)
        if (tx) result.push(tx)
      }
      block = []
    }

    for (const parts of lines) {
      if (footerLine.test(parts.map((p) => p.text).join(" "))) {
        flush()
        continue
      }
      // A new transaction starts at a line with a date in the left-hand columns
      const startsRow = parts.some((p) => p.x < cols.party - TOL && dateStart.test(p.text))
      if (startsRow) {
        flush()
        block = [...parts]
      } else if (block.length) {
        block.push(...parts)
      }
    }
    flush()
  }

  if (!layout) throw new Error("Could not find the column headers. Is this an MTN MoMo statement?")
  return result
}