import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exampleLeft, nextStep, progress, type GitState } from "@/lib/progress";

const example = () => JSON.parse(readFileSync("tests/fixtures/conteudo-exemplo.json", "utf8"));
const copy: GitState = { repo: "bia/bia.github.io", pending: 0, deploy: null };
const done = (steps: ReturnType<typeof progress>) => Object.fromEntries(steps.map((s) => [s.id, s.done]));

// Conteúdo de uma pessoa real: nada do Brian, perfil completo, 1 projeto e 1 experiência.
function mine() {
  const c = example();
  c.profile = { ...c.profile, name: "Bia Souza", role: "Dev Front-end", summary: "Faço interfaces.", email: "bia@mail.com", githubUrl: null, linkedinUrl: null };
  c.projects = [{ ...c.projects[0], title: "Meu app" }];
  c.experiences = [{ ...c.experiences[0], company: "Firma Real" }];
  c.education = [{ ...c.education[0], school: "Fatec" }];
  return c;
}

describe("progresso", () => {
  it("conteúdo de exemplo aberto no modelo: nada feito além do opcional desligado", () => {
    const d = done(progress(example(), { repo: "eduardoerig/portifolIA", pending: 0, deploy: null }));
    expect(d).toMatchObject({ copia: false, perfil: false, exemplo: false, publicado: false });
    expect(d.pages).toBeNull(); // sem execução no GitHub ainda: não dá para saber
  });

  it("sem remoto também não é cópia", () => {
    expect(done(progress(example(), { ...copy, repo: null })).copia).toBe(false);
  });

  it("trocar só o nome não basta: o e-mail e os projetos do Brian continuam", () => {
    const c = example();
    c.profile.name = "Bia Souza";
    const d = done(progress(c, copy));
    expect(d.perfil).toBe(false);
    expect(d.exemplo).toBe(false);
  });

  it("conteúdo próprio, publicado e no ar: tudo feito", () => {
    const d = done(progress(mine(), { ...copy, deploy: "success" }));
    expect(d).toMatchObject({ copia: true, pages: true, perfil: true, exemplo: true, conteudo: true, publicado: true });
  });

  it("Pages desligado aparece pelo resultado da publicação", () => {
    const d = done(progress(mine(), { ...copy, deploy: "pages-off" }));
    expect(d.pages).toBe(false);
    expect(d.publicado).toBe(false);
  });

  it("mudança não publicada desfaz o 'no ar'", () => {
    expect(done(progress(mine(), { ...copy, pending: 2, deploy: "success" })).publicado).toBe(false);
  });

  it("sem projeto ou sem experiência, o conteúdo não está pronto", () => {
    const c = mine();
    c.projects = [];
    expect(done(progress(c, copy)).conteudo).toBe(false);
  });

  it("aparência é opcional e conta quando sai do padrão", () => {
    const c = mine();
    const step = progress(c, copy).find((s) => s.id === "aparencia")!;
    expect(step.optional).toBe(true);
    expect(step.done).toBe(false);
    c.theme = { accent: "verde", font: "moderna" };
    expect(done(progress(c, copy)).aparencia).toBe(true);
  });

  it("o próximo passo é o primeiro obrigatório não feito, e cada passo leva a uma tela", () => {
    const steps = progress(mine(), { ...copy, deploy: "pages-off" });
    expect(nextStep(steps)?.id).toBe("pages");
    expect(steps.every((s) => s.href && s.title && s.hint)).toBe(true);
    expect(nextStep(progress(mine(), { ...copy, deploy: "success" }))).toBeNull();
  });
});

describe("o que sobrou do exemplo", () => {
  it("lista cada item do Brian pelo nome", () => {
    const left = exampleLeft(example());
    expect(left).toContain("projeto “Agenda de consultas”");
    expect(left).toContain("experiência na “Empresa Exemplo”");
    expect(left).toContain("formação na “Faculdade Exemplo”");
    expect(left).toContain("nome do perfil (Brian Exemplo)");
  });

  it("reconhece todo o exemplo (a lista de example.ts bate com o conteúdo de exemplo)", () => {
    const c = example();
    expect(exampleLeft(c)).toHaveLength(4 + c.projects.length + c.experiences.length + c.education.length);
  });

  it("conteúdo próprio: nada", () => {
    expect(exampleLeft(mine())).toEqual([]);
  });

  it("item do exemplo escondido não conta (não vai para o site)", () => {
    const c = mine();
    c.projects.push({ ...example().projects[1], visible: false });
    expect(exampleLeft(c)).toEqual([]);
  });
});
