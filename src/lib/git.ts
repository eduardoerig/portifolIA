// O painel conversa com o git do repositório para publicar. Só servidor.
// Sempre execFile com argumentos fixos: nada digitado pela pessoa vira comando.
import { execFile } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

// Só isto entra nos commits do painel: o conteúdo e as imagens. O resto do repositório fica de fora.
const PATHS = ["conteudo", "public/uploads"];

// Caminhos que o git aceita agora: o git recusa o comando inteiro se um deles não existe e nunca existiu
// (ex.: public/uploads antes da primeira imagem). Pasta apagada mas conhecida do git continua valendo.
async function specs(cwd: string): Promise<string[]> {
  const out: string[] = [];
  for (const p of PATHS) {
    if (existsSync(join(cwd, p))) out.push(p);
    else if ((await git(cwd, ["ls-files", "--", p])).stdout.trim()) out.push(p);
  }
  return out;
}

type Run = { stdout: string; stderr: string };
function git(cwd: string, args: string[], env: Record<string, string> = {}): Promise<Run> {
  return new Promise((resolve, reject) => {
    // GIT_TERMINAL_PROMPT=0: sem login, o git falha na hora em vez de esperar uma senha que ninguém vai digitar.
    execFile("git", args, { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: "0", ...env }, maxBuffer: 10 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(Object.assign(err, { stdout, stderr }));
      else resolve({ stdout, stderr });
    });
  });
}

// Quem ainda não configurou nome e e-mail no git consegue publicar mesmo assim.
async function identity(cwd: string): Promise<string[]> {
  const has = await git(cwd, ["config", "user.email"]).then((r) => r.stdout.trim() !== "", () => false);
  return has ? [] : ["-c", "user.name=portifolIA", "-c", "user.email=portifolia@users.noreply.github.com"];
}

// Arquivos de conteúdo e imagens que mudaram desde o último commit.
export async function pendingChanges(cwd = process.cwd()): Promise<string[]> {
  const paths = await specs(cwd);
  if (!paths.length) return [];
  const { stdout } = await git(cwd, ["status", "--porcelain", "-z", "--untracked-files=all", "--", ...paths]);
  const entries = stdout.split("\0").filter(Boolean);
  const files: string[] = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    files.push(e.slice(3));
    if (e[0] === "R" || e[0] === "C") i++; // renomeado: o nome antigo vem na entrada seguinte
  }
  return files;
}

export type PushFailure = "auth" | "forbidden" | "behind" | "noremote" | "error";

export function classifyPushError(text: string): PushFailure {
  if (/does not appear to be a git repository|no configured push destination/i.test(text)) return "noremote";
  if (/\[rejected\]|non-fast-forward|fetch first/i.test(text)) return "behind";
  if (/permission to .* denied|\b403\b|denied to/i.test(text)) return "forbidden";
  if (/authentication failed|could not read username|terminal prompts disabled|invalid username or password|\b401\b/i.test(text)) return "auth";
  return "error";
}

export type PublishResult = { ok: true; files: number } | { ok: false; reason: "nothing" | PushFailure; detail?: string };

// Um commit só com conteúdo e imagens, enviado para a branch atual no GitHub (a main publica o site).
export async function publish(message: string, cwd = process.cwd()): Promise<PublishResult> {
  const files = await pendingChanges(cwd);
  if (!files.length) return { ok: false, reason: "nothing" };
  try {
    const paths = await specs(cwd);
    await git(cwd, ["add", "-A", "--", ...paths]);
    // Commit com caminhos: leva só estes, mesmo que haja outra coisa preparada no índice.
    await git(cwd, [...(await identity(cwd)), "commit", "-q", "-m", message, "--", ...paths]);
  } catch (e) {
    return { ok: false, reason: "error", detail: String((e as { stderr?: string }).stderr || e) };
  }
  try {
    await git(cwd, ["push", "-q", "origin", "HEAD"]);
    return { ok: true, files: files.length };
  } catch (e) {
    const detail = String((e as { stderr?: string }).stderr || e);
    return { ok: false, reason: classifyPushError(detail), detail };
  }
}

// Endereços do repositório, do site e da página de andamento, a partir do remoto "origin".
export async function siteInfo(cwd = process.cwd()): Promise<{ repo: string | null; siteUrl: string | null; actionsUrl: string | null }> {
  const url = await git(cwd, ["remote", "get-url", "origin"]).then((r) => r.stdout.trim(), () => "");
  const m = url.match(/github\.com[:/]([^/]+)\/([^/]+?)(?:\.git)?\/?$/i);
  if (!m) return { repo: null, siteUrl: null, actionsUrl: null };
  const [, owner, name] = m;
  const userSite = name.toLowerCase() === `${owner.toLowerCase()}.github.io`;
  return {
    repo: `${owner}/${name}`,
    siteUrl: userSite ? `https://${owner.toLowerCase()}.github.io/` : `https://${owner.toLowerCase()}.github.io/${name}/`,
    actionsUrl: `https://github.com/${owner}/${name}/actions`,
  };
}

// Cópia de segurança das mudanças ainda não publicadas na branch "rascunho" do GitHub.
// Monta o commit num índice temporário: a branch atual, o índice e os arquivos da pessoa não mudam.
export async function saveDraftBranch(cwd = process.cwd()): Promise<"saved" | "nothing" | "error"> {
  if (!(await pendingChanges(cwd)).length) return "nothing";
  const index = join(tmpdir(), `portifolia-index-${process.pid}-${Date.now()}`);
  const env = { GIT_INDEX_FILE: index };
  try {
    const remote = await git(cwd, ["fetch", "-q", "origin", "rascunho"]).then(
      () => git(cwd, ["rev-parse", "FETCH_HEAD"]).then((r) => r.stdout.trim()),
      () => null, // ainda não existe
    );
    const parent = remote ?? (await git(cwd, ["rev-parse", "HEAD"])).stdout.trim();
    await git(cwd, ["read-tree", "HEAD"], env);
    await git(cwd, ["add", "-A", "--", ...(await specs(cwd))], env);
    const tree = (await git(cwd, ["write-tree"], env)).stdout.trim();
    const parentTree = (await git(cwd, ["rev-parse", `${parent}^{tree}`])).stdout.trim();
    if (tree === parentTree) return "nothing";
    const msg = `Cópia de segurança do painel (${new Date().toISOString().slice(0, 16).replace("T", " ")})`;
    const commit = (await git(cwd, [...(await identity(cwd)), "commit-tree", tree, "-p", parent, "-m", msg])).stdout.trim();
    await git(cwd, ["push", "-q", "origin", `${commit}:refs/heads/rascunho`]);
    return "saved";
  } catch {
    return "error";
  } finally {
    rmSync(index, { force: true });
  }
}
