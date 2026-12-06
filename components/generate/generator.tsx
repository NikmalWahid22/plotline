"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { generateIdeasAction, type GenerateState } from "@/app/generate/actions";
import { Card } from "@/components/primitives/card";
import type { Platform } from "@/lib/ideas";
import type { Tone } from "@/lib/tones";
import { GenerateCta } from "./generate-cta";
import { GenerateHero } from "./generate-hero";
import { ParameterPanel } from "./parameter-panel";
import { QuotaExhausted } from "./quota-exhausted";
import { Results, ResultsSkeleton } from "./results";

export function Generator({
  nicheName,
  defaultPlatform,
  defaultTone,
  initialRemaining,
  initialTopic = "",
}: {
  nicheName: string;
  defaultPlatform: Platform;
  defaultTone: Tone;
  initialRemaining: number | null;
  initialTopic?: string;
}) {
  const [state, action, pending] = useActionState<GenerateState, FormData>(
    generateIdeasAction,
    null
  );
  // Dikontrol lewat state supaya isi form tidak ter-reset setelah generate.
  const [topic, setTopic] = useState(initialTopic);
  const [platform, setPlatform] = useState<Platform>(defaultPlatform);
  const [tone, setTone] = useState<Tone>(defaultTone);

  // Di HP panel hasil ada di bawah form: gulir ke sana saat generate dimulai.
  const resultsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pending && window.matchMedia("(max-width: 1023px)").matches) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [pending]);

  const remaining = state?.remaining ?? initialRemaining;
  const outOfQuota = remaining === 0;

  function reset() {
    setTopic("");
    setPlatform(defaultPlatform);
    setTone(defaultTone);
  }

  return (
    <>
      {/* Hero ada di sini (bukan di page) supaya chip Jatah ikut berubah setelah generate. */}
      <GenerateHero remaining={remaining} />
    <div className="flex flex-col gap-4 lg:gap-8">
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <ParameterPanel
          action={action}
          nicheName={nicheName}
          topic={topic}
          onTopic={setTopic}
          platform={platform}
          onPlatform={setPlatform}
          tone={tone}
          onTone={setTone}
          onReset={reset}
          remaining={remaining}
          pending={pending}
          outOfQuota={outOfQuota}
        />
      </div>

      <div ref={resultsRef} className="min-w-0 scroll-mt-20 lg:col-span-7">
        {pending ? (
          <ResultsSkeleton />
        ) : outOfQuota && !state?.ideas ? (
          <QuotaExhausted />
        ) : state?.error ? (
          <Card role="alert" className="p-6">
            <p className="font-bold">Belum berhasil</p>
            <p className="mt-1 text-sm text-brand-muted">{state.error}</p>
          </Card>
        ) : state?.ideas && state.platform ? (
          <Results key={state.batch} ideas={state.ideas} platform={state.platform} />
        ) : (
          <div className="rounded-card bg-white/60 px-6 py-14 text-center shadow-card max-lg:hidden">
            <p className="font-bold">Belum ada hasil</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-brand-muted">
              Isi parameter, lalu klik Generate. Ide yang cocok bisa
              disimpan ke papan.
            </p>
          </div>
        )}
      </div>
    </div>
    <GenerateCta />
    </div>
    </>
  );
}