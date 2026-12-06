"use client";

import { useSortable } from "@dnd-kit/sortable";
import { useState } from "react";
import { Card } from "@/components/primitives/card";
import { ROLLS, formatDuration, type Shot, type ShotInput } from "@/lib/scripts";
import { DragHandle } from "./drag-handle";
import { ShotForm } from "./shot-form";

const TEXT_BTN =
  "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-muted hover:bg-brand-bg hover:text-brand-ink";

// Satu shot yang bisa diseret, dengan centang "Ambil Shot", Edit, dan Hapus.
// `onSave` mengembalikan pesan error, atau null kalau berhasil.
export function ShotCard({
  id,
  shot,
  number,
  sceneCount,
  onToggle,
  onSave,
  onDelete,
}: {
  id: string;
  shot: Shot;
  number: number;
  sceneCount: number;
  onToggle: () => void;
  onSave: (input: ShotInput) => Promise<string | null>;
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
        <ShotForm
          heading={`Edit Shot ${number}`}
          initial={{
            type: shot.type,
            description: shot.description,
            scene: shot.scene,
            camera: shot.camera,
            duration: shot.duration,
            roll: shot.roll,
          }}
          sceneCount={sceneCount}
          idBase={`shot-${id}`}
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
      <Card
        className={`flex flex-col gap-2 p-4 sm:gap-3 sm:p-6 ${shot.done ? "opacity-70" : ""}`}
      >
        <div className="flex items-center gap-1.5">
          <DragHandle
            label={`Geser Shot ${number}`}
            handleRef={setActivatorNodeRef}
            {...attributes}
            {...listeners}
          />
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-purple text-xs font-semibold text-white">
            {number}
          </span>
          <h3 className="min-w-0 flex-1 text-base font-bold tracking-tight sm:text-lg">
            Shot {number}
            {shot.type ? ` • ${shot.type}` : ""}
          </h3>
          <button type="button" onClick={() => setEditing(true)} className={TEXT_BTN}>
            Edit
          </button>
          <button type="button" onClick={onDelete} className={`${TEXT_BTN} hover:text-red-700`}>
            Hapus
          </button>
        </div>

        {(shot.roll || shot.duration) && (
          <div className="flex flex-wrap gap-1.5">
            {shot.roll && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  shot.roll === "a_roll" ? "bg-brand-lime" : "bg-brand-sky"
                }`}
              >
                {ROLLS.find((r) => r.value === shot.roll)?.label}
              </span>
            )}
            {shot.duration && (
              <span className="rounded-full bg-brand-bg px-2 py-0.5 text-[11px] font-bold text-brand-muted">
                {formatDuration(shot.duration)}
              </span>
            )}
          </div>
        )}

        <p className={shot.done ? "text-brand-muted line-through" : ""}>{shot.description}</p>

        {shot.camera && (
          <p className="text-sm font-medium text-brand-muted">
            <span className="font-bold text-brand-ink">Kamera:</span> {shot.camera}
          </p>
        )}

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-semibold text-brand-muted">
            Terkait: Scene {shot.scene}
          </span>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={shot.done}
              onChange={onToggle}
              className="h-5 w-5 cursor-pointer rounded-md accent-brand-ink"
            />
            <span className="text-xs font-semibold">Ambil Shot</span>
          </label>
        </div>
      </Card>
    </div>
  );
}