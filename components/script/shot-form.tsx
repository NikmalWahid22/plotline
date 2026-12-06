"use client";

import { useState } from "react";
import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Input, Label, Textarea } from "@/components/primitives/field";
import { LIMITS, ROLLS, type ShotInput } from "@/lib/scripts";

// Form untuk mengubah atau menambah satu shot.
// `onSave` mengembalikan pesan error, atau null kalau berhasil.
export function ShotForm({
  heading,
  initial,
  sceneCount,
  idBase,
  submitLabel = "Simpan",
  onSave,
  onCancel,
}: {
  heading: string;
  initial: ShotInput;
  sceneCount: number;
  idBase: string;
  submitLabel?: string;
  onSave: (input: ShotInput) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [type, setType] = useState(initial.type);
  const [description, setDescription] = useState(initial.description);
  const [scene, setScene] = useState(initial.scene);
  const [camera, setCamera] = useState(initial.camera ?? "");
  const [duration, setDuration] = useState(initial.duration ? String(initial.duration) : "");
  const [roll, setRoll] = useState(initial.roll ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    setError(null);
    const err = await onSave({ type, description, scene, camera, duration, roll });
    setSaving(false);
    if (err) setError(err);
  }

  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-6">
      <h3 className="text-base font-bold tracking-tight sm:text-lg">{heading}</h3>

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

      <div>
        <Label htmlFor={`${idBase}-camera`}>
          Spesifikasi kamera <span className="font-normal text-brand-muted">(opsional)</span>
        </Label>
        <Input
          id={`${idBase}-camera`}
          value={camera}
          maxLength={LIMITS.camera}
          placeholder="Eye-level, 35mm, handheld pelan..."
          onChange={(e) => setCamera(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`${idBase}-roll`}>A-Roll / B-Roll</Label>
          <select
            id={`${idBase}-roll`}
            value={roll}
            onChange={(e) => setRoll(e.target.value)}
            className="h-11 w-full rounded-2xl border border-brand-border bg-white px-4 outline-none focus:border-brand-ink"
          >
            <option value="">Belum dipilih</option>
            {ROLLS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor={`${idBase}-dur`}>Durasi (detik)</Label>
          <Input
            id={`${idBase}-dur`}
            type="number"
            inputMode="numeric"
            min={1}
            max={LIMITS.shotDuration}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />
        </div>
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