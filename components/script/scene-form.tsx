"use client";

import { useState } from "react";
import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Input, Label, Textarea } from "@/components/primitives/field";
import { LIMITS, type Scene } from "@/lib/scripts";

// Form untuk mengubah atau menambah satu scene.
// `onSave` mengembalikan pesan error, atau null kalau berhasil.
export function SceneForm({
  heading,
  initial,
  idBase,
  submitLabel = "Simpan",
  onSave,
  onCancel,
}: {
  heading: string;
  initial: Scene;
  idBase: string;
  submitLabel?: string;
  onSave: (input: Scene) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial.title);
  const [voiceover, setVoiceover] = useState(initial.voiceover);
  const [visual, setVisual] = useState(initial.visual);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    const err = await onSave({ title, voiceover, visual });
    setSaving(false);
    if (err) setError(err);
  }

  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-6">
      <h3 className="text-base font-bold uppercase tracking-tight sm:text-lg">{heading}</h3>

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
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={saving}>
          Batal
        </Button>
        <Button size="sm" onClick={save} disabled={saving} className="flex-1">
          {saving ? "Menyimpan..." : submitLabel}
        </Button>
      </div>
    </Card>
  );
}