// Estado real para a lista "Seu progresso" e o andamento da publicação: conteúdo, git e GitHub. Só servidor.
// Fica fora de actions.ts porque a tela inicial também usa ao montar a página, e a checagem das ações
// (requirePainel) recusa a navegação que chega de outra aba, como a que o Codespaces abre.
import { readContent } from "@/lib/db";
import { deployStatus, type DeployStatus } from "@/lib/deploy";
import { headSha, pendingChanges, siteInfo, unpushedCommits } from "@/lib/git";
import { progress, type Step } from "@/lib/progress";

export async function countPending() {
  const [files, ahead] = await Promise.all([pendingChanges().then((f) => f.length, () => 0), unpushedCommits().catch(() => 0)]);
  return { pending: files + ahead, ahead };
}

let deployCache: { key: string; at: number; value: DeployStatus } | null = null;

// Andamento da última publicação no GitHub Actions. Só compara com o commit daqui quando ele já foi enviado.
export async function currentDeploy(): Promise<DeployStatus> {
  const [{ repo }, { ahead }, sha] = await Promise.all([siteInfo(), countPending(), headSha()]);
  if (!repo) return { state: null, stage: null, reason: null, url: null };
  // A lista consulta a cada foco na aba: guarda a resposta por 15 s (sem login o GitHub aceita 60 consultas por hora).
  const key = `${repo}@${ahead ? "" : sha}`;
  if (deployCache?.key === key && Date.now() - deployCache.at < 15_000) return deployCache.value;
  const value = await deployStatus(repo, { sha: ahead ? undefined : (sha ?? undefined), token: process.env.GITHUB_TOKEN });
  deployCache = { key, at: Date.now(), value };
  return value;
}

export async function currentProgress(withDeploy: boolean): Promise<Step[]> {
  const [content, { repo }, { pending }, deploy] = await Promise.all([readContent(), siteInfo(), countPending(), withDeploy ? currentDeploy() : null]);
  return progress(content, { repo, pending, deploy: deploy?.state ?? null });
}
