// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { tempContent } from "./helpers/content";
import type { ImportResult } from "@/lib/importers/types";

const tmp = tempContent();
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
let db: typeof import("@/lib/db");
beforeAll(async () => {
  db = await import("@/lib/db");
});
afterAll(() => tmp.cleanup());
const disk = () => JSON.parse(readFileSync(tmp.file, "utf8"));

const data: ImportResult = {
  profile: { name: "Bia Teste", role: "Analista" },
  experiences: [{ role: "Analista", company: "Firma", location: "Recife", period: "2020 – atual", current: true, bullets: ["Fiz X"] }],
  education: [],
  skills: [{ name: "Excel", group: "Competências", level: null }],
  languages: [],
  projects: [],
};

describe("aplicar importação", () => {
  it("substitui só as seções marcadas; o perfil mistura (o que não veio fica)", async () => {
    const before = disk();
    await db.applyImport(data, ["profile", "experiences"]);
    const after = disk();
    expect(after.profile.name).toBe("Bia Teste");
    expect(after.profile.email).toBe(before.profile.email); // não veio na importação: continua
    expect(after.experiences).toHaveLength(1);
    expect(after.experiences[0]).toMatchObject({ id: 1, order: 0, visible: true, company: "Firma", bullets: ["Fiz X"], roleEn: null });
    expect(after.skills).toEqual(before.skills); // não marcada
  });

  it("desfazer volta o arquivo como estava antes da importação e some a cópia", async () => {
    const before = disk();
    await db.applyImport(data, ["skills"]);
    expect(disk().skills.map((s: { name: string }) => s.name)).toEqual(["Excel"]);
    expect(await db.undoImport()).toBe(true);
    expect(disk()).toEqual(before);
    expect(await db.undoImport()).toBe(false);
  });

  it("dado inválido não grava nada", async () => {
    const before = readFileSync(tmp.file, "utf8");
    const bad = { ...data, languages: [{ name: "X", level: "Y", proficiency: 9 }] };
    await expect(db.applyImport(bad, ["languages"])).rejects.toThrow(/languages/);
    expect(readFileSync(tmp.file, "utf8")).toBe(before);
  });

  it("a cópia de antes da importação fica ao lado do conteúdo e não vai para o git", () => {
    expect(readFileSync(".gitignore", "utf8")).toMatch(/conteudo\/\.antes-da-importacao\.json/);
    expect(existsSync(tmp.file)).toBe(true);
  });
});
