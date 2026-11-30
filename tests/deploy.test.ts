// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { deployStatus } from "@/lib/deploy";

type Step = { name: string; status: string; conclusion: string | null };
type Job = { name: string; status: string; conclusion: string | null; steps?: Step[] };
const RUN_URL = "https://github.com/bia/site/actions/runs/1";

// Imita a API pública do GitHub: a última execução do pages.yml e os jobs dela.
function github(run: { status: string; conclusion: string | null; head_sha?: string } | null, jobs: Job[] = []) {
  return vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    if (url.includes("/workflows/pages.yml/runs"))
      return Response.json({ workflow_runs: run ? [{ id: 1, html_url: RUN_URL, head_sha: "abc", ...run }] : [] });
    if (url.includes("/runs/1/jobs")) return Response.json({ jobs });
    return new Response("{}", { status: 404 });
  });
}
const ok = (name: string): Job => ({ name, status: "completed", conclusion: "success", steps: [] });
const skipped = (name: string): Job => ({ name, status: "completed", conclusion: "skipped" });

describe("andamento da publicação no GitHub", () => {
  it("sem nenhuma publicação ainda: não sabe", async () => {
    expect((await deployStatus("bia/site", { fetch: github(null) })).state).toBeNull();
  });

  it("no ar: todos os jobs deram certo", async () => {
    const r = await deployStatus("bia/site", { fetch: github({ status: "completed", conclusion: "success" }, [ok("pages-ligado"), ok("build"), ok("deploy")]) });
    expect(r).toMatchObject({ state: "success", url: RUN_URL });
  });

  it("Pages desligado: o workflow passa, mas pula o build", async () => {
    const r = await deployStatus("bia/site", { fetch: github({ status: "completed", conclusion: "success" }, [ok("pages-ligado"), skipped("build"), skipped("deploy")]) });
    expect(r.state).toBe("pages-off");
    expect(r.reason).toMatch(/Settings → Pages/);
  });

  it("em andamento: diz em que etapa está", async () => {
    const building: Job = { name: "build", status: "in_progress", conclusion: null, steps: [{ name: "Run npm run validar", status: "completed", conclusion: "success" }, { name: "Run npm run build", status: "in_progress", conclusion: null }] };
    const r = await deployStatus("bia/site", { fetch: github({ status: "in_progress", conclusion: null }, [ok("pages-ligado"), building]) });
    expect(r).toMatchObject({ state: "running", stage: "Montando o site" });
  });

  it("falhou no validar: explica que é o conteúdo", async () => {
    const build: Job = { name: "build", status: "completed", conclusion: "failure", steps: [{ name: "Run npm run validar", status: "completed", conclusion: "failure" }] };
    const r = await deployStatus("bia/site", { fetch: github({ status: "completed", conclusion: "failure" }, [ok("pages-ligado"), build]) });
    expect(r.state).toBe("failed");
    expect(r.reason).toMatch(/conteúdo/);
    expect(r.url).toBe(RUN_URL);
  });

  it("acabou de enviar e o GitHub ainda não começou: aguardando, não o resultado antigo", async () => {
    const r = await deployStatus("bia/site", { sha: "novo", fetch: github({ status: "completed", conclusion: "success" }, [ok("pages-ligado"), ok("build"), ok("deploy")]) });
    expect(r).toMatchObject({ state: "running", stage: "Esperando o GitHub começar" });
  });

  it("sem internet ou limite da API: não sabe, sem erro", async () => {
    const r = await deployStatus("bia/site", { fetch: vi.fn(async () => { throw new Error("offline"); }) });
    expect(r.state).toBeNull();
    const limit = await deployStatus("bia/site", { fetch: vi.fn(async () => new Response("{}", { status: 403 })) });
    expect(limit.state).toBeNull();
  });

  it("usa o token do Codespace quando existe (limite maior da API)", async () => {
    const f = github(null);
    await deployStatus("bia/site", { token: "t0k", fetch: f });
    expect(f.mock.calls[0][1]).toMatchObject({ headers: { Authorization: "Bearer t0k" } });
  });
});
