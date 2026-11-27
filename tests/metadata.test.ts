// @vitest-environment node
import { afterAll, describe, expect, it } from "vitest";
import { tempContent } from "./helpers/content";

const tmp = tempContent();
afterAll(() => tmp.cleanup());

describe("título e descrição da página vêm do conteúdo, não de texto fixo", () => {
  it("usa nome e cargo de cada idioma", async () => {
    const { buildMetadata } = await import("@/app/metadata");
    const pt = await buildMetadata("pt");
    const en = await buildMetadata("en");
    expect(pt.title).toBe("Ana Exemplo · Desenvolvedora Full Stack");
    expect(en.title).toBe("Ana Exemplo · Full Stack Developer");
    expect(String(pt.description)).toContain("Ana Exemplo");
    expect(String(en.description)).toMatch(/^Portfolio of Ana Exemplo/);
  });
});
