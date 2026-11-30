// Andamento da publicação no GitHub Actions (workflow pages.yml), pela API pública: o repositório é público,
// então funciona sem login. O estado do Pages em si a API só dá com login; por isso ele é deduzido do
// workflow: com o Pages desligado, o job "pages-ligado" passa e o "build" é pulado. Só servidor.
import type { Deploy } from "@/lib/progress";

export type DeployStatus = { state: Deploy; stage: string | null; reason: string | null; url: string | null };
type Step = { name: string; status: string; conclusion: string | null };
type Job = { name: string; status: string; conclusion: string | null; steps?: Step[] };

const UNKNOWN: DeployStatus = { state: null, stage: null, reason: null, url: null };

// Nome de cada etapa do workflow, como a pessoa entende.
function stageOf(job: Job | undefined, step: Step | undefined): string {
  if (!job || job.name === "pages-ligado") return "Conferindo o GitHub Pages";
  if (job.name === "deploy") return "Colocando no ar";
  if (step && /validar/.test(step.name)) return "Conferindo o conteúdo";
  if (step && /npm (ci|test)|checkout|setup-node/.test(step.name)) return "Preparando";
  return "Montando o site";
}

function failureReason(step: Step | undefined): string {
  if (step && /validar/.test(step.name)) return "O conteúdo tem um erro. Abra o link para ver qual campo; no painel, corrija e publique de novo.";
  if (step && /npm test/.test(step.name)) return "Os testes do código falharam. Se você não mexeu no código, publique de novo; se continuar, abra o link e mostre o erro a quem te ajuda.";
  if (step && /npm ci/.test(step.name)) return "O GitHub não conseguiu instalar as dependências. Costuma ser instabilidade: publique de novo em alguns minutos.";
  return "Algo falhou ao montar ou publicar o site. Abra o link para ver o detalhe e publique de novo.";
}

export async function deployStatus(
  repo: string,
  { sha, token, fetch: get = fetch }: { sha?: string; token?: string; fetch?: (url: string, init?: RequestInit) => Promise<Response> } = {},
): Promise<DeployStatus> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const api = async (path: string) => {
    const r = await get(`https://api.github.com/repos/${repo}/${path}`, { headers, cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  };
  try {
    const { workflow_runs: runs } = await api("actions/workflows/pages.yml/runs?branch=main&per_page=1");
    const run = runs?.[0];
    if (!run) return UNKNOWN;
    // Acabou de enviar e a execução nova ainda não apareceu: não mostra o resultado da anterior.
    if (sha && run.head_sha !== sha) return { state: "running", stage: "Esperando o GitHub começar", reason: null, url: run.html_url };
    const { jobs = [] } = (await api(`actions/runs/${run.id}/jobs`)) as { jobs?: Job[] };
    const job = (name: string) => jobs.find((j) => j.name === name);

    if (run.status !== "completed") {
      const current = jobs.find((j) => j.status === "in_progress") ?? jobs.at(-1);
      return { state: "running", stage: stageOf(current, current?.steps?.find((s) => s.status === "in_progress")), reason: null, url: run.html_url };
    }
    if (job("pages-ligado")?.conclusion === "success" && job("build")?.conclusion === "skipped")
      return {
        state: "pages-off",
        stage: null,
        reason: "Falta ligar o GitHub Pages: no GitHub, Settings → Pages → Source: GitHub Actions. Depois publique de novo.",
        url: run.html_url,
      };
    if (run.conclusion === "success") return { state: "success", stage: null, reason: null, url: run.html_url };
    const failed = jobs.find((j) => j.conclusion === "failure");
    return { state: "failed", stage: null, reason: failureReason(failed?.steps?.find((s) => s.conclusion === "failure")), url: run.html_url };
  } catch {
    // Sem internet, limite da API (60 consultas por hora sem login) ou repositório privado: só não sabe.
    return UNKNOWN;
  }
}
