# portifol<sub>**IA**</sub>

Seu portfólio e seu currículo em PDF, no ar de graça, sem escrever código.

- Site em português e inglês, com projetos, experiências, competências e formação.
- Currículo em PDF gerado do mesmo conteúdo: um modelo visual e um simples, que os filtros de vagas leem bem.
- Painel para editar tudo com prévia ao vivo. Ele salva sozinho.
- Publicado no GitHub Pages: sem servidor, sem banco de dados, sem conta extra e sem custo.

## Como ter o seu

1. Clique em **Use this template → Create a new repository** e dê o nome `seu-usuario.github.io`. Assim o site fica em `https://seu-usuario.github.io`. Com outro nome, ele fica em `https://seu-usuario.github.io/nome-do-repositorio`.
2. No repositório novo, vá em **Settings → Pages** e, em *Source*, escolha **GitHub Actions**.
3. Abra o painel: **Code → Codespaces → Create codespace on main**. Em um ou dois minutos o painel abre sozinho numa aba nova. É de graça dentro da cota mensal do GitHub, e você não instala nada. Se o VS Code perguntar se você confia nos autores dos arquivos, clique em **Confiar**: os arquivos são os do seu repositório. Se o navegador bloquear a aba nova, abra a aba **Portas** e clique no endereço da porta 3000.
4. Troque o conteúdo de exemplo pelo seu. Tudo salva sozinho.
5. Clique em **Publicar**. Em um ou dois minutos o site está no ar.

Quer só experimentar o painel antes? [Abra o painel de exemplo no Codespaces](https://codespaces.new/eduardoerig/portifolIA?quickstart=1). Ali dá para mexer à vontade, mas só a sua cópia pode publicar.

### Cópia de segurança

O GitHub apaga um codespace parado há 30 dias, mesmo que haja mudanças não publicadas. Por isso, enquanto você edita sem publicar, o painel guarda uma cópia na branch `rascunho` a cada 10 minutos.

Para recuperar uma cópia:
1. No GitHub, abra a branch `rascunho`.
2. Crie um pull request para a `main` e faça o merge. O site publica em seguida.

## No seu computador (opcional)

Você precisa do [Node.js 22](https://nodejs.org) e do [git](https://git-scm.com).

```bash
git clone https://github.com/seu-usuario/seu-usuario.github.io
cd seu-usuario.github.io
npm install
npm run painel
```

O painel abre em [http://localhost:3000/admin](http://localhost:3000/admin), e o botão **Publicar** funciona igual.

Na primeira vez, o git pede para você entrar no GitHub:
- **no Windows,** a janela de login abre sozinha;
- **nos outros sistemas,** use o [GitHub CLI](https://cli.github.com) e rode `gh auth login`.

O painel só atende o seu próprio computador (ou o seu codespace) e não vai para o site publicado, por isso não tem senha. Tudo o que você edita fica em `conteudo/conteudo.json` e `public/uploads/`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run painel` | Abre o painel e o site no seu computador |
| `npm run build` | Gera o site estático em `out/` (o GitHub faz isso sozinho ao publicar) |
| `npm test` | Roda os testes |
| `npm run test:build` | Gera o site de verdade e confere páginas, currículos e links |

## Licença

[MIT](LICENSE)
