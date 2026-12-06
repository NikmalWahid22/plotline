import { requireUser } from "@/lib/auth";
import { dateKeyFromIso } from "@/lib/dates";
import { buildIcs, type IcsEvent } from "@/lib/ics";
import { STATUSES, platformLabel } from "@/lib/ideas";

// Unduh jadwal tayang sebagai file .ics (bisa diimpor ke Google Calendar atau Apple Calendar).
// Hanya berisi ide milik akun yang sedang login: RLS membatasi baris yang terbaca.
export async function GET(request: Request) {
  const { supabase } = await requireUser();

  const { data, error } = await supabase
    .from("ideas")
    .select("id, title, hook, platform, status, scheduled_at")
    .not("scheduled_at", "is", null)
    .order("scheduled_at", { ascending: true })
    .limit(1000);

  if (error) {
    return new Response("Gagal membaca jadwal.", { status: 500 });
  }

  const origin = new URL(request.url).origin;

  const events: IcsEvent[] = (data ?? []).map((i) => {
    const status = STATUSES.find((s) => s.value === i.status)?.label ?? String(i.status);
    const platform = platformLabel(String(i.platform));
    const description = [
      i.hook ? `Hook: ${i.hook}` : "",
      `Platform: ${platform}`,
      `Tahap: ${status}`,
    ]
      .filter(Boolean)
      .join("\n");

    return {
      uid: `${i.id}@plotline`,
      date: dateKeyFromIso(i.scheduled_at as string),
      summary: `[${platform}] ${i.title}`,
      description,
      url: `${origin}/ideas/${i.id}`,
    };
  });

  return new Response(buildIcs(events), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition":
        "attachment; filename=\"plotline-jadwal.ics\"; filename*=UTF-8''plotline-jadwal.ics",
      "X-Content-Type-Options": "nosniff",
      // Berisi data pribadi: jangan disimpan di cache bersama.
      "Cache-Control": "private, no-store",
    },
  });
}