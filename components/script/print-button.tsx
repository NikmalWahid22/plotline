"use client";

// Membuka jendela cetak browser. Di jendela itu pilih "Simpan sebagai PDF" untuk berkas PDF.
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 items-center rounded-full bg-brand-lime px-5 text-sm font-bold shadow-card transition hover:brightness-105 active:scale-95"
    >
      Cetak / Simpan PDF
    </button>
  );
}