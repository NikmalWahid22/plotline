// Tipe dan validasi script. Bentuknya sama dengan kolom jsonb di tabel `scripts`.
//
// Field tambahan (durasi, catatan suara, kamera, A-Roll/B-Roll) semuanya OPSIONAL dan
// hanya disimpan kalau terisi. Script lama yang tidak punya field itu tetap terbaca persis
// seperti sebelumnya, jadi tidak perlu mengubah database.

export type Roll = "a_roll" | "b_roll";

export const ROLLS: { value: Roll; label: string }[] = [
  { value: "a_roll", label: "A-Roll" },
  { value: "b_roll", label: "B-Roll" },
];

export type Scene = {
  title: string;
  voiceover: string;
  visual: string;
  // Perkiraan durasi scene, dalam detik.
  duration?: number;
  // Instruksi suara: nada, tempo, musik, atau efek suara.
  voice_note?: string;
};

export type Shot = {
  scene: number;
  type: string;
  description: string;
  // Sudah diambil gambarnya (dicentang user di halaman script).
  done: boolean;
  // Perkiraan durasi shot, dalam detik.
  duration?: number;
  // Spesifikasi kamera: sudut, lensa atau framing, gerakan.
  camera?: string;
  // A-Roll = footage utama (bicara ke kamera), B-Roll = footage pendukung.
  roll?: Roll;
};

export type Script = {
  scenes: Scene[];
  shots: Shot[];
  thumbnail_ideas: string[];
};

// Batas panjang teks dan durasi. Dipakai bersama oleh validasi server dan kolom isian di UI.
export const LIMITS = {
  sceneTitle: 120,
  voiceover: 800,
  visual: 400,
  voiceNote: 200,
  sceneDuration: 600,
  shotType: 60,
  shotDescription: 300,
  camera: 120,
  shotDuration: 120,
} as const;

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// Durasi dalam detik: bilangan bulat 1..max. Selain itu dianggap tidak ada.
function dur(v: unknown, max: number): number | undefined {
  if (v === null || v === undefined || v === "") return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= max ? n : undefined;
}

function roll(v: unknown): Roll | undefined {
  return v === "a_roll" || v === "b_roll" ? v : undefined;
}

// Merapikan data mentah (dari AI atau database) jadi bentuk yang pasti aman dipakai UI.
export function sanitizeScript(raw: unknown): Script | null {
  const r = (raw ?? {}) as Record<string, unknown>;

  const scenes: Scene[] = (Array.isArray(r.scenes) ? r.scenes : [])
    .map((s) => {
      const o = (s ?? {}) as Record<string, unknown>;
      const scene: Scene = {
        title: str(o.title, LIMITS.sceneTitle),
        voiceover: str(o.voiceover, LIMITS.voiceover),
        visual: str(o.visual, LIMITS.visual),
      };
      const d = dur(o.duration, LIMITS.sceneDuration);
      if (d) scene.duration = d;
      const note = str(o.voice_note, LIMITS.voiceNote);
      if (note) scene.voice_note = note;
      return scene;
    })
    .filter((s) => s.title || s.voiceover)
    .slice(0, 12);

  const shots: Shot[] = (Array.isArray(r.shots) ? r.shots : [])
    .map((s) => {
      const o = (s ?? {}) as Record<string, unknown>;
      const sceneNo = Number(o.scene);
      const shot: Shot = {
        scene: Number.isInteger(sceneNo) && sceneNo > 0 ? sceneNo : 1,
        type: str(o.type, LIMITS.shotType),
        description: str(o.description, LIMITS.shotDescription),
        done: o.done === true,
      };
      const d = dur(o.duration, LIMITS.shotDuration);
      if (d) shot.duration = d;
      const cam = str(o.camera, LIMITS.camera);
      if (cam) shot.camera = cam;
      const rl = roll(o.roll);
      if (rl) shot.roll = rl;
      return shot;
    })
    .filter((s) => s.description)
    .slice(0, 30);

  const thumbnail_ideas = (Array.isArray(r.thumbnail_ideas) ? r.thumbnail_ideas : [])
    .map((t) => str(t, 200))
    .filter(Boolean)
    .slice(0, 5);

  if (scenes.length === 0) return null;
  return { scenes, shots, thumbnail_ideas };
}

// "45 dtk", "1 mnt 5 dtk", "2 mnt".
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} dtk`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m} mnt` : `${m} mnt ${s} dtk`;
}

// Total durasi semua scene yang punya durasi. null kalau belum ada satu pun.
export function totalDuration(scenes: { duration?: number }[]): number | null {
  const sum = scenes.reduce((acc, s) => acc + (s.duration ?? 0), 0);
  return sum > 0 ? sum : null;
}

// Isian form: durasi boleh angka atau teks. Kosong = tidak ada.
type DurationInput = number | string | null | undefined;

function cleanDuration(
  raw: DurationInput,
  max: number,
  label: string
): { error: string } | { value: number | undefined } {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return { value: undefined };
  }
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    return { error: `${label} harus bilangan bulat 1 sampai ${max} detik.` };
  }
  return { value: n };
}

export type SceneInput = {
  title: string;
  voiceover: string;
  visual: string;
  duration?: DurationInput;
  voice_note?: string;
};

// Validasi hasil edit satu scene. Mengembalikan pesan error atau data bersih.
// Field opsional yang kosong dikembalikan sebagai `undefined` supaya terhapus saat disimpan.
export function cleanSceneInput(raw: unknown): { error: string } | { scene: Scene } {
  const o = (raw ?? {}) as Record<string, unknown>;
  const title = typeof o.title === "string" ? o.title.trim() : "";
  const voiceover = typeof o.voiceover === "string" ? o.voiceover.trim() : "";
  const visual = typeof o.visual === "string" ? o.visual.trim() : "";
  const note = typeof o.voice_note === "string" ? o.voice_note.trim() : "";

  if (!title) return { error: "Judul scene wajib diisi." };
  if (!voiceover) return { error: "Voiceover wajib diisi." };
  if (title.length > LIMITS.sceneTitle) {
    return { error: `Judul scene maksimal ${LIMITS.sceneTitle} karakter.` };
  }
  if (voiceover.length > LIMITS.voiceover) {
    return { error: `Voiceover maksimal ${LIMITS.voiceover} karakter.` };
  }
  if (visual.length > LIMITS.visual) {
    return { error: `Arahan visual maksimal ${LIMITS.visual} karakter.` };
  }
  if (note.length > LIMITS.voiceNote) {
    return { error: `Instruksi suara maksimal ${LIMITS.voiceNote} karakter.` };
  }
  const d = cleanDuration(o.duration as DurationInput, LIMITS.sceneDuration, "Durasi scene");
  if ("error" in d) return { error: d.error };

  return {
    scene: {
      title,
      voiceover,
      visual,
      duration: d.value,
      voice_note: note || undefined,
    },
  };
}

export type ShotInput = {
  type: string;
  description: string;
  scene: number;
  duration?: DurationInput;
  camera?: string;
  roll?: string;
};

// Validasi hasil edit satu shot. `sceneCount` membatasi nomor scene yang boleh dipilih.
export function cleanShotInput(
  raw: unknown,
  sceneCount: number
):
  | { error: string }
  | {
      shot: {
        scene: number;
        type: string;
        description: string;
        duration: number | undefined;
        camera: string | undefined;
        roll: Roll | undefined;
      };
    } {
  const o = (raw ?? {}) as Record<string, unknown>;
  const type = typeof o.type === "string" ? o.type.trim() : "";
  const description = typeof o.description === "string" ? o.description.trim() : "";
  const camera = typeof o.camera === "string" ? o.camera.trim() : "";
  const scene = Number(o.scene);

  if (!description) return { error: "Deskripsi shot wajib diisi." };
  if (description.length > LIMITS.shotDescription) {
    return { error: `Deskripsi shot maksimal ${LIMITS.shotDescription} karakter.` };
  }
  if (type.length > LIMITS.shotType) {
    return { error: `Jenis shot maksimal ${LIMITS.shotType} karakter.` };
  }
  if (camera.length > LIMITS.camera) {
    return { error: `Spesifikasi kamera maksimal ${LIMITS.camera} karakter.` };
  }
  if (!Number.isInteger(scene) || scene < 1 || scene > sceneCount) {
    return { error: "Scene yang dipilih tidak valid." };
  }
  const rollRaw = o.roll === undefined || o.roll === null || o.roll === "" ? undefined : o.roll;
  if (rollRaw !== undefined && roll(rollRaw) === undefined) {
    return { error: "Pilihan A-Roll / B-Roll tidak valid." };
  }
  const d = cleanDuration(o.duration as DurationInput, LIMITS.shotDuration, "Durasi shot");
  if ("error" in d) return { error: d.error };

  return {
    shot: {
      scene,
      type,
      description,
      duration: d.value,
      camera: camera || undefined,
      roll: roll(rollRaw),
    },
  };
}

export const MAX_SCENES = 12;
export const MAX_SHOTS = 30;

// order[barisBaru] = indeksLama. Harus berisi 0..n-1 tepat sekali.
export function isPermutation(order: unknown, n: number): order is number[] {
  if (!Array.isArray(order) || order.length !== n) return false;
  const seen = new Set<number>();
  for (const v of order) {
    if (!Number.isInteger(v) || v < 0 || v >= n || seen.has(v)) return false;
    seen.add(v);
  }
  return true;
}

// Mengurutkan ulang scene. Nomor scene di setiap shot ikut disesuaikan supaya
// shot tetap menempel di scene yang sama. Dipakai server dan tampilan (optimistis).
export function applySceneOrder<S, H extends { scene: number }>(
  scenes: S[],
  shots: H[],
  order: number[]
): { scenes: S[]; shots: H[] } {
  const newNo = new Map<number, number>();
  order.forEach((oldIndex, newIndex) => newNo.set(oldIndex + 1, newIndex + 1));
  return {
    scenes: order.map((o) => scenes[o]),
    shots: shots.map((h) => ({ ...h, scene: newNo.get(h.scene) ?? h.scene })),
  };
}

// Menghapus satu scene. Shot miliknya ikut dihapus, nomor scene sesudahnya turun satu.
export function applySceneDelete<S, H extends { scene: number }>(
  scenes: S[],
  shots: H[],
  index: number
): { scenes: S[]; shots: H[] } {
  const no = index + 1;
  return {
    scenes: scenes.filter((_, i) => i !== index),
    shots: shots
      .filter((h) => h.scene !== no)
      .map((h) => (h.scene > no ? { ...h, scene: h.scene - 1 } : h)),
  };
}