"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  addScene,
  addShot,
  deleteScene,
  deleteShot,
  moveScenes,
  moveShots,
  toggleShotDone,
  updateScene,
  updateShot,
} from "@/app/ideas/[id]/actions";
import { Alert } from "@/components/primitives/alert";
import { Card } from "@/components/primitives/card";
import { Icon } from "@/components/primitives/icon";
import {
  MAX_SCENES,
  MAX_SHOTS,
  applySceneDelete,
  applySceneOrder,
  cleanSceneInput,
  cleanShotInput,
  formatDuration,
  totalDuration,
  type Scene,
  type SceneInput,
  type Script,
  type Shot,
  type ShotInput,
} from "@/lib/scripts";
import { SceneCard } from "./scene-card";
import { SceneForm } from "./scene-form";
import { ShotCard } from "./shot-card";
import { ShotForm } from "./shot-form";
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

// Setiap scene dan shot punya id lokal supaya seret dan urutan tetap stabil.
type SceneItem = Scene & { id: string };
type ShotItem = Shot & { id: string };
let seq = 0;
const newId = () => `k${++seq}`;

// Memberi id lokal dan membuang field opsional yang kosong (undefined).
function withId<T extends object>(value: T, id: string): T & { id: string } {
  const clean = Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined));
  return { ...(clean as T), id };
}

const ADD_BTN =
  "flex h-12 w-full items-center justify-center rounded-2xl border border-dashed border-brand-border text-sm font-bold text-brand-muted transition-colors hover:border-brand-ink hover:text-brand-ink";

// Dua kolom: naskah per scene (kiri) dan shot list (kanan), plus ide thumbnail.
// Scene dan shot bisa diedit, ditambah, dihapus, dan diurutkan dengan seret.
// Di HP ketiga bagian itu jadi tab supaya tidak perlu menggulir sangat panjang.
export function ScriptView({
  script,
  ideaId,
  onChange,
}: {
  script: Script;
  ideaId: string;
  // Dipanggil setiap isi script berubah, supaya header (jumlah scene, Salin Script) ikut mutakhir.
  onChange?: (script: Script) => void;
}) {
  const [tab, setTab] = useState<Tab>("naskah");
  const [scenes, setScenes] = useState<SceneItem[]>(() =>
    script.scenes.map((s) => ({ ...s, id: newId() }))
  );
  const [shots, setShots] = useState<ShotItem[]>(() =>
    script.shots.map((s) => ({ ...s, id: newId() }))
  );
  const [addingScene, setAddingScene] = useState(false);
  const [addingShot, setAddingShot] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChangeRef.current?.({
      scenes: scenes.map(({ id: _id, ...rest }) => rest),
      shots: shots.map(({ id: _id, ...rest }) => rest),
      thumbnail_ideas: script.thumbnail_ideas,
    });
  }, [scenes, shots, script.thumbnail_ideas]);

  // Mouse/sentuh: pegangan geser harus bergerak 5px dulu. Keyboard: Spasi lalu panah.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Tampilan langsung berubah; kalau server gagal, kembali ke keadaan sebelumnya.
  function commit(
    next: { scenes: SceneItem[]; shots: ShotItem[] },
    run: () => Promise<{ error?: string }>
  ) {
    const prev = { scenes, shots };
    setError(null);
    setScenes(next.scenes);
    setShots(next.shots);
    startTransition(async () => {
      const res = await run();
      if (res.error) {
        setError(res.error);
        setScenes(prev.scenes);
        setShots(prev.shots);
      }
    });
  }

  function toggle(i: number) {
    const next = !shots[i].done;
    setShots((prev) => prev.map((s, idx) => (idx === i ? { ...s, done: next } : s)));
    setError(null);
    startTransition(async () => {
      const res = await toggleShotDone(ideaId, i, next);
      if (res.error) {
        setError(res.error);
        // Gagal menyimpan: kembalikan centangnya.
        setShots((prev) => prev.map((s, idx) => (idx === i ? { ...s, done: !next } : s)));
      }
    });
  }

  // Validasi dulu di browser (fungsi yang sama dengan server), lalu simpan, lalu tampilkan
  // hasil yang sudah dirapikan.
  async function saveScene(i: number, input: SceneInput): Promise<string | null> {
    const c = cleanSceneInput(input);
    if ("error" in c) return c.error;
    const res = await updateScene(ideaId, i, c.scene);
    if (res.error) return res.error;
    setScenes((prev) => prev.map((s, idx) => (idx === i ? withId(c.scene, s.id) : s)));
    return null;
  }

  async function saveShot(i: number, input: ShotInput): Promise<string | null> {
    const c = cleanShotInput(input, scenes.length);
    if ("error" in c) return c.error;
    const res = await updateShot(ideaId, i, c.shot);
    if (res.error) return res.error;
    setShots((prev) => prev.map((s, idx) => (idx === i ? { ...withId(c.shot, s.id), done: s.done } : s)));
    return null;
  }

  async function createScene(input: SceneInput): Promise<string | null> {
    const c = cleanSceneInput(input);
    if ("error" in c) return c.error;
    const res = await addScene(ideaId, c.scene);
    if (res.error) return res.error;
    setScenes((prev) => [...prev, withId(c.scene, newId())]);
    setAddingScene(false);
    return null;
  }

  async function createShot(input: ShotInput): Promise<string | null> {
    const c = cleanShotInput(input, scenes.length);
    if ("error" in c) return c.error;
    const res = await addShot(ideaId, c.shot);
    if (res.error) return res.error;
    setShots((prev) => [...prev, { ...withId(c.shot, newId()), done: false }]);
    setAddingShot(false);
    return null;
  }

  function removeScene(i: number) {
    const n = shots.filter((s) => s.scene === i + 1).length;
    const msg =
      n > 0
        ? `Hapus Scene ${i + 1}? ${n} shot yang terkait ikut terhapus.`
        : `Hapus Scene ${i + 1}?`;
    if (!window.confirm(msg)) return;
    commit(applySceneDelete(scenes, shots, i), () => deleteScene(ideaId, i));
  }

  function removeShot(i: number) {
    if (!window.confirm(`Hapus Shot ${i + 1}?`)) return;
    commit({ scenes, shots: shots.filter((_, idx) => idx !== i) }, () => deleteShot(ideaId, i));
  }

  function onSceneDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = scenes.findIndex((s) => s.id === active.id);
    const to = scenes.findIndex((s) => s.id === over.id);
    if (from < 0 || to < 0) return;
    const order = arrayMove(
      scenes.map((_, i) => i),
      from,
      to
    );
    commit(applySceneOrder(scenes, shots, order), () => moveScenes(ideaId, order));
  }

  function onShotDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = shots.findIndex((s) => s.id === active.id);
    const to = shots.findIndex((s) => s.id === over.id);
    if (from < 0 || to < 0) return;
    const order = arrayMove(
      shots.map((_, i) => i),
      from,
      to
    );
    commit({ scenes, shots: order.map((o) => shots[o]) }, () => moveShots(ideaId, order));
  }

  const shotNumbersFor = (sceneNo: number) =>
    shots.flatMap((s, i) => (s.scene === sceneNo ? [i + 1] : []));

  const doneCount = shots.filter((s) => s.done).length;
  const total = totalDuration(scenes);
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

      {error && <Alert>{error}</Alert>}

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
            badge={`${scenes.length} Bagian${total ? ` · ${formatDuration(total)}` : ""}`}
          />
          <DndContext
            id="scene-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onSceneDragEnd}
          >
            <SortableContext items={scenes.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              {scenes.map((scene, i) => (
                <SceneCard
                  key={scene.id}
                  id={scene.id}
                  scene={scene}
                  index={i}
                  shotNumbers={shotNumbersFor(i + 1)}
                  canDelete={scenes.length > 1}
                  onSave={(input) => saveScene(i, input)}
                  onDelete={() => removeScene(i)}
                />
              ))}
            </SortableContext>
          </DndContext>

          {addingScene ? (
            <SceneForm
              heading="Scene Baru"
              initial={{ title: "", voiceover: "", visual: "" }}
              idBase="scene-new"
              submitLabel="Tambah"
              onSave={createScene}
              onCancel={() => setAddingScene(false)}
            />
          ) : (
            scenes.length < MAX_SCENES && (
              <button type="button" onClick={() => setAddingScene(true)} className={ADD_BTN}>
                + Tambah scene
              </button>
            )
          )}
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

          {shots.length === 0 && !addingShot && (
            <Card className="p-6 text-sm text-brand-muted">
              Belum ada shot. Tambahkan sendiri, atau Buat Ulang untuk meminta AI membuatnya.
            </Card>
          )}

          <DndContext
            id="shot-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onShotDragEnd}
          >
            <SortableContext items={shots.map((s) => s.id)} strategy={verticalListSortingStrategy}>
              {shots.map((shot, i) => (
                <ShotCard
                  key={shot.id}
                  id={shot.id}
                  shot={shot}
                  number={i + 1}
                  sceneCount={scenes.length}
                  onToggle={() => toggle(i)}
                  onSave={(input) => saveShot(i, input)}
                  onDelete={() => removeShot(i)}
                />
              ))}
            </SortableContext>
          </DndContext>

          {shots.length > 0 && <ShotProgress done={doneCount} total={shots.length} />}

          {addingShot ? (
            <ShotForm
              heading="Shot Baru"
              initial={{ type: "", description: "", scene: 1 }}
              sceneCount={scenes.length}
              idBase="shot-new"
              submitLabel="Tambah"
              onSave={createShot}
              onCancel={() => setAddingShot(false)}
            />
          ) : (
            shots.length < MAX_SHOTS && (
              <button type="button" onClick={() => setAddingShot(true)} className={ADD_BTN}>
                + Tambah shot
              </button>
            )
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