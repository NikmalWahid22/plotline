"use client";

import { useDroppable } from "@dnd-kit/core";
import Link from "next/link";
import { Icon } from "@/components/primitives/icon";
import { BacklogCard } from "@/components/calendar/backlog-card";
import type { CalendarIdea } from "@/lib/calendar";

// Ide yang belum punya tanggal. Kartunya bisa diseret ke hari; menjatuhkan kartu
// dari kalender ke sini melepas jadwalnya.
export function BacklogPanel({
  ideas,
  dragging,
}: {
  ideas: CalendarIdea[];
  dragging: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: "backlog" });

  return (
    <aside
      ref={setNodeRef}
      className={`flex flex-col rounded-card bg-white p-6 shadow-card ${
        isOver
          ? "outline-dashed outline-2 -outline-offset-4 outline-brand-purple"
          : dragging
            ? "outline-dashed outline-2 -outline-offset-4 outline-brand-purple/40"
            : ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-heading">Ide Backlog</h2>
        <span className="rounded-full bg-brand-lime px-3 py-1 text-xs font-bold">
          {ideas.length} Siap
        </span>
      </div>
      <p className="mt-2 text-sm text-brand-muted">Seret ke hari tayang yang kamu mau.</p>

      <div className="mt-5 flex max-h-[34rem] flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {ideas.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-brand-border px-4 py-10 text-center text-sm font-semibold text-brand-muted">
            Semua ide sudah dijadwalkan.
          </div>
        ) : (
          ideas.map((idea) => <BacklogCard key={idea.id} idea={idea} />)
        )}
      </div>

      <Link
        href="/dashboard#tulis-ide"
        className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-brand-ink text-sm font-bold text-white transition hover:brightness-125"
      >
        <Icon name="plus" className="h-4 w-4" />
        Tambah Ide Cepat
      </Link>
    </aside>
  );
}