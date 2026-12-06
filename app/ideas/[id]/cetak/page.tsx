import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PrintButton } from "@/components/script/print-button";
import { PrintSheet } from "@/components/script/print-sheet";
import { requireOnboardedUser } from "@/lib/auth";
import { isPlatform, isStatus } from "@/lib/ideas";
import { sanitizeScript } from "@/lib/scripts";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Ukuran kertas dan margin saat dicetak. Margin diatur di sini, bukan di halaman.
const PRINT_CSS = "@page { size: A4; margin: 14mm; } @media print { body { background: #fff !important; } }";

async function PrintContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const { supabase } = await requireOnboardedUser();

  // RLS: ide milik akun lain tidak akan ditemukan.
  const [{ data: idea }, { data: row }] = await Promise.all([
    supabase.from("ideas").select("id, title, hook, platform, status").eq("id", id).maybeSingle(),
    supabase.from("scripts").select("scenes, shots, thumbnail_ideas").eq("idea_id", id).maybeSingle(),
  ]);
  if (!idea || !isPlatform(idea.platform) || !isStatus(idea.status)) notFound();

  const script = row ? sanitizeScript(row) : null;

  return (
    <>
      {/* Judul halaman jadi nama berkas bawaan saat disimpan sebagai PDF. */}
      <title>{`Shot List - ${idea.title}`}</title>
      <style>{PRINT_CSS}</style>

      <div className="mx-auto w-full max-w-[210mm] bg-white px-4 py-6 sm:px-10 sm:py-10 print:max-w-none print:p-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={`/ideas/${idea.id}`}
            className="inline-flex h-10 items-center rounded-full bg-brand-bg px-5 text-sm font-bold transition hover:bg-brand-border"
          >
            Kembali ke script
          </Link>
          {script && <PrintButton />}
        </div>
        {script && (
          <p className="mb-6 text-sm text-brand-muted print:hidden">
            Di jendela cetak, pilih <strong>Simpan sebagai PDF</strong> sebagai printer untuk
            mendapat berkas PDF.
          </p>
        )}

        {script ? (
          <PrintSheet
            idea={{
              title: idea.title,
              hook: idea.hook,
              platform: idea.platform,
              status: idea.status,
            }}
            script={script}
          />
        ) : (
          <p className="text-base">
            Ide ini belum punya script, jadi belum ada yang bisa dicetak. Buat script dulu di
            halaman script.
          </p>
        )}
      </div>
    </>
  );
}

export default function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-[210mm] animate-pulse rounded-card bg-white" />}>
      <PrintContent params={params} />
    </Suspense>
  );
}