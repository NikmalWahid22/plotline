import { Icon } from "@/components/primitives/icon";
import { PlatformChip } from "@/components/ideas/platform-chip";
import type { CalendarIdea } from "@/lib/calendar";

// Kartu yang mengikuti jari atau kursor selama seret (isi DragOverlay).
export function IdeaPreview({ idea }: { idea: CalendarIdea }) {
  return (
    <div className="w-64 cursor-grabbing rounded-2xl bg-white p-4 shadow-[0_12px_32px_-4px_rgba(20,20,26,0.3)] ring-2 ring-brand-purple">
      <div className="flex items-start gap-2">
        <h3 className="line-clamp-2 flex-1 text-sm font-bold leading-snug">{idea.title}</h3>
        <Icon name="grip" className="mt-0.5 h-4 w-4 shrink-0 text-brand-muted" />
      </div>
      <div className="mt-3">
        <PlatformChip platform={idea.platform} />
      </div>
    </div>
  );
}