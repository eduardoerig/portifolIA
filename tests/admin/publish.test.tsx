import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminStatusProvider, useAdminStatus } from "@/components/admin/AdminStatus";
import PublishButton, { CONTENT_CHANGED } from "@/components/admin/PublishButton";
import Toast from "@/components/admin/Toast";
import type { DeployStatus } from "@/lib/deploy";

vi.mock("@/app/(admin)/admin/actions", () => ({ publishState: vi.fn(), publishNow: vi.fn(), backupDraft: vi.fn(), deployState: vi.fn() }));
afterEach(cleanup);

const info = { siteUrl: "https://ana.github.io/", actionsUrl: "https://github.com/ana/ana.github.io/actions", codespace: false };
const state = (pending: number, example: string[] = []) => vi.fn(async () => ({ pending, example, ...info }));
const deploy = (...states: DeployStatus[]) => {
  const f = vi.fn(async () => states[0]);
  states.slice(1).forEach((s) => f.mockResolvedValueOnce(states[0]).mockResolvedValue(s));
  return f;
};
const RUN = "https://github.com/ana/ana.github.io/actions/runs/9";

function Leave({ fn }: { fn: () => Promise<boolean> }) {
  const { setLeave } = useAdminStatus();
  act(() => setLeave(fn));
  return null;
}

const ui = (props: React.ComponentProps<typeof PublishButton>, leave?: () => Promise<boolean>) =>
  render(
    <AdminStatusProvider>
      {leave && <Leave fn={leave} />}
      <PublishButton {...props} />
      <Toast />
    </AdminStatusProvider>,
  );

describe("botão Publicar", () => {
  it("mostra quantas mudanças faltam publicar e fica desabilitado sem nenhuma", async () => {
    ui({ getState: state(3), doPublish: vi.fn() });
    const btn = await screen.findByRole("button", { name: /Publicar.*3/ });
    expect(btn.hasAttribute("disabled")).toBe(false);
    cleanup();
    ui({ getState: state(0), doPublish: vi.fn() });
    await waitFor(() => expect(screen.getByRole("button", { name: /Publicar/ }).hasAttribute("disabled")).toBe(true));
  });

  it("grava a edição aberta antes de publicar e acompanha até o site estar no ar", async () => {
    const order: string[] = [];
    const leave = vi.fn(async () => (order.push("salvou"), true));
    const doPublish = vi.fn(async () => (order.push("publicou"), { ok: true as const, files: 3, ...info }));
    const getDeploy = deploy(
      { state: "running", stage: "Montando o site", reason: null, url: RUN },
      { state: "success", stage: null, reason: null, url: RUN },
    );
    ui({ getState: state(3), doPublish, getDeploy, pollMs: 10 }, leave);
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*3/ }));
    const panel = await screen.findByRole("region", { name: "Andamento da publicação" });
    await waitFor(() => expect(panel.textContent).toMatch(/Montando o site/));
    await waitFor(() => expect(panel.textContent).toMatch(/no ar/));
    expect(order).toEqual(["salvou", "publicou"]);
    expect(screen.getByRole("link", { name: /Abrir meu site/ }).getAttribute("href")).toBe(info.siteUrl);
  });

  it.each([
    ["pages-off", "Falta ligar o GitHub Pages: Settings → Pages", /Settings → Pages/, "https://github.com/ana/ana.github.io/settings/pages"],
    ["failed", "O conteúdo tem um erro.", /conteúdo tem um erro/, RUN],
  ] as const)("publicação %s no GitHub: mostra o motivo e onde resolver", async (st, reason, text, href) => {
    const getDeploy = deploy({ state: st, stage: null, reason, url: RUN });
    ui({ getState: state(1), doPublish: vi.fn(async () => ({ ok: true as const, files: 1, ...info })), getDeploy, pollMs: 10 });
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*1/ }));
    const panel = await screen.findByRole("region", { name: "Andamento da publicação" });
    await waitFor(() => expect(panel.textContent).toMatch(text));
    expect(screen.getByRole("link", { name: /Resolver no GitHub/ }).getAttribute("href")).toBe(href);
  });

  it("sem como consultar o GitHub: diz onde acompanhar, sem ficar girando", async () => {
    const getDeploy = deploy({ state: null, stage: null, reason: null, url: null });
    ui({ getState: state(1), doPublish: vi.fn(async () => ({ ok: true as const, files: 1, ...info })), getDeploy, pollMs: 10 });
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*1/ }));
    const panel = await screen.findByRole("region", { name: "Andamento da publicação" });
    await waitFor(() => expect(panel.textContent).toMatch(/Não deu para acompanhar daqui/));
    expect(screen.getByRole("link", { name: /Ver no GitHub/ }).getAttribute("href")).toBe(info.actionsUrl);
  });

  it("conteúdo do exemplo: avisa antes e deixa publicar mesmo assim", async () => {
    const doPublish = vi.fn(async () => ({ ok: true as const, files: 1, ...info }));
    ui({ getState: state(1, ["projeto “Bot de pedidos”"]), doPublish, getDeploy: deploy({ state: null, stage: null, reason: null, url: null }) });
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*1/ }));
    expect((await screen.findByRole("alertdialog")).textContent).toMatch(/Bot de pedidos/);
    expect(doPublish).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Publicar mesmo assim" }));
    await waitFor(() => expect(doPublish).toHaveBeenCalled());
  });

  it("conteúdo do exemplo: Voltar não publica", async () => {
    const doPublish = vi.fn();
    ui({ getState: state(1, ["nome do perfil (Brian Exemplo)"]), doPublish });
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*1/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Voltar e revisar" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(doPublish).not.toHaveBeenCalled();
  });

  it("edição aberta com erro: não publica e explica", async () => {
    const doPublish = vi.fn();
    ui({ getState: state(2), doPublish }, async () => false);
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*2/ }));
    expect((await screen.findByRole("alert")).textContent).toMatch(/Corrija o campo/);
    expect(doPublish).not.toHaveBeenCalled();
  });

  it.each([
    ["forbidden", /Use this template/],
    ["behind", /Nada foi perdido/],
    ["auth", /gh auth login/],
    ["nothing", /Nada novo para publicar/],
    ["error", /continuam aqui/],
    ["noremote", /ainda não está ligado a um repositório/],
    ["notmain", /branch main/],
    ["merging", /mesclagem/],
  ] as const)("falha %s mostra a explicação certa", async (reason, text) => {
    ui({ getState: state(1), doPublish: vi.fn(async () => ({ ok: false as const, reason, ...info })) });
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*1/ }));
    expect((await screen.findByRole("alert")).textContent).toMatch(text);
  });

  it("no Codespaces guarda cópia de segurança a cada 10 min enquanto há mudança; fora dele, não", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const backup = vi.fn(async () => "saved" as const);
      ui({ getState: vi.fn(async () => ({ pending: 2, example: [], ...info, codespace: true })), doPublish: vi.fn(), backup });
      await screen.findByRole("button", { name: /Publicar.*2/ });
      await act(async () => void vi.advanceTimersByTime(10 * 60_000));
      expect(backup).toHaveBeenCalledTimes(1);
      cleanup();
      const none = vi.fn(async () => "saved" as const);
      ui({ getState: state(2), doPublish: vi.fn(), backup: none });
      await screen.findByRole("button", { name: /Publicar.*2/ });
      await act(async () => void vi.advanceTimersByTime(10 * 60_000));
      expect(none).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("cópia de segurança que falha 3 vezes seguidas avisa para publicar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const backup = vi.fn(async () => "error" as const);
      ui({ getState: vi.fn(async () => ({ pending: 2, example: [], ...info, codespace: true })), doPublish: vi.fn(), backup });
      await screen.findByRole("button", { name: /Publicar.*2/ });
      for (let i = 0; i < 3; i++) await act(async () => void vi.advanceTimersByTime(10 * 60_000));
      expect(backup).toHaveBeenCalledTimes(3);
      expect(screen.getByRole("status").textContent).toMatch(/cópia de segurança/);
    } finally {
      vi.useRealTimers();
    }
  });

  it("atualiza o contador na hora quando outra tela muda o conteúdo (ex.: importar)", async () => {
    const getState = vi.fn(async () => ({ pending: 0, example: [] as string[], ...info }));
    ui({ getState, doPublish: vi.fn() });
    await waitFor(() => expect(getState).toHaveBeenCalled());
    const calls = getState.mock.calls.length;
    getState.mockResolvedValue({ pending: 7, example: [], ...info });
    act(() => void window.dispatchEvent(new Event(CONTENT_CHANGED)));
    await waitFor(() => expect(getState.mock.calls.length).toBeGreaterThan(calls));
    expect(await screen.findByRole("button", { name: /Publicar.*7/ })).toBeTruthy();
  });
});
