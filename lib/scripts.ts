// Tipe dan validasi script. Bentuknya sama dengan kolom jsonb di tabel `scripts`.

export type Scene = { title: string; voiceover: string; visual: string };
export type Shot = {
  scene: number;
  type: string;
  description: string;
  // Sudah diambil gambarnya (dicentang user di halaman script).
  done: boolean;
};

export type Script = {
  scenes: Scene[];
  shots: Shot[];
  thumbnail_ideas: string[];
};

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// Merapikan data mentah (dari AI atau database) jadi bentuk yang pasti aman dipakai UI.
export function sanitizeScript(raw: unknown): Script | null {
  const r = (raw ?? {}) as Record<string, unknown>;

  const scenes: Scene[] = (Array.isArray(r.scenes) ? r.scenes : [])
    .map((s) => {
      const o = (s ?? {}) as Record<string, unknown>;
      return {
        title: str(o.title, 120),
        voiceover: str(o.voiceover, 800),
        visual: str(o.visual, 400),
      };
    })
    .filter((s) => s.title || s.voiceover)
    .slice(0, 12);

  const shots: Shot[] = (Array.isArray(r.shots) ? r.shots : [])
    .map((s) => {
      const o = (s ?? {}) as Record<string, unknown>;
      const scene = Number(o.scene);
      return {
        scene: Number.isInteger(scene) && scene > 0 ? scene : 1,
        type: str(o.type, 60),
        description: str(o.description, 300),
        done: o.done === true,
      };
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

// Batas panjang teks. Dipakai bersama oleh validasi server dan kolom isian di UI.
export const LIMITS = {
  sceneTitle: 120,
  voiceover: 800,
  visual: 400,
  shotType: 60,
  shotDescription: 300,
} as const;

// Validasi hasil edit satu scene. Mengembalikan pesan error atau data bersih.
export function cleanSceneInput(
  raw: unknown
): { error: string } | { scene: Scene } {
  const o = (raw ?? {}) as Record<string, unknown>;
  const rawTitle = typeof o.title === "string" ? o.title.trim() : "";
  const rawVoice = typeof o.voiceover === "string" ? o.voiceover.trim() : "";
  const rawVisual = typeof o.visual === "string" ? o.visual.trim() : "";

  if (!rawTitle) return { error: "Judul scene wajib diisi." };
  if (!rawVoice) return { error: "Voiceover wajib diisi." };
  if (rawTitle.length > LIMITS.sceneTitle) {
    return { error: `Judul scene maksimal ${LIMITS.sceneTitle} karakter.` };
  }
  if (rawVoice.length > LIMITS.voiceover) {
    return { error: `Voiceover maksimal ${LIMITS.voiceover} karakter.` };
  }
  if (rawVisual.length > LIMITS.visual) {
    return { error: `Arahan visual maksimal ${LIMITS.visual} karakter.` };
  }
  return { scene: { title: rawTitle, voiceover: rawVoice, visual: rawVisual } };
}

// Validasi hasil edit satu shot. `sceneCount` membatasi nomor scene yang boleh dipilih.
export function cleanShotInput(
  raw: unknown,
  sceneCount: number
): { error: string } | { shot: { scene: number; type: string; description: string } } {
  const o = (raw ?? {}) as Record<string, unknown>;
  const type = typeof o.type === "string" ? o.type.trim() : "";
  const description = typeof o.description === "string" ? o.description.trim() : "";
  const scene = Number(o.scene);

  if (!description) return { error: "Deskripsi shot wajib diisi." };
  if (description.length > LIMITS.shotDescription) {
    return { error: `Deskripsi shot maksimal ${LIMITS.shotDescription} karakter.` };
  }
  if (type.length > LIMITS.shotType) {
    return { error: `Jenis shot maksimal ${LIMITS.shotType} karakter.` };
  }
  if (!Number.isInteger(scene) || scene < 1 || scene > sceneCount) {
    return { error: "Scene yang dipilih tidak valid." };
  }
  return { shot: { scene, type, description } };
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