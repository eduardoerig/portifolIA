import { describe, expect, it } from "vitest";
import { fixturePortfolio } from "./helpers/fixture";
import { buildResume, cvFilename, groupSkills, initials, linkLabel, parseBold, splitName, wrapLink, type CvExtras } from "@/cv/resume";

const NONE: CvExtras = { fullName: null, location: null, phone: null, closing: null, languages: [] };

describe("nome", () => {
  it("divide na primeira metade arredondada para cima", () => {
    expect(splitName("Ana Maria Exemplo Silva")).toEqual(["Ana Maria", "Exemplo Silva"]);
    expect(splitName("Ana Maria Silva")).toEqual(["Ana Maria", "Silva"]);
    expect(splitName("Ana")).toEqual(["Ana", ""]);
  });
  it("monograma usa o primeiro e o último nome", () => {
    expect(initials("Ana Maria Exemplo Silva")).toBe("AS");
    expect(initials("Ana")).toBe("A");
  });
});

describe("parseBold", () => {
  it("trecho entre ** vira negrito", () => {
    expect(parseBold("Aberto a **vagas remotas** de X.")).toEqual([
      { text: "Aberto a ", bold: false },
      { text: "vagas remotas", bold: true },
      { text: " de X.", bold: false },
    ]);
  });
  it("vazio vira lista vazia", () => {
    expect(parseBold(null)).toEqual([]);
    expect(parseBold("")).toEqual([]);
  });
});

describe("groupSkills", () => {
  it("mantém a ordem da primeira aparição e marca o que está em aprendizado", () => {
    const groups = groupSkills([
      { id: 1, name: "PHP", group: "Back", level: "intermediate" },
      { id: 2, name: "HTML", group: "Front", level: null },
      { id: 3, name: "React", group: "Front", level: "learning" },
      { id: 4, name: "SQL", group: "Back", level: null },
    ]);
    expect(groups).toEqual([
      { group: "Back", items: [{ name: "PHP", learning: false }, { name: "SQL", learning: false }] },
      { group: "Front", items: [{ name: "HTML", learning: false }, { name: "React", learning: true }] },
    ]);
  });
});

describe("buildResume", () => {
  it("sem nome completo usa o nome do site; extras vazios ficam nulos", () => {
    const r = buildResume(fixturePortfolio, NONE, "pt");
    expect(r.cv.fullName).toBe("Ana Exemplo");
    expect(r.cv.nameLines).toEqual(["Ana", "Exemplo"]);
    expect(r.cv.location).toBeNull();
    expect(r.cv.phone).toBeNull();
    expect(r.cv.closing).toEqual([]);
    expect(r.cv.languages).toEqual([]);
  });
  it("a cor da lateral do PDF vem do tema; sem tema, quase preto", () => {
    expect(buildResume(fixturePortfolio, NONE, "pt").cv.ink).toBe("#111111");
    expect(buildResume(fixturePortfolio, { ...NONE, ink: "#13213f" }, "pt").cv.ink).toBe("#13213f");
  });

  it("usa os extras e sabe se há competência em aprendizado", () => {
    const r = buildResume(fixturePortfolio, { ...NONE, fullName: "Ana Maria Exemplo Silva", closing: "**Aberto**" }, "pt");
    expect(r.cv.initials).toBe("AS");
    expect(r.cv.closing).toEqual([{ text: "Aberto", bold: true }]);
    expect(r.cv.hasLearning).toBe(true);
    const semAprender = { ...fixturePortfolio, skills: fixturePortfolio.skills.map((s) => ({ ...s, level: null })) };
    expect(buildResume(semAprender, NONE, "pt").cv.hasLearning).toBe(false);
  });
});

describe("cvFilename e linkLabel", () => {
  it("nome do arquivo com primeiro e último nome, sem acento", () => {
    expect(cvFilename("Ana Maria Exemplo Silva", "pt", false)).toBe("CV_Ana_Silva_PT.pdf");
    expect(cvFilename("Ana Maria Exemplo Silva", "en", true)).toBe("CV_Ana_Silva_EN_simples.pdf");
    expect(cvFilename("João Élio", "pt", false)).toBe("CV_Joao_Elio_PT.pdf");
  });
  it("letras que não viram ASCII somem do nome do arquivo (o cabeçalho HTTP não aceita)", () => {
    expect(cvFilename("Łukasz Søren", "pt", false)).toBe("CV_ukasz_Sren_PT.pdf");
    expect(cvFilename("Иван", "en", false)).toBe("CV_EN.pdf");
  });
  it("link sem protocolo nem barra final", () => {
    expect(linkLabel("https://github.com/ana-exemplo/x/")).toBe("github.com/ana-exemplo/x");
    expect(linkLabel("https://www.linkedin.com/in/ana-exemplo")).toBe("linkedin.com/in/ana-exemplo");
  });
});

describe("wrapLink", () => {
  it("link curto fica igual; longo quebra depois da última / que cabe", () => {
    expect(wrapLink("github.com/ana-exemplo/painel-de-vendas", 40)).toBe("github.com/ana-exemplo/painel-de-vendas");
    expect(wrapLink("github.com/ana-exemplo/agenda-de-consultas-para-clinicas", 40)).toBe(
      "github.com/ana-exemplo/\nagenda-de-consultas-para-clinicas",
    );
    expect(wrapLink("exemplo.com/" + "a".repeat(50), 40)).toBe("exemplo.com/\n" + "a".repeat(50));
    expect(wrapLink("a".repeat(50), 40)).toBe("a".repeat(50)); // sem / não tem onde quebrar
  });
});
