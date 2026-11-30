// O conteúdo de exemplo (conteudo/conteudo.json do modelo), para o painel saber o que ainda é do Brian.
export const EXAMPLE_NAME = "Brian Exemplo";

export const EXAMPLE = {
  email: "brian@exemplo.com",
  githubUrl: "https://github.com/brian-exemplo",
  linkedinUrl: "https://www.linkedin.com/in/brian-exemplo",
  projects: ["Agenda de consultas", "Painel de vendas", "Bot de pedidos"],
  companies: ["Empresa Exemplo", "Agência Modelo"],
  schools: ["Faculdade Exemplo"],
};

export const isExampleContent = (profileName: string) => profileName.trim() === EXAMPLE_NAME;
