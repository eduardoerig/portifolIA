import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminStatusProvider, useAdminStatus } from "@/components/admin/AdminStatus";
import PublishButton from "@/components/admin/PublishButton";
import Toast from "@/components/admin/Toast";

vi.mock("@/app/(admin)/admin/actions", () => ({ publishState: vi.fn(), publishNow: vi.fn() }));
afterEach(cleanup);

const info = { siteUrl: "https://ana.github.io/", actionsUrl: "https://github.com/ana/ana.github.io/actions", codespace: false };
const state = (pending: number) => vi.fn(async () => ({ pending, ...info }));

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

  it("grava a edição aberta antes de publicar e avisa quando deu certo", async () => {
    const order: string[] = [];
    const leave = vi.fn(async () => (order.push("salvou"), true));
    const doPublish = vi.fn(async () => (order.push("publicou"), { ok: true as const, files: 3, ...info }));
    ui({ getState: state(3), doPublish }, leave);
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*3/ }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/Publicado!.*1–2 minutos/));
    expect(order).toEqual(["salvou", "publicou"]);
    expect(screen.getByRole("button", { name: "Ver andamento" })).toBeTruthy();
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
  ] as const)("falha %s mostra a explicação certa", async (reason, text) => {
    ui({ getState: state(1), doPublish: vi.fn(async () => ({ ok: false as const, reason, ...info })) });
    fireEvent.click(await screen.findByRole("button", { name: /Publicar.*1/ }));
    expect((await screen.findByRole("alert")).textContent).toMatch(text);
  });
});
