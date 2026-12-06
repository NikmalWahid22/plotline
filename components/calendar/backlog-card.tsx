"use client";

import { useDraggable } from "@dnd-kit/core";
import { Icon } from "@/components/primitives/icon";
import { PlatformChip } from "@/components/ideas/platform-chip";
import type { CalendarIdea } from "@/lib/calendar";

// Kartu ide di panel backlog. Bisa diseret (mouse atau sentuh) ke hari tayang.
export function BacklogCard({ idea }: { idea: CalendarIdea }) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: idea.id });

  return (
    <article
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`cursor-grab touch-manipulation rounded-2xl bg-brand-bg p-4 active:cursor-grabbing ${
        isDragging ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start gap-2">
        <h3 className="line-clamp-2 flex-1 text-sm font-bold leading-snug">{idea.title}</h3>
        <Icon name="grip" className="mt-0.5 h-4 w-4 shrink-0 text-brand-muted" />
      </div>
      {idea.hook && (
        <p className="mt-1.5 line-clamp-2 text-xs font-medium italic text-brand-muted">
          &ldquo;{idea.hook}&rdquo;
        </p>
      )}
      <div className="mt-3">
        <PlatformChip platform={idea.platform} />
      </div>
    </article>
  );
}