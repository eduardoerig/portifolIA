import Link from "next/link";
import { notFound } from "next/navigation";
import GuardedLink from "@/components/admin/GuardedLink";
import ItemCard from "@/components/admin/ItemCard";
import ItemEditor from "@/components/admin/ItemEditor";
import ListRow from "@/components/admin/ListRow";
import RowActions from "@/components/admin/RowActions";
import type { Locale } from "@/i18n/locales";
import { itemTitle } from "@/lib/itemTitle";
import { pick, toLevel } from "@/lib/localize";
import { resolveSkillIcon } from "@/lib/skillIcons";
import { ORDER, table, type Kind } from "@/lib/tables";

// intro: para que serve a seção, com um exemplo do que funciona bem, para quem nunca montou um portfólio.
const SECTIONS: Record<string, { kind: Kind; title: string; intro: string }> = {
  projetos: {
    kind: "project",
    title: "Projetos",
    intro: "O que você construiu: trabalho, curso, faculdade ou estudo por conta própria. 2 a 4 bem descritos valem mais que 10: diga o problema, o que você fez e com quais tecnologias, e ponha o link do código ou da demo.",
  },
  experiencias: {
    kind: "experience",
    title: "Experiências",
    intro: "Onde você trabalhou. Estágio, freela, monitoria e trabalho voluntário contam. Em cada uma, 2 ou 3 frases do que você fez e do resultado (ex.: “Reduzi o tempo do relatório de 2 horas para 5 minutos”).",
  },
  competencias: {
    kind: "skill",
    title: "Competências",
    intro: "Linguagens, ferramentas e habilidades, agrupadas (ex.: Linguagens, Front-end, Banco de dados). Prefira as que você usou de verdade num projeto; o ícone aparece sozinho.",
  },
  formacao: {
    kind: "education",
    title: "Formação",
    intro: "Faculdade, técnico, bootcamp e cursos relevantes. Em andamento também conta: use o período “2024 – atual”.",
  },
  idiomas: {
    kind: "language",
    title: "Idiomas",
    intro: "Os idiomas que você fala e o nível em cada um. Vai para o site e para o currículo em PDF.",
  },
};

type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ novo?: string; editar?: string }>;
};

export default async function SectionPage({ params, searchParams }: Props) {
  const { section } = await params;
  const { novo, editar } = await searchParams;
  const config = SECTIONS[section];
  if (!config) notFound();

  const { kind, title, intro } = config;
  const base = `/admin/${section}`;
  const rows = await table(kind).findMany({ orderBy: ORDER });
  const editing = editar ? rows.find((r) => r.id === Number(editar)) : undefined;

  // Prévia da competência: as visíveis, localizadas como o site faz, nos dois idiomas.
  const visible = rows.filter((r) => r.visible);
  const localized = (locale: Locale) =>
    visible.map((s) => {
      const name = pick(locale, s.name as string, s.nameEn as string | null);
      return { id: s.id, name, group: pick(locale, s.group as string, s.groupEn as string | null), level: toLevel(s.level as string | null), icon: resolveSkillIcon(name) };
    });
  const siblings = kind === "skill" ? { pt: localized("pt"), en: localized("en") } : undefined;

  const open = Boolean(novo || editing);

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">{title}</h1>
        {open ? (
          <GuardedLink href={base} className="btn">← Voltar para a lista</GuardedLink>
        ) : (
          <Link href={`${base}?novo=1`} className="btn btn-primary">+ Novo</Link>
        )}
      </div>
      {!open && (
        <p className="max-w-prose text-sm text-[var(--muted)]">
          {intro} Itens do exemplo (do Brian) você apaga ou esconde com os botões ao lado de cada um.
        </p>
      )}

      {open ? (
        // key: trocar de item recria o formulário com os valores certos
        <ItemEditor key={editing?.id ?? "novo"} kind={kind} row={editing ?? null} base={base} siblings={siblings} />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r, i) => (
            <ListRow key={r.id} rowKey={`${kind}:${r.id}`}>
              <ItemCard kind={kind} row={r} href={`${base}?editar=${r.id}`} icon={kind === "skill" ? resolveSkillIcon(String(r.name)) : undefined} />
              <RowActions kind={kind} id={r.id} name={itemTitle(kind, r)} visible={r.visible} editHref={`${base}?editar=${r.id}`} first={i === 0} last={i === rows.length - 1} />
            </ListRow>
          ))}
          {rows.length === 0 && (
            <li className="text-sm text-[var(--muted)]">
              Nenhum item ainda. <Link href={`${base}?novo=1`} className="underline">Adicionar o primeiro</Link>
            </li>
          )}
        </ul>
      )}
    </>
  );
}
