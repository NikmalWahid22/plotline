"use client";

import { useState } from "react";
import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Input, Label, Textarea } from "@/components/primitives/field";
import { Icon } from "@/components/primitives/icon";
import { LIMITS, type Scene } from "@/lib/scripts";

// Satu scene: judul, voiceover, arahan visual, dan shot yang terkait.
// Tombol Edit membuka form di tempat. `onSave` mengembalikan pesan error, atau null kalau berhasil.
export function SceneCard({
  scene,
  index,
  shotNumbers,
  onSave,
}: {
  scene: Scene;
  index: number;
  shotNumbers: number[];
  onSave: (input: Scene) => Promise<string | null>;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(scene.title);
  const [voiceover, setVoiceover] = useState(scene.voiceover);
  const [visual, setVisual] = useState(scene.visual);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function open() {
    setTitle(scene.title);
    setVoiceover(scene.voiceover);
    setVisual(scene.visual);
    setError(null);
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    const err = await onSave({ title, voiceover, visual });
    setSaving(false);
    if (err) setError(err);
    else setEditing(false);
  }

  const idBase = `scene-${index}`;

  if (editing) {
    return (
      <Card className="flex flex-col gap-3 p-4 sm:p-6">
        <h3 className="text-base font-bold uppercase tracking-tight sm:text-lg">
          Edit Scene {index + 1}
        </h3>

        <div>
          <Label htmlFor={`${idBase}-title`}>Judul scene</Label>
          <Input
            id={`${idBase}-title`}
            value={title}
            maxLength={LIMITS.sceneTitle}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
          />
        </div>

        <div>
          <Label htmlFor={`${idBase}-voice`}>Dialog / Audio</Label>
          <Textarea
            id={`${idBase}-voice`}
            rows={4}
            value={voiceover}
            maxLength={LIMITS.voiceover}
            onChange={(e) => setVoiceover(e.target.value)}
          />
          <p className="mt-1 text-right text-xs text-brand-muted">
            {voiceover.length}/{LIMITS.voiceover}
          </p>
        </div>

        <div>
          <Label htmlFor={`${idBase}-visual`}>
            Arahan visual <span className="font-normal text-brand-muted">(opsional)</span>
          </Label>
          <Textarea
            id={`${idBase}-visual`}
            rows={2}
            value={visual}
            maxLength={LIMITS.visual}
            onChange={(e) => setVisual(e.target.value)}
          />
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
    <Card className="flex flex-col gap-3 p-4 transition-all hover:-translate-y-0.5 sm:gap-4 sm:p-6">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-ink text-sm font-bold text-white">
          {index + 1}
        </span>
        <h3 className="min-w-0 flex-1 text-base font-bold uppercase leading-tight tracking-tight sm:text-lg">
          Scene {index + 1}: {scene.title}
        </h3>
        <button
          type="button"
          onClick={open}
          className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold text-brand-muted hover:bg-brand-bg hover:text-brand-ink"
        >
          Edit
        </button>
      </div>

      <div className="rounded-2xl bg-brand-bg p-3 sm:p-4">
        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
          <Icon name="mic" className="h-4 w-4" />
          Dialog / Audio
        </p>
        <p className="text-base font-semibold leading-relaxed sm:text-lg">
          &ldquo;{scene.voiceover}&rdquo;
        </p>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        <div className="flex items-start gap-2 rounded-xl bg-brand-bg p-3">
          <Icon name="eye" className="mt-0.5 h-5 w-5 shrink-0 text-brand-purple" />
          <div>
            <p className="text-xs font-bold">Arahan Visual</p>
            <p className="text-sm font-medium text-brand-muted">
              {scene.visual || "–"}
            </p>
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
  );
}  