"use client";

import { useSortable } from "@dnd-kit/sortable";
import { useState } from "react";
import { Card } from "@/components/primitives/card";
import { Icon } from "@/components/primitives/icon";
import { formatDuration, type Scene, type SceneInput } from "@/lib/scripts";
import { DragHandle } from "./drag-handle";
import { SceneForm } from "./scene-form";

const TEXT_BTN =
  "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-muted hover:bg-brand-bg hover:text-brand-ink";

// Satu scene yang bisa diseret: judul, voiceover, arahan visual, dan shot yang terkait.
// `onSave` mengembalikan pesan error, atau null kalau berhasil.
export function SceneCard({
  id,
  scene,
  index,
  shotNumbers,
  canDelete,
  onSave,
  onDelete,
}: {
  id: string;
  scene: Scene;
  index: number;
  shotNumbers: number[];
  canDelete: boolean;
  onSave: (input: SceneInput) => Promise<string | null>;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id, disabled: editing });

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)` : undefined,
    transition,
    position: "relative",
    zIndex: isDragging ? 20 : undefined,
    opacity: isDragging ? 0.85 : undefined,
  };

  if (editing) {
    return (
      <div ref={setNodeRef} style={style}>
        <SceneForm
          heading={`Edit Scene ${index + 1}`}
          initial={scene}
          idBase={`scene-${id}`}
          onSave={async (input) => {
            const err = await onSave(input);
            if (!err) setEditing(false);
            return err;
          }}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style}>
      <Card className="flex flex-col gap-3 p-4 sm:gap-4 sm:p-6">
        <div className="flex items-center gap-1.5">
          <DragHandle
            label={`Geser Scene ${index + 1}`}
            handleRef={setActivatorNodeRef}
            {...attributes}
            {...listeners}
          />
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-ink text-sm font-bold text-white">
            {index + 1}
          </span>
          <h3 className="min-w-0 flex-1 text-base font-bold uppercase leading-tight tracking-tight sm:text-lg">
            Scene {index + 1}: {scene.title}
          </h3>
          {scene.duration && (
            <span className="shrink-0 rounded-full bg-brand-bg px-2 py-0.5 text-[11px] font-bold text-brand-muted">
              {formatDuration(scene.duration)}
            </span>
          )}
          <button type="button" onClick={() => setEditing(true)} className={TEXT_BTN}>
            Edit
          </button>
          {canDelete && (
            <button type="button" onClick={onDelete} className={`${TEXT_BTN} hover:text-red-700`}>
              Hapus
            </button>
          )}
        </div>

        <div className="rounded-2xl bg-brand-bg p-3 sm:p-4">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
            <Icon name="mic" className="h-4 w-4" />
            Dialog / Audio
          </p>
          <p className="text-base font-semibold leading-relaxed sm:text-lg">
            &ldquo;{scene.voiceover}&rdquo;
          </p>
          {scene.voice_note && (
            <p className="mt-2 border-t border-brand-border pt-2 text-sm font-medium text-brand-muted">
              <span className="font-bold text-brand-ink">Suara:</span> {scene.voice_note}
            </p>
          )}
        </div>

        <div className="grid gap-2 md:grid-cols-2">
          <div className="flex items-start gap-2 rounded-xl bg-brand-bg p-3">
            <Icon name="eye" className="mt-0.5 h-5 w-5 shrink-0 text-brand-purple" />
            <div>
              <p className="text-xs font-bold">Arahan Visual</p>
              <p className="text-sm font-medium text-brand-muted">{scene.visual || "–"}</p>
            </div>
          </div>
          <div className="hidden items-start gap-2 rounded-xl bg-brand-bg p-3 md:flex">
            <Icon name="link" className="mt-0.5 h-5 w-5 shrink-0 text-[#3f627a]" />
            <div>
              <p className="text-xs font-bold">Link Shot</p>
              <p className="text-sm font-medium">
                {shotNumbers.length > 0
                  ? shotNumbers.map((n) => `Shot ${n}`).join(" • ")
                  : "–"}
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}