// Pembuat file kalender .ics (RFC 5545) untuk jadwal tayang. Murni teks, tanpa library.
// Aman dipakai di server maupun client.

export type IcsEvent = {
  uid: string;
  // Tanggal tayang, format YYYY-MM-DD. Dibuat sebagai acara sehari penuh.
  date: string;
  summary: string;
  description?: string;
  url?: string;
};

// Karakter khusus pada nilai teks: \ ; , dan baris baru harus di-escape.
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

// Satu baris maksimal 75 byte. Baris lebih panjang dipotong dan disambung dengan
// CRLF + spasi. Pemotongan tidak boleh memecah karakter UTF-8 (mis. emoji, huruf beraksen).
export function foldLine(line: string): string {
  const MAX = 75;
  if (Buffer.byteLength(line, "utf8") <= MAX) return line;

  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = MAX; // baris lanjutan diawali 1 spasi, jadi muat 74 byte isi
  for (const ch of line) {
    const b = Buffer.byteLength(ch, "utf8");
    if (bytes + b > limit) {
      parts.push(current);
      current = ch;
      bytes = b;
      limit = MAX - 1;
    } else {
      current += ch;
      bytes += b;
    }
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function compact(dateKey: string): string {
  return dateKey.replace(/-/g, "");
}

function nextDay(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.toISOString().slice(0, 10);
}

// 20261206T123000Z
function stamp(now: Date): string {
  return now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function buildIcs(events: IcsEvent[], now: Date = new Date()): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Plotline//Jadwal Konten//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Plotline",
  ];

  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`,
      `SUMMARY:${escapeText(e.summary)}`
    );
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.url) lines.push(`URL:${e.url}`);
    lines.push("TRANSP:TRANSPARENT", "END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}