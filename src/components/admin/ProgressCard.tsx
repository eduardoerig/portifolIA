"use client";

import { useCallback, useEffect, useState } from "react";
import { progressSteps } from "@/app/(admin)/admin/actions";
import { nextStep, type Step } from "@/lib/progress";
import { CONTENT_CHANGED } from "./PublishButton";

const MARK = { true: "✓", false: "○", null: "?" } as const;

// "Seu progresso", no topo do painel: do modelo copiado ao site no ar, sempre com o próximo passo em destaque.
// Chega pronta do servidor (sem consultar o GitHub, para abrir rápido) e se atualiza com a última publicação.
export default function ProgressCard({ initial, load = progressSteps }: { initial: Step[]; load?: () => Promise<Step[]> }) {
  const [steps, setSteps] = useState(initial);
  const refresh = useCallback(() => void load().then(setSteps, () => undefined), [load]);
  useEffect(() => {
    refresh();
    window.addEventListener(CONTENT_CHANGED, refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(CONTENT_CHANGED, refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.done).length;
  const next = nextStep(steps);
  const complete = !next && required.every((s) => s.done !== false);

  return (
    <section aria-label="Seu progresso" className={`card card-static !p-0 ${complete ? "" : "border-[var(--accent)]"}`}>
      <details open={!complete || undefined}>
        <summary className="flex cursor-pointer items-center gap-3 p-4">
          <span className="font-semibold">{complete ? "✓ Tudo pronto: seu site está no ar" : "Seu progresso"}</span>
          {!complete && (
            <span className="text-sm text-[var(--muted)]">
              {doneCount} de {required.length} passos
            </span>
          )}
          <span aria-hidden="true" className="ml-auto h-1.5 w-24 overflow-hidden rounded-full bg-[var(--border)]">
            <span className="block h-full bg-[var(--accent)]" style={{ width: `${(doneCount / required.length) * 100}%` }} />
          </span>
        </summary>
        <ol className="flex flex-col gap-1 px-4 pb-4 text-sm">
          {steps.map((s) => {
            const current = s === next;
            const open = current || s.done === null;
            const external = /^https?:/.test(s.href);
            return (
              <li
                key={s.id}
                aria-current={current ? "step" : undefined}
                className={`flex gap-2 rounded-lg p-2 ${current ? "bg-[var(--surface)] ring-1 ring-[var(--accent)]" : ""}`}
              >
                <span aria-hidden="true" className={`w-4 font-mono ${s.done ? "text-[var(--success)]" : "text-[var(--muted)]"}`}>{MARK[`${s.done}`]}</span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className={s.done ? "text-[var(--muted)]" : "font-medium"}>
                    {s.title}
                    {s.optional && <span className="font-normal text-[var(--muted)]"> (opcional)</span>}
                    <span className="sr-only">{s.done ? ": feito" : s.done === null ? ": confira" : ": falta"}</span>
                  </span>
                  {open && <span className="text-[var(--muted)]">{s.hint}</span>}
                  {open && (
                    <a
                      href={s.href}
                      {...(external ? { target: "_blank", rel: "noopener" } : {})}
                      className={current ? "btn btn-primary self-start" : "self-start underline"}
                    >
                      {current ? "Fazer agora →" : external ? "Abrir no GitHub ↗" : "Abrir"}
                    </a>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      </details>
    </section>
  );
}
