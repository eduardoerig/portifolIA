// Em que ponto a pessoa está, do modelo copiado ao site no ar. Função pura: a lista "Seu progresso", o aviso
// do Publicar e os testes leem daqui, para o guia e o comportamento não se desencontrarem.
import type { Content } from "@/lib/db";
import { EXAMPLE, EXAMPLE_NAME } from "@/lib/example";
import { DEFAULT_THEME } from "@/lib/themes";

export const TEMPLATE_REPO = "eduardoerig/portifolIA";
export const GUIDE_URL = `https://github.com/${TEMPLATE_REPO}/blob/main/docs/GUIA.md`;

// Resultado da última publicação no GitHub Actions. "pages-off": o workflow rodou, mas pulou o build porque o
// GitHub Pages não está ligado. null: ainda não há publicação (ou não deu para consultar).
export type Deploy = "running" | "success" | "failed" | "pages-off" | null;
export type GitState = { repo: string | null; pending: number; deploy: Deploy };
export type StepId = "copia" | "pages" | "perfil" | "exemplo" | "conteudo" | "aparencia" | "publicado";
// done null: o painel não tem como saber (ex.: Pages antes da primeira publicação).
export type Step = { id: StepId; title: string; hint: string; href: string; done: boolean | null; optional?: boolean };

const filled = (v: string | null | undefined) => !!v?.trim();

// O que ainda vai para o site com cara do Brian. Itens escondidos não contam: não aparecem no site.
export function exampleLeft(c: Content): string[] {
  const p = c.profile;
  const left: string[] = [];
  if (p.name.trim() === EXAMPLE_NAME) left.push(`nome do perfil (${EXAMPLE_NAME})`);
  if (p.email === EXAMPLE.email) left.push(`e-mail do exemplo (${EXAMPLE.email})`);
  if (p.githubUrl === EXAMPLE.githubUrl) left.push("link do GitHub do exemplo");
  if (p.linkedinUrl === EXAMPLE.linkedinUrl) left.push("link do LinkedIn do exemplo");
  for (const r of c.projects) if (r.visible && EXAMPLE.projects.includes(r.title)) left.push(`projeto “${r.title}”`);
  for (const r of c.experiences) if (r.visible && EXAMPLE.companies.includes(r.company)) left.push(`experiência na “${r.company}”`);
  for (const r of c.education) if (r.visible && EXAMPLE.schools.includes(r.school)) left.push(`formação na “${r.school}”`);
  return left;
}

export function progress(c: Content, git: GitState): Step[] {
  const p = c.profile;
  const left = exampleLeft(c);
  const isCopy = !!git.repo && git.repo.toLowerCase() !== TEMPLATE_REPO.toLowerCase();
  const repoUrl = git.repo ? `https://github.com/${git.repo}` : null;
  const profileOk =
    p.name.trim() !== EXAMPLE_NAME &&
    filled(p.role) &&
    filled(p.summary) &&
    (filled(p.email) || filled(p.githubUrl) || filled(p.linkedinUrl)) &&
    !left.some((l) => /do exemplo/.test(l));
  const hasProject = c.projects.some((r) => r.visible);
  const hasExperience = c.experiences.some((r) => r.visible);
  const pages = git.deploy === "pages-off" ? false : git.deploy === "success" ? true : null;

  return [
    {
      id: "copia",
      title: "Use a sua cópia do modelo",
      hint: "Este painel precisa estar no seu repositório (Use this template), senão o Publicar não tem para onde enviar.",
      href: `${GUIDE_URL}#1-copie-o-modelo`,
      done: isCopy,
    },
    {
      id: "pages",
      title: "Ligue o GitHub Pages",
      hint: "No GitHub: Settings → Pages → Source: GitHub Actions. Sem isso, o site não vai ao ar.",
      href: repoUrl && isCopy ? `${repoUrl}/settings/pages` : `${GUIDE_URL}#2-ligue-o-github-pages`,
      done: pages,
    },
    {
      id: "perfil",
      title: "Preencha o seu perfil",
      hint: "Nome, cargo, um resumo de 2 ou 3 frases e um contato (e-mail, GitHub ou LinkedIn). A foto é opcional.",
      href: "/admin#perfil",
      done: profileOk,
    },
    {
      id: "exemplo",
      title: "Tire o conteúdo do exemplo",
      hint: left.length ? `Ainda é do Brian: ${left.join(", ")}. Apague, esconda ou troque pelo seu.` : "Nada do Brian vai para o seu site.",
      href: left.some((l) => l.startsWith("projeto")) ? "/admin/projetos" : left.some((l) => l.startsWith("experiência")) ? "/admin/experiencias" : left.some((l) => l.startsWith("formação")) ? "/admin/formacao" : "/admin#perfil",
      done: left.length === 0,
    },
    {
      id: "conteudo",
      title: "Mostre o que você fez",
      hint: "Pelo menos 1 projeto e 1 experiência (estágio, freela e trabalho voluntário contam). Importar do LinkedIn adianta.",
      href: !hasProject ? "/admin/projetos" : !hasExperience ? "/admin/experiencias" : "/admin/importar",
      done: hasProject && hasExperience,
    },
    {
      id: "aparencia",
      title: "Escolha cor e fontes",
      hint: "Opcional: 6 cores e 3 pares de fontes. O site e o PDF mudam juntos.",
      href: "/admin/aparencia",
      done: c.theme.accent !== DEFAULT_THEME.accent || c.theme.font !== DEFAULT_THEME.font,
      optional: true,
    },
    {
      id: "publicado",
      title: "Publique",
      hint:
        git.deploy === "failed"
          ? "A última publicação falhou no GitHub. Veja o motivo em Actions → Publicar site."
          : git.deploy === "running"
            ? "Publicando no GitHub agora: leva 1 a 2 minutos."
            : "Clique em Publicar, no topo. Em 1 a 2 minutos o site está no ar.",
      href: git.deploy === "failed" && repoUrl ? `${repoUrl}/actions` : "#publicar",
      done: git.pending === 0 && git.deploy === "success",
    },
  ];
}

// O primeiro passo obrigatório ainda não feito (o "desconhecido" do Pages não trava a fila). null: tudo pronto.
export const nextStep = (steps: Step[]) => steps.find((s) => !s.optional && s.done === false) ?? null;
