"use client";

import { useState, useTransition } from "react";
import { toggleShotDone, updateScene, updateShot } from "@/app/ideas/[id]/actions";
import { Alert } from "@/components/primitives/alert";
import { Card } from "@/components/primitives/card";
import { Icon } from "@/components/primitives/icon";
import type { Scene, Script, Shot } from "@/lib/scripts";
import { SceneCard } from "./scene-card";
import { ShotCard, type ShotInput } from "./shot-card";
import { ShotProgress } from "./shot-progress";

function SectionBar({
  icon,
  title,
  badge,
  lime,
}: {
  icon: "notes" | "film";
  title: string;
  badge: string;
  lime?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-1 max-lg:hidden">
      <div className="flex items-center gap-2">
        <Icon name={icon} className="h-[22px] w-[22px]" />
        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
        {!lime && (
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-brand-muted shadow-card">
            {badge}
          </span>
        )}
      </div>
      {lime && (
        <span className="rounded-full bg-brand-lime px-2.5 py-0.5 text-xs font-bold">
          {badge}
        </span>
      )}
    </div>
  );
}

type Tab = "naskah" | "shot" | "thumbnail";

// Dua kolom: naskah per scene (kiri) dan shot list (kanan), plus ide thumbnail.
// Di HP ketiga bagian itu jadi tab supaya tidak perlu menggulir sangat panjang.
export function ScriptView({ script, ideaId }: { script: Script; ideaId: string }) {
  const [tab, setTab] = useState<Tab>("naskah");
  // Salinan lokal supaya hasil edit langsung tampil tanpa memuat ulang halaman.
  const [scenes, setScenes] = useState<Scene[]>(script.scenes);
  const [shots, setShots] = useState<Shot[]>(script.shots);
  const [done, setDone] = useState<boolean[]>(() => script.shots.map((s) => s.done));
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function toggle(i: number) {
    const next = !done[i];
    setDone((prev) => prev.map((d, idx) => (idx === i ? next : d)));
    setError(null);
    startTransition(async () => {
      const res = await toggleShotDone(ideaId, i, next);
      if (res.error) {
        setError(res.error);
        // Gagal menyimpan: kembalikan centangnya.
        setDone((prev) => prev.map((d, idx) => (idx === i ? !next : d)));
      }
    });
  }

  async function saveScene(i: number, input: Scene): Promise<string | null> {
    const res = await updateScene(ideaId, i, input);
    if (res.error) return res.error;
    setScenes((prev) =>
      prev.map((s, idx) =>
        idx === i
          ? {
              title: input.title.trim(),
              voiceover: input.voiceover.trim(),
              visual: input.visual.trim(),
            }
          : s
      )
    );
    return null;
  }

  async function saveShot(i: number, input: ShotInput): Promise<string | null> {
    const res = await updateShot(ideaId, i, input);
    if (res.error) return res.error;
    setShots((prev) =>
      prev.map((s, idx) =>
        idx === i
          ? {
              ...s,
              type: input.type.trim(),
              description: input.description.trim(),
              scene: input.scene,
            }
          : s
      )
    );
    return null;
  }

  const shotNumbersFor = (sceneNo: number) =>
    shots.flatMap((s, i) => (s.scene === sceneNo ? [i + 1] : []));

  const doneCount = done.filter(Boolean).length;
  const hasThumbs = script.thumbnail_ideas.length > 0;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "naskah", label: "Naskah", count: scenes.length },
    { key: "shot", label: "Shot List", count: shots.length },
    ...(hasThumbs
      ? [{ key: "thumbnail" as const, label: "Thumbnail", count: script.thumbnail_ideas.length }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      {/* Tab: hanya di HP */}
      <div
        role="tablist"
        aria-label="Bagian script"
        className="flex gap-1 rounded-full bg-white p-1 shadow-card lg:hidden"
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 rounded-full px-2 py-2 text-xs font-bold transition-colors ${
              tab === t.key ? "bg-brand-ink text-white" : "text-brand-muted"
            }`}
          >
            {t.label}
            <span className={`ml-1 ${tab === t.key ? "text-brand-lime" : ""}`}>{t.count}</span>
          </button>
        ))}
      </div>

      <div
        className={`grid items-start gap-6 lg:grid-cols-12 ${
          tab === "thumbnail" ? "max-lg:hidden" : ""
        }`}
      >
        {/* Kiri: naskah per scene */}
        <div
          className={`flex flex-col gap-4 lg:col-span-7 ${
            tab !== "naskah" ? "max-lg:hidden" : ""
          }`}
        >
          <SectionBar
            icon="notes"
            title="Naskah Suara (Voiceover & Dialogue)"
            badge={`${scenes.length} Bagian`}
          />
          {scenes.map((scene, i) => (
            <SceneCard
              key={i}
              scene={scene}
              index={i}
              shotNumbers={shotNumbersFor(i + 1)}
              onSave={(input) => saveScene(i, input)}
            />
          ))}
        </div>

        {/* Kanan: shot list */}
        <div
          className={`flex flex-col gap-4 lg:col-span-5 ${
            tab !== "shot" ? "max-lg:hidden" : ""
          }`}
        >
          <SectionBar
            icon="film"
            title="Shot List & Visual Notes"
            badge={`${shots.length} Terdaftar`}
            lime
          />

          {error && <Alert>{error}</Alert>}

          {shots.length === 0 ? (
            <Card className="p-6 text-sm text-brand-muted">
              AI belum membuat shot list untuk script ini. Coba Buat Ulang.
            </Card>
          ) : (
            <>
              {shots.map((shot, i) => (
                <ShotCard
                  key={i}
                  shot={shot}
                  number={i + 1}
                  done={done[i] ?? false}
                  sceneCount={scenes.length}
                  onToggle={() => toggle(i)}
                  onSave={(input) => saveShot(i, input)}
                />
              ))}
              <ShotProgress done={doneCount} total={shots.length} />
            </>
          )}
        </div>
      </div>

      {hasThumbs && (
        <section className={tab !== "thumbnail" ? "max-lg:hidden" : ""}>
          <h2 className="mb-3 px-1 text-lg font-bold tracking-tight max-lg:hidden">Ide thumbnail</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {script.thumbnail_ideas.map((t, i) => (
              <Card key={i} className="p-4 text-sm font-medium sm:p-5">
                {t}
              </Card>
            ))}
          </div>
        </section>
      )}

      <p className="text-xs text-brand-muted">
        Script dibuat oleh AI. Cek dan sesuaikan dulu sebelum syuting.
      </p>
    </div>
  );
}