// @vitest-environment node
import { readFileSync } from "node:fs";
import { siDocker, siHtml5, siNodedotjs, siPostgresql, siPython, siTailwindcss, siVuedotjs } from "simple-icons";
import { describe, expect, it } from "vitest";
import { fallbackIcon, GENERIC_PATHS } from "@/lib/skillIconData";
import { resolveSkillIcon } from "@/lib/skillIcons";

const brand = (name: string) => {
  const r = resolveSkillIcon(name);
  return r.kind === "brand" ? r.path : null;
};

describe("ícone de competência: sempre existe", () => {
  it("acha o logo da marca do jeito que a pessoa escreve", () => {
    expect(brand("Node.js")).toBe(siNodedotjs.path);
    expect(brand("node js")).toBe(siNodedotjs.path);
    expect(brand("NodeJS")).toBe(siNodedotjs.path);
    expect(brand("postgres")).toBe(siPostgresql.path);
    expect(brand("Tailwind")).toBe(siTailwindcss.path);
    expect(brand("HTML")).toBe(siHtml5.path);
    expect(brand("Python 3")).toBe(siPython.path);
    expect(brand("Vue")).toBe(siVuedotjs.path);
    expect(brand("docker")).toBe(siDocker.path);
  });

  it("marca quase preta usa a cor do texto (aparece no tema escuro)", () => {
    const r = resolveSkillIcon("GitHub");
    expect(r.kind === "brand" && r.color).toBe("currentColor");
  });

  it("sem marca: ícone pelo assunto, em português ou inglês", () => {
    const g = (name: string) => {
      const r = resolveSkillIcon(name);
      return r.kind === "generic" ? r.icon : r.kind;
    };
    expect(g("Excel")).toBe("spreadsheet");
    expect(g("Planilhas")).toBe("spreadsheet");
    expect(g("Liderança")).toBe("users");
    expect(g("Teamwork")).toBe("users");
    expect(g("Inteligência Artificial")).toBe("sparkle");
    expect(g("Testes automatizados")).toBe("check");
    expect(g("AWS")).toBe("cloud");
    expect(g("Java")).toBe("code");
    expect(g("Photoshop")).toBe("palette");
    expect(g("Comunicação")).toBe("chat");
    expect(g("Gestão de projetos")).toBe("briefcase");
    expect(g("Análise de dados")).toBe("chart");
    expect(g("Segurança da informação")).toBe("shield");
  });

  it("nada reconhecido: iniciais num selo (nunca fica sem ícone)", () => {
    expect(resolveSkillIcon("Xyzabc Qwerty")).toEqual({ kind: "monogram", text: "XQ" });
    expect(resolveSkillIcon("Zzzk")).toEqual({ kind: "monogram", text: "ZZ" });
    expect(resolveSkillIcon("   ")).toEqual({ kind: "monogram", text: "?" });
  });

  it("todo ícone genérico citado existe", () => {
    for (const n of ["Excel", "Liderança", "AWS", "Photoshop", "Testes", "Comunicação"]) {
      const r = fallbackIcon(n);
      if (r.kind === "generic") expect(GENERIC_PATHS[r.icon], n).toBeTruthy();
    }
  });

  it("todas as competências do exemplo têm logo de marca", () => {
    const content = JSON.parse(readFileSync("conteudo/conteudo.json", "utf8"));
    for (const s of content.skills) expect(resolveSkillIcon(s.name).kind, s.name).toBe("brand");
  });
});
