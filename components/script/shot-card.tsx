"use client";

import { useState } from "react";
import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Input, Label, Textarea } from "@/components/primitives/field";
import { LIMITS, type Shot } from "@/lib/scripts";

export type ShotInput = { type: string; description: string; scene: number };

// Satu shot dengan centang "Ambil Shot" dan tombol Edit.
// `onSave` mengembalikan pesan error, atau null kalau berhasil.
export function ShotCard({
  shot,
  number,
  done,
  sceneCount,
  onToggle,
  onSave,
}: {
  shot: Shot;
  number: number;
  done: boolean;
  sceneCount: number;
  onToggle: () => void;
  onSave: (input: ShotInput) => Promise<string | null>;
}) {
  const [editing, setEditing] = useState(false);
  const [type, setType] = useState(shot.type);
  const [description, setDescription] = useState(shot.description);
  const [scene, setScene] = useState(shot.scene);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function open() {
    setType(shot.type);
    setDescription(shot.description);
    setScene(shot.scene);
    setError(null);
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const err = await onSave({ type, description, scene });
    setSaving(false);
    if (err) setError(err);
    else setEditing(false);
  }

  const idBase = `shot-${number}`;

  if (editing) {
    return (
      <Card className="flex flex-col gap-3 p-4 sm:p-6">
        <h3 className="text-base font-bold tracking-tight sm:text-lg">Edit Shot {number}</h3>

        <div>
          <Label htmlFor={`${idBase}-type`}>
            Jenis shot <span className="font-normal text-brand-muted">(opsional)</span>
          </Label>
          <Input
            id={`${idBase}-type`}
            value={type}
            maxLength={LIMITS.shotType}
            placeholder="Close-up, Wide, B-Roll..."
            onChange={(e) => setType(e.target.value)}
            autoFocus
          />
        </div>

        <div>
          <Label htmlFor={`${idBase}-desc`}>Deskripsi</Label>
          <Textarea
            id={`${idBase}-desc`}
            rows={3}
            value={description}
            maxLength={LIMITS.shotDescription}
            onChange={(e) => setDescription(e.target.value)}
          />
          <p className="mt-1 text-right text-xs text-brand-muted">
            {description.length}/{LIMITS.shotDescription}
          </p>
        </div>

        <div>
          <Label htmlFor={`${idBase}-scene`}>Terkait scene</Label>
          <select
            id={`${idBase}-scene`}
            value={scene}
            onChange={(e) => setScene(Number(e.target.value))}
            className="h-11 w-full rounded-2xl border border-brand-border bg-white px-4 outline-none focus:border-brand-ink"
          >
            {Array.from({ length: sceneCount }, (_, i) => (
              <option key={i} value={i + 1}>
                Scene {i + 1}
              </option>
            ))}
          </select>
        </div>

        {error && <Alert>{error}</Alert>}

        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditing(false)} disabled={saving}>
            Batal
          </Button>
          <Button size="sm" onClick={save} disabled={saving} className="flex-1">
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card
      className={`flex flex-col gap-2 p-4 transition-all hover:-translate-y-0.5 sm:gap-3 sm:p-6 ${
        done ? "opacity-70" : ""
      }`}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-purple text-xs font-semibold text-white">
          {number}
        </span>
        <h3 className="min-w-0 flex-1 text-base font-bold tracking-tight sm:text-lg">
          Shot {number}
          {shot.type ? ` • ${shot.type}` : ""}
        </h3>
        <button
          type="button"
          onClick={open}
          className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-muted hover:bg-brand-bg hover:text-brand-ink"
        >
          Edit
        </button>
      </div>

      <p className={done ? "text-brand-muted line-through" : ""}>
        {shot.description}
      </p>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs font-semibold text-brand-muted">
          Terkait: Scene {shot.scene}
        </span>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={done}
            onChange={onToggle}
            className="h-5 w-5 cursor-pointer rounded-md accent-brand-ink"
          />
          <span className="text-xs font-semibold">Ambil Shot</span>
        </label>
      </div>
    </Card>
  );
}