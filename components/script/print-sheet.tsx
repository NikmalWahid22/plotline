import { PLATFORMS, STATUSES, type Platform, type Status } from "@/lib/ideas";
import { ROLLS, formatDuration, totalDuration, type Script, type Shot } from "@/lib/scripts";

// Lembar cetak satu ide: script dan shot list per scene, rapi untuk dibawa syuting.
// Hanya memakai garis dan teks (tanpa warna latar), supaya tetap jelas walau dicetak hitam putih
// dan walau browser tidak mencetak latar belakang.

type Idea = { title: string; hook: string | null; platform: Platform; status: Status };

function RollTag({ roll }: { roll?: Shot["roll"] }) {
  if (!roll) return null;
  const label = ROLLS.find((r) => r.value === roll)?.label;
  return (
    <span
      // Tanpa warna latar (browser sering tidak mencetaknya): A-Roll berbingkai tebal, B-Roll tipis.
      className={`mr-1.5 inline-block rounded border-black px-1 text-[10px] font-bold leading-4 ${
        roll === "a_roll" ? "border-2" : "border"
      }`}
    >
      {label}
    </span>
  );
}

function ShotRow({ shot, number }: { shot: Shot; number: number }) {
  return (
    <tr className="break-inside-avoid align-top">
      <td className="w-8 border-t border-neutral-400 py-2 pr-2">
        {/* Kotak centang untuk ditandai tangan; terisi kalau sudah diambil di aplikasi. */}
        <span className="flex h-4 w-4 items-center justify-center border-2 border-black text-[11px] font-bold leading-none">
          {shot.done ? "✓" : ""}
        </span>
      </td>
      <td className="w-8 border-t border-neutral-400 py-2 pr-2 text-sm font-bold">{number}</td>
      <td className="border-t border-neutral-400 py-2 pr-3 text-sm">
        <p>
          <RollTag roll={shot.roll} />
          {shot.type && <span className="font-bold">{shot.type}</span>}
        </p>
        <p className={shot.done ? "text-neutral-600" : ""}>{shot.description}</p>
        {shot.camera && (
          <p className="mt-0.5 text-xs text-neutral-700">
            <span className="font-bold">Kamera:</span> {shot.camera}
          </p>
        )}
      </td>
      <td className="w-16 whitespace-nowrap border-t border-neutral-400 py-2 text-right text-xs font-semibold">
        {shot.duration ? formatDuration(shot.duration) : ""}
      </td>
    </tr>
  );
}

export function PrintSheet({ idea, script }: { idea: Idea; script: Script }) {
  const platform = PLATFORMS.find((p) => p.value === idea.platform)?.fullLabel ?? idea.platform;
  const status = STATUSES.find((s) => s.value === idea.status)?.label ?? idea.status;
  const total = totalDuration(script.scenes);
  const sceneCount = script.scenes.length;

  // Nomor shot mengikuti urutan di daftar, jadi sama dengan yang tampil di aplikasi.
  const numbered = script.shots.map((shot, i) => ({ shot, number: i + 1 }));
  const orphan = numbered.filter(({ shot }) => shot.scene < 1 || shot.scene > sceneCount);
  const doneCount = script.shots.filter((s) => s.done).length;

  return (
    <article className="text-black">
      <header className="border-b-2 border-black pb-3">
        <p className="text-xs font-bold uppercase tracking-wider">
          {platform} · {status}
          {total ? ` · Total ${formatDuration(total)}` : ""}
          {script.shots.length > 0 ? ` · ${doneCount}/${script.shots.length} shot diambil` : ""}
        </p>
        <h1 className="mt-1 text-2xl font-bold leading-tight">{idea.title}</h1>
        {idea.hook && <p className="mt-1 text-sm italic">&ldquo;{idea.hook}&rdquo;</p>}
      </header>

      {script.scenes.map((scene, i) => {
        const rows = numbered.filter(({ shot }) => shot.scene === i + 1);
        return (
          <section key={i} className="mt-5">
            <div className="break-inside-avoid break-after-avoid">
              <h2 className="flex items-baseline gap-2 text-base font-bold uppercase">
                <span>
                  Scene {i + 1}: {scene.title}
                </span>
                {scene.duration && (
                  <span className="text-xs font-semibold normal-case">
                    ({formatDuration(scene.duration)})
                  </span>
                )}
              </h2>
              <p className="mt-1 border-l-4 border-black pl-3 text-sm font-semibold">
                &ldquo;{scene.voiceover}&rdquo;
              </p>
              {scene.voice_note && (
                <p className="mt-1 text-xs">
                  <span className="font-bold">Suara:</span> {scene.voice_note}
                </p>
              )}
              {scene.visual && (
                <p className="mt-1 text-xs">
                  <span className="font-bold">Visual:</span> {scene.visual}
                </p>
              )}
            </div>

            {rows.length > 0 ? (
              <table className="mt-2 w-full border-collapse">
                <tbody>
                  {rows.map(({ shot, number }) => (
                    <ShotRow key={number} shot={shot} number={number} />
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mt-2 text-xs text-neutral-600">Belum ada shot untuk scene ini.</p>
            )}
          </section>
        );
      })}

      {orphan.length > 0 && (
        <section className="mt-5">
          <h2 className="text-base font-bold uppercase">Shot tanpa scene</h2>
          <table className="mt-2 w-full border-collapse">
            <tbody>
              {orphan.map(({ shot, number }) => (
                <ShotRow key={number} shot={shot} number={number} />
              ))}
            </tbody>
          </table>
        </section>
      )}

      {script.thumbnail_ideas.length > 0 && (
        <section className="mt-5 break-inside-avoid">
          <h2 className="text-base font-bold uppercase">Ide thumbnail</h2>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {script.thumbnail_ideas.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-6 border-t border-neutral-400 pt-2 text-[11px] text-neutral-600">
        Dicetak dari Plotline. Script dibuat AI, cek dan sesuaikan sebelum syuting.
      </footer>
    </article>
  );
}