"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { nicheLabel } from "@/lib/profile";
import { consumeQuota, getRemainingQuota } from "@/lib/quota";
import { generateScript } from "@/lib/gemini/script";
import { errorCode, userMessage } from "@/lib/gemini/errors";
import { isPlatform } from "@/lib/ideas";
import {
  MAX_SCENES,
  MAX_SHOTS,
  applySceneDelete,
  applySceneOrder,
  cleanSceneInput,
  cleanShotInput,
  isPermutation,
  sanitizeScript,
  type Script,
} from "@/lib/scripts";

export type ScriptState = {
  error?: string;
  script?: Script;
  remaining?: number | null;
} | null;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Buat (atau buat ulang) script untuk satu ide. Berbagi jatah harian yang sama dengan generate ide.
export async function generateScriptAction(
  ideaId: string
): Promise<ScriptState> {
  if (!UUID_RE.test(ideaId)) return { error: "Ide tidak valid." };

  const { supabase, userId } = await requireUser();

  // RLS: hanya ide milik user ini yang bisa dibaca.
  const { data: idea } = await supabase
    .from("ideas")
    .select("id, title, hook, platform")
    .eq("id", ideaId)
    .maybeSingle();
  if (!idea || !isPlatform(idea.platform)) {
    return { error: "Ide tidak ditemukan." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("niche")
    .eq("id", userId)
    .maybeSingle();

  // Pakai jatah SEBELUM memanggil Gemini (lihat catatan di generateIdeasAction).
  const quota = await consumeQuota(supabase);
  if (quota === "error") {
    return { error: "Gagal memeriksa kuota. Coba lagi sebentar." };
  }
  if (quota === "exhausted") {
    return {
      error: "Jatah generate hari ini sudah habis. Reset tengah malam WIB.",
      remaining: 0,
    };
  }

  try {
    const script = await generateScript({
      title: idea.title,
      hook: idea.hook,
      niche: nicheLabel(profile?.niche),
      platform: idea.platform,
    });

    // Satu ide satu script: kalau sudah ada, ditimpa.
    const { error } = await supabase.from("scripts").upsert(
      { idea_id: idea.id, user_id: userId, ...script },
      { onConflict: "idea_id" }
    );
    if (error) {
      console.error("[script] simpan gagal", error.message);
      return {
        error: "Script jadi tapi gagal disimpan. Coba lagi.",
        remaining: await getRemainingQuota(supabase),
      };
    }

    revalidatePath(`/ideas/${idea.id}`);
    return { script, remaining: await getRemainingQuota(supabase) };
  } catch (err) {
    console.error("[gemini]", errorCode(err), err instanceof Error ? err.message : err);
    return { error: userMessage(err), remaining: await getRemainingQuota(supabase) };
  }
}

// Centang atau lepas centang "Ambil Shot". Disimpan di kolom shots (jsonb) milik script.
export async function toggleShotDone(
  ideaId: string,
  index: number,
  done: boolean
): Promise<{ error?: string }> {
  if (!UUID_RE.test(ideaId) || !Number.isInteger(index) || index < 0 || index > 100) {
    return { error: "Data tidak valid." };
  }

  const { supabase } = await requireUser();

  const { data: row } = await supabase
    .from("scripts")
    .select("shots")
    .eq("idea_id", ideaId)
    .maybeSingle();

  const shots = Array.isArray(row?.shots)
    ? ([...row.shots] as Record<string, unknown>[])
    : null;
  if (!shots || index >= shots.length) return { error: "Shot tidak ditemukan." };

  shots[index] = { ...shots[index], done: Boolean(done) };

  const { error } = await supabase
    .from("scripts")
    .update({ shots })
    .eq("idea_id", ideaId);
  if (error) return { error: "Gagal menyimpan centang." };

  // Papan menampilkan progres shot di kartu Syuting.
  revalidatePath("/dashboard");
  return {};
}

// Mengubah teks satu scene (judul, voiceover, arahan visual).
export async function updateScene(
  ideaId: string,
  index: number,
  input: { title: string; voiceover: string; visual: string }
): Promise<{ error?: string }> {
  if (!UUID_RE.test(ideaId) || !Number.isInteger(index) || index < 0 || index > 100) {
    return { error: "Data tidak valid." };
  }
  const cleaned = cleanSceneInput(input);
  if ("error" in cleaned) return { error: cleaned.error };

  const { supabase } = await requireUser();

  // RLS: hanya script milik akun ini yang bisa dibaca dan diubah.
  const { data: row } = await supabase
    .from("scripts")
    .select("scenes")
    .eq("idea_id", ideaId)
    .maybeSingle();

  const scenes = Array.isArray(row?.scenes) ? [...row.scenes] : null;
  if (!scenes || index >= scenes.length) return { error: "Scene tidak ditemukan." };

  scenes[index] = cleaned.scene;

  const { error } = await supabase
    .from("scripts")
    .update({ scenes })
    .eq("idea_id", ideaId);
  if (error) return { error: "Gagal menyimpan perubahan scene." };

  return {};
}

// Mengubah satu shot (jenis, deskripsi, scene terkait). Centang "Ambil Shot" tidak ikut berubah.
export async function updateShot(
  ideaId: string,
  index: number,
  input: { type: string; description: string; scene: number }
): Promise<{ error?: string }> {
  if (!UUID_RE.test(ideaId) || !Number.isInteger(index) || index < 0 || index > 100) {
    return { error: "Data tidak valid." };
  }

  const { supabase } = await requireUser();

  const { data: row } = await supabase
    .from("scripts")
    .select("scenes, shots")
    .eq("idea_id", ideaId)
    .maybeSingle();

  const sceneCount = Array.isArray(row?.scenes) ? row.scenes.length : 0;
  const shots = Array.isArray(row?.shots)
    ? ([...row.shots] as Record<string, unknown>[])
    : null;
  if (!shots || index >= shots.length) return { error: "Shot tidak ditemukan." };

  const cleaned = cleanShotInput(input, sceneCount);
  if ("error" in cleaned) return { error: cleaned.error };

  shots[index] = { ...shots[index], ...cleaned.shot };

  const { error } = await supabase
    .from("scripts")
    .update({ shots })
    .eq("idea_id", ideaId);
  if (error) return { error: "Gagal menyimpan perubahan shot." };

  return {};
}

// ---- Tambah, hapus, urutkan ----
// Semua memakai data yang sudah dirapikan (sanitizeScript), sama persis dengan yang
// ditampilkan di halaman, jadi nomor urut di layar cocok dengan nomor di database.

type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];

async function loadScript(supabase: Supabase, ideaId: string) {
  const { data: row } = await supabase
    .from("scripts")
    .select("scenes, shots, thumbnail_ideas")
    .eq("idea_id", ideaId)
    .maybeSingle();
  return row ? sanitizeScript(row) : null;
}

async function saveParts(
  supabase: Supabase,
  ideaId: string,
  parts: { scenes?: unknown; shots?: unknown }
): Promise<{ error?: string }> {
  const { error } = await supabase.from("scripts").update(parts).eq("idea_id", ideaId);
  if (error) return { error: "Gagal menyimpan perubahan. Coba lagi sebentar." };
  // Papan menampilkan progres shot, jadi ikut disegarkan.
  revalidatePath("/dashboard");
  return {};
}

const badId = (ideaId: string) => !UUID_RE.test(ideaId);

export async function addScene(
  ideaId: string,
  input: { title: string; voiceover: string; visual: string }
): Promise<{ error?: string }> {
  if (badId(ideaId)) return { error: "Data tidak valid." };
  const cleaned = cleanSceneInput(input);
  if ("error" in cleaned) return { error: cleaned.error };

  const { supabase } = await requireUser();
  const script = await loadScript(supabase, ideaId);
  if (!script) return { error: "Script tidak ditemukan." };
  if (script.scenes.length >= MAX_SCENES) {
    return { error: `Maksimal ${MAX_SCENES} scene.` };
  }
  return saveParts(supabase, ideaId, { scenes: [...script.scenes, cleaned.scene] });
}

export async function deleteScene(
  ideaId: string,
  index: number
): Promise<{ error?: string }> {
  if (badId(ideaId) || !Number.isInteger(index) || index < 0) {
    return { error: "Data tidak valid." };
  }
  const { supabase } = await requireUser();
  const script = await loadScript(supabase, ideaId);
  if (!script || index >= script.scenes.length) return { error: "Scene tidak ditemukan." };
  if (script.scenes.length <= 1) return { error: "Script minimal punya satu scene." };

  const next = applySceneDelete(script.scenes, script.shots, index);
  return saveParts(supabase, ideaId, next);
}

// order[barisBaru] = indeksLama
export async function moveScenes(
  ideaId: string,
  order: number[]
): Promise<{ error?: string }> {
  if (badId(ideaId)) return { error: "Data tidak valid." };
  const { supabase } = await requireUser();
  const script = await loadScript(supabase, ideaId);
  if (!script) return { error: "Script tidak ditemukan." };
  if (!isPermutation(order, script.scenes.length)) {
    return { error: "Urutan tidak valid. Muat ulang halaman." };
  }
  return saveParts(supabase, ideaId, applySceneOrder(script.scenes, script.shots, order));
}

export async function addShot(
  ideaId: string,
  input: { type: string; description: string; scene: number }
): Promise<{ error?: string }> {
  if (badId(ideaId)) return { error: "Data tidak valid." };
  const { supabase } = await requireUser();
  const script = await loadScript(supabase, ideaId);
  if (!script) return { error: "Script tidak ditemukan." };
  if (script.shots.length >= MAX_SHOTS) return { error: `Maksimal ${MAX_SHOTS} shot.` };

  const cleaned = cleanShotInput(input, script.scenes.length);
  if ("error" in cleaned) return { error: cleaned.error };

  return saveParts(supabase, ideaId, {
    shots: [...script.shots, { ...cleaned.shot, done: false }],
  });
}

export async function deleteShot(
  ideaId: string,
  index: number
): Promise<{ error?: string }> {
  if (badId(ideaId) || !Number.isInteger(index) || index < 0) {
    return { error: "Data tidak valid." };
  }
  const { supabase } = await requireUser();
  const script = await loadScript(supabase, ideaId);
  if (!script || index >= script.shots.length) return { error: "Shot tidak ditemukan." };

  return saveParts(supabase, ideaId, {
    shots: script.shots.filter((_, i) => i !== index),
  });
}

export async function moveShots(
  ideaId: string,
  order: number[]
): Promise<{ error?: string }> {
  if (badId(ideaId)) return { error: "Data tidak valid." };
  const { supabase } = await requireUser();
  const script = await loadScript(supabase, ideaId);
  if (!script) return { error: "Script tidak ditemukan." };
  if (!isPermutation(order, script.shots.length)) {
    return { error: "Urutan tidak valid. Muat ulang halaman." };
  }
  return saveParts(supabase, ideaId, { shots: order.map((o) => script.shots[o]) });
}