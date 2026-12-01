import { cleanup, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Contact from "@/components/sections/Contact";
import Hero from "@/components/sections/Hero";
import { fixturePortfolio } from "./helpers/fixture";
import { getDictionary } from "@/i18n/dictionary";

const dict = getDictionary("pt");
const profile = fixturePortfolio.profile;

describe("Hero", () => {
  it("sem foto cai nas iniciais do nome do perfil", () => {
    render(<Hero profile={{ ...profile, photoPath: null }} dict={dict} />);
    expect(screen.getByText("BE")).toBeTruthy();
    cleanup();
    render(<Hero profile={{ ...profile, name: "Bruno Costa Lima", photoPath: null }} dict={dict} />);
    expect(screen.getByText("BL")).toBeTruthy();
  });

  it("o botão baixa o currículo gerado do idioma da página, sem depender de arquivo enviado", () => {
    const pt = render(<Hero profile={profile} dict={dict} />).container.querySelector("a[download]")!;
    expect(pt.textContent).toBe(dict.hero.downloadCv);
    expect(pt.getAttribute("href")).toBe("/curriculo.pdf");
    const en = render(<Hero profile={profile} dict={getDictionary("en")} />).container.querySelector("a[download]")!;
    expect(en.getAttribute("href")).toBe("/en/resume.pdf");
  });

  it("a foto sai reduzida para o tamanho exibido, não o arquivo original", () => {
    const { container } = render(<Hero profile={{ ...profile, photoPath: "https://pub.test/a.jpg" }} dict={dict} />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("src")).toContain("/_next/image?url=https%3A%2F%2Fpub.test%2Fa.jpg");
    expect(img.getAttribute("srcset")).toContain("w=384");
  });

  it("sem GitHub nem LinkedIn, os botões somem (no topo e no contato); o e-mail fica", () => {
    cleanup(); // os testes acima deixam o Hero na tela
    const none = { ...profile, githubUrl: null, linkedinUrl: null };
    render(<Hero profile={none} dict={dict} />);
    render(<Contact profile={none} dict={dict} />);
    expect(screen.queryByRole("link", { name: /GitHub/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /LinkedIn/ })).toBeNull();
    expect(screen.getByRole("link", { name: new RegExp(dict.contact.email) })).toBeTruthy();
    cleanup();
    render(<Contact profile={{ ...profile, githubUrl: null }} dict={dict} />);
    expect(screen.getByRole("link", { name: /LinkedIn/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /GitHub/ })).toBeNull();
  });
});
