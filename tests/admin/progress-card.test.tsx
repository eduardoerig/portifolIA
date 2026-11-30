import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProgressCard from "@/components/admin/ProgressCard";
import { CONTENT_CHANGED } from "@/components/admin/PublishButton";
import type { Step } from "@/lib/progress";

vi.mock("@/app/(admin)/admin/actions", () => ({ progressSteps: vi.fn(), publishState: vi.fn(), publishNow: vi.fn(), backupDraft: vi.fn(), deployState: vi.fn() }));
afterEach(cleanup);

const step = (id: Step["id"], done: boolean | null, extra: Partial<Step> = {}): Step => ({ id, done, title: `Passo ${id}`, hint: `Dica ${id}`, href: `/admin/${id}`, ...extra });
const half: Step[] = [
  step("copia", true),
  step("pages", null, { href: "https://github.com/bia/site/settings/pages" }),
  step("perfil", true),
  step("exemplo", false),
  step("conteudo", false),
  step("aparencia", false, { optional: true }),
  step("publicado", false),
];
const all: Step[] = half.map((s) => ({ ...s, done: s.optional ? false : true }));

describe("Seu progresso", () => {
  it("conta os obrigatórios feitos e destaca o próximo, com dica e atalho", () => {
    render(<ProgressCard initial={half} load={vi.fn(async () => half)} />);
    const card = screen.getByRole("region", { name: /Seu progresso/ });
    expect(card.textContent).toMatch(/2 de 6/);
    const next = within(card).getByRole("listitem", { current: "step" });
    expect(next.textContent).toMatch(/Passo exemplo.*Dica exemplo/);
    expect(within(next).getByRole("link", { name: /Fazer agora/ }).getAttribute("href")).toBe("/admin/exemplo");
  });

  it("passo que o painel não sabe (Pages antes da 1ª publicação) mostra a dica e o link, sem travar", () => {
    render(<ProgressCard initial={half} load={vi.fn(async () => half)} />);
    const pages = screen.getByText("Passo pages").closest("li")!;
    expect(pages.textContent).toMatch(/Dica pages/);
    const link = within(pages).getByRole("link");
    expect(link.getAttribute("href")).toBe("https://github.com/bia/site/settings/pages");
    expect(link.getAttribute("target")).toBe("_blank");
  });

  it("atualiza ao abrir (com a consulta ao GitHub) e quando outra tela muda o conteúdo", async () => {
    const load = vi.fn(async () => all);
    render(<ProgressCard initial={half} load={load} />);
    await waitFor(() => expect(screen.getByRole("region", { name: /Seu progresso/ }).textContent).toMatch(/Tudo pronto/));
    const calls = load.mock.calls.length;
    window.dispatchEvent(new Event(CONTENT_CHANGED));
    await waitFor(() => expect(load.mock.calls.length).toBeGreaterThan(calls));
  });

  it("tudo pronto: fica recolhido, mas dá para abrir", () => {
    render(<ProgressCard initial={all} load={vi.fn(async () => all)} />);
    const details = screen.getByRole("region", { name: /Seu progresso/ }).querySelector("details")!;
    expect(details.open).toBe(false);
    fireEvent.click(screen.getByText(/Tudo pronto/));
    expect(details.open).toBe(true);
  });
});
