"use client";

import { useCallback, useEffect, useState } from "react";
import { backupDraft, deployState, publishNow, publishState } from "@/app/(admin)/admin/actions";
import type { DeployStatus } from "@/lib/deploy";
import { useAdminStatus } from "./AdminStatus";

type Info = { siteUrl: string | null; actionsUrl: string | null; codespace: boolean };
type Failure = "nothing" | "notmain" | "merging" | "auth" | "forbidden" | "behind" | "noremote" | "error";
type Result = ({ ok: true; files: number } | { ok: false; reason: Failure; detail?: string }) & Info;
const BACKUP_ALERT_AFTER = 3;
// Acompanhamento da publicação no GitHub: consulta a cada 5 s; desiste depois de 10 min ou de 3 respostas vazias.
const POLL_MS = 5_000;
const POLL_LIMIT_MS = 10 * 60_000;
const UNKNOWN_LIMIT = 3;
type Tracking = DeployStatus | "slow";

const REFRESH_MS = 30_000;
// Outras telas (ex.: Importar) avisam que mudaram o conteúdo, para o contador atualizar na hora.
export const CONTENT_CHANGED = "portifolia:conteudo-mudou";
// O GitHub apaga codespace parado em 30 dias mesmo com mudança não publicada: guarda uma cópia na branch "rascunho".
const BACKUP_MS = 10 * 60_000;

function failureText(reason: Failure | "saving", codespace: boolean): string {
  switch (reason) {
    case "nothing":
      return "Nada novo para publicar.";
    case "saving":
      return "A edição aberta não foi salva. Corrija o campo marcado e publique de novo.";
    case "merging":
      return "O git está no meio de uma mesclagem (merge). No menu do Git, conclua ou cancele a mesclagem e publique de novo. Nada foi perdido.";
    case "notmain":
      return "O site só é publicado a partir da branch main, e este painel está em outra. No menu do Git, volte para a main e publique de novo.";
    case "noremote":
      return codespace
        ? "Este painel ainda não está ligado a um repositório seu no GitHub. Crie a sua cópia do modelo com “Use this template” e abra o painel nela; ou, no VS Code, use “Publish Branch” no menu do Git."
        : "Este painel ainda não está ligado a um repositório no GitHub: falta o remoto “origin” no git desta pasta.";
    case "forbidden":
      return "Sem permissão para publicar neste repositório. Se você abriu o modelo, crie a sua cópia com “Use this template” e abra o painel nela.";
    case "behind":
      // Só chega aqui com conflito de verdade: o Publicar já tenta trazer as mudanças do GitHub sozinho.
      return codespace
        ? "O mesmo texto foi mudado aqui e direto no GitHub. No menu do Git do Codespaces, use “Sync changes”, escolha qual versão fica e publique de novo. Nada foi perdido."
        : "O mesmo texto foi mudado aqui e direto no GitHub. Rode git pull no terminal, escolha qual versão fica e publique de novo. Nada foi perdido.";
    case "auth":
      return codespace
        ? "O Codespaces perdeu o acesso ao GitHub. Recarregue a página do codespace e publique de novo."
        : "Entre no GitHub para publicar: rode git push uma vez no terminal (no Windows, o login abre sozinho) ou instale o GitHub CLI e rode gh auth login.";
    default:
      return "Não deu para publicar. Suas mudanças continuam aqui; tente de novo em instantes.";
  }
}

// Leva o conteúdo e as imagens para o GitHub; o site atualiza sozinho depois.
export default function PublishButton({
  getState = publishState,
  doPublish = publishNow as () => Promise<Result>,
  backup = backupDraft,
  getDeploy = deployState,
  pollMs = POLL_MS,
}: {
  getState?: () => Promise<{ pending: number; example?: string[] } & Info>;
  doPublish?: () => Promise<Result>;
  backup?: () => Promise<unknown>;
  getDeploy?: () => Promise<DeployStatus>;
  pollMs?: number;
}) {
  const { leave, notify, dirty } = useAdminStatus();
  const [pending, setPending] = useState<number | null>(null);
  const [codespace, setCodespace] = useState(false);
  const [example, setExample] = useState<string[]>([]);
  const [info, setInfo] = useState<Info | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracking, setTracking] = useState<Tracking | null>(null);

  const refresh = useCallback(() => {
    getState().then((s) => {
      setPending(s.pending);
      setCodespace(s.codespace);
      setExample(s.example ?? []);
    }, () => undefined);
  }, [getState]);

  // Depois do envio, acompanha o GitHub Actions até o site estar no ar (ou dizer por que não está).
  const track = useCallback(() => {
    const started = Date.now();
    let unknown = 0;
    setTracking({ state: "running", stage: "Esperando o GitHub começar", reason: null, url: null });
    const tick = async () => {
      const d = await getDeploy().catch(() => null);
      unknown = d?.state ? 0 : unknown + 1;
      if (unknown >= UNKNOWN_LIMIT) return setTracking({ state: null, stage: null, reason: null, url: null });
      if (d?.state) setTracking(d);
      if (d?.state && d.state !== "running") return;
      if (Date.now() - started > POLL_LIMIT_MS) return setTracking("slow");
      setTimeout(() => void tick(), pollMs);
    };
    setTimeout(() => void tick(), pollMs);
  }, [getDeploy, pollMs]);

  // Atualiza ao abrir, depois de cada salvamento (dirty volta a false), ao voltar para a aba e a cada 30 s.
  useEffect(() => {
    if (!dirty) refresh();
  }, [dirty, refresh]);
  useEffect(() => {
    // Aba em segundo plano não precisa consultar o git: ao voltar, o evento de foco atualiza.
    const id = setInterval(() => {
      if (!document.hidden) refresh();
    }, REFRESH_MS);
    window.addEventListener("focus", refresh);
    window.addEventListener(CONTENT_CHANGED, refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", refresh);
      window.removeEventListener(CONTENT_CHANGED, refresh);
    };
  }, [refresh]);

  const hasChanges = (pending ?? 0) > 0;
  useEffect(() => {
    if (!codespace || !hasChanges) return;
    let failures = 0;
    const id = setInterval(async () => {
      const r = await backup().catch(() => "error");
      failures = r === "error" ? failures + 1 : 0;
      if (failures === BACKUP_ALERT_AFTER) notify("Não deu para guardar a cópia de segurança no GitHub. Publique para não perder suas mudanças.");
    }, BACKUP_MS);
    return () => clearInterval(id);
  }, [codespace, hasChanges, backup, notify]);

  async function run(confirmed = false) {
    if (example.length && !confirmed) return setConfirming(true);
    setConfirming(false);
    setBusy(true);
    setError(null);
    setTracking(null);
    try {
      if (leave && !(await leave())) {
        setError(failureText("saving", false));
        return;
      }
      const r = await doPublish();
      setInfo({ siteUrl: r.siteUrl, actionsUrl: r.actionsUrl, codespace: r.codespace });
      if (r.ok) track();
      else setError(failureText(r.reason, r.codespace));
    } catch {
      setError(failureText("error", false));
    } finally {
      setBusy(false);
      refresh();
    }
  }

  const count = pending ?? 0;
  return (
    <div className="relative">
      <button
        type="button"
        id="publicar"
        onClick={() => void run()}
        disabled={busy || count === 0}
        aria-label={busy ? "Publicando…" : `Publicar (${count} ${count === 1 ? "mudança" : "mudanças"})`}
        className="btn btn-primary whitespace-nowrap"
      >
        {busy ? "Publicando…" : "Publicar"}
        {!busy && count > 0 && <span className="ml-2 rounded-full bg-white/20 px-1.5 text-xs">{count}</span>}
      </button>
      {confirming && (
        <div role="alertdialog" aria-labelledby="publicar-exemplo" className="card absolute right-0 top-12 z-40 w-80 !p-3 text-sm">
          <p id="publicar-exemplo" className="font-medium">Ainda é do exemplo e vai aparecer no seu site:</p>
          <ul className="my-2 list-disc pl-5 text-[var(--muted)]">
            {example.map((e) => <li key={e}>{e}</li>)}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="btn btn-primary">Voltar e revisar</button>
            <button type="button" onClick={() => void run(true)} className="btn">Publicar mesmo assim</button>
          </div>
        </div>
      )}
      {tracking && <DeployPanel tracking={tracking} info={info} onClose={() => setTracking(null)} />}
      {error && (
        <div className="card absolute right-0 top-12 z-40 w-72 !p-3 text-sm">
          <p role="alert">{error}</p>
          <button type="button" onClick={() => setError(null)} className="mt-2 underline">Fechar</button>
        </div>
      )}
    </div>
  );
}

// Onde a publicação está no GitHub, em português, com o próximo passo quando não deu certo.
function DeployPanel({ tracking, info, onClose }: { tracking: Tracking; info: Info | null; onClose: () => void }) {
  const d = tracking === "slow" ? null : tracking;
  const actions = info?.actionsUrl ?? null;
  const broken = d?.state === "pages-off" || d?.state === "failed";
  const fixUrl = d?.state === "pages-off" ? actions?.replace(/\/actions$/, "/settings/pages") : d?.url;
  const watchUrl = d?.url ?? actions;
  let text = "Enviado. Não deu para acompanhar daqui: o site atualiza em 1–2 minutos, e o andamento fica no GitHub.";
  if (tracking === "slow") text = "Está demorando mais que o normal. Veja o andamento no GitHub.";
  else if (d?.state === "running") text = `⏳ Publicando: ${d.stage ?? "no GitHub"}… Leva 1 a 2 minutos; pode continuar editando.`;
  else if (d?.state === "success") text = "✓ Seu site está no ar. Se ainda aparecer a versão antiga, recarregue a página em 1 minuto.";
  else if (broken) text = d?.reason ?? "";
  return (
    <section aria-label="Andamento da publicação" aria-live="polite" className="card absolute right-0 top-12 z-40 w-80 !p-3 text-sm">
      <p>{text}</p>
      <div className="mt-2 flex flex-wrap gap-3">
        {d?.state === "success" && info?.siteUrl && (
          <a href={info.siteUrl} target="_blank" rel="noopener" className="font-medium underline">Abrir meu site ↗</a>
        )}
        {broken && fixUrl && <a href={fixUrl} target="_blank" rel="noopener" className="font-medium underline">Resolver no GitHub ↗</a>}
        {!broken && d?.state !== "success" && watchUrl && <a href={watchUrl} target="_blank" rel="noopener" className="underline">Ver no GitHub ↗</a>}
        <button type="button" onClick={onClose} className="underline">Fechar</button>
      </div>
    </section>
  );
}
