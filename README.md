# portifol<sub>**IA**</sub>

Seu portfólio e seu currículo em PDF, no ar de graça, sem escrever código.

- Site em português e inglês, com projetos, experiências, competências e formação.
- Currículo em PDF gerado do mesmo conteúdo: um modelo visual e um simples, que os filtros de vagas leem bem.
- Painel para editar tudo com prévia ao vivo. Ele salva sozinho.
- Publicado no GitHub Pages: sem servidor, sem banco de dados, sem conta extra e sem custo.

## Como ter o seu

1. Clique em **Use this template** e crie o repositório com o nome `seu-usuario.github.io`. Com esse nome, o site fica em `https://seu-usuario.github.io`. Com outro nome, ele fica em `https://seu-usuario.github.io/nome-do-repositorio`.
2. No repositório novo, vá em **Settings → Pages** e, em *Source*, escolha **GitHub Actions**.
3. Abra o painel (veja abaixo) e troque o conteúdo de exemplo pelo seu.
4. Envie as mudanças para a branch `main`. Em um ou dois minutos o site está no ar.

## O painel

Você precisa do [Node.js 22](https://nodejs.org) e do [git](https://git-scm.com).

```bash
git clone https://github.com/seu-usuario/seu-usuario.github.io
cd seu-usuario.github.io
npm install
npm run painel
```

O painel abre em [http://localhost:3000/admin](http://localhost:3000/admin), e o site em [http://localhost:3000](http://localhost:3000).

Tudo o que você edita é gravado em dois lugares:
- `conteudo/conteudo.json`: os textos;
- `public/uploads/`: as imagens.

Para publicar, envie essas mudanças:

```bash
git add conteudo public/uploads
git commit -m "Atualiza meu portfólio"
git push
```

O painel só existe no seu computador e não vai para o site publicado, por isso não tem senha.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run painel` | Abre o painel e o site no seu computador |
| `npm run build` | Gera o site estático em `out/` (o GitHub faz isso sozinho ao publicar) |
| `npm test` | Roda os testes |
| `npm run test:build` | Gera o site de verdade e confere páginas, currículos e links |

## Licença

[MIT](LICENSE)
