# Guia passo a passo: do zero ao site no ar

Leva uns 15 minutos, mais o tempo de preencher o seu conteúdo. Funciona no navegador: você não instala nada.
Dá para fazer pelo celular, mas no computador é bem mais fácil.

**Você precisa de:** uma [conta gratuita no GitHub](https://github.com/signup). Se ainda não tem, crie e confirme o e-mail antes de começar.

Cada passo diz **o que clicar**, **como saber que deu certo** e **o que fazer se aparecer outra coisa**.

---

## 1. Copie o modelo

1. Entre no GitHub e abra [**Use this template → Create a new repository**](https://github.com/eduardoerig/portifolIA/generate).
2. Em **Repository name**, escreva `seu-usuario.github.io`, trocando `seu-usuario` pelo seu nome de usuário do GitHub
   (aparece no canto de cima, na sua foto). Exemplo: se o usuário é `bia-dev`, o nome é `bia-dev.github.io`.
3. Deixe marcado **Public**.
4. Clique em **Create repository**.

✅ **Deu certo quando:** abre a página do repositório novo, com o endereço `github.com/seu-usuario/seu-usuario.github.io`.

| Se aparecer… | Faça |
|---|---|
| A página do modelo, sem o formulário | Você não está logado. Entre no GitHub e abra o link do passo 1 de novo. |
| "Repository name already exists" | Você já criou antes. Abra o que existe (`github.com/seu-usuario`) e siga para o passo 2. |
| Quer outro nome (ex.: `portfolio`) | Pode. O site fica em `seu-usuario.github.io/portfolio` em vez de `seu-usuario.github.io`. |

## 2. Ligue o GitHub Pages

É o que coloca o site no ar. Só precisa fazer uma vez.

1. No repositório novo, clique em **Settings** (no topo, à direita). No celular, fica no menu **···**.
2. No menu da esquerda, clique em **Pages**.
3. Em **Build and deployment → Source**, escolha **GitHub Actions**. Salva sozinho; não há botão de salvar.

✅ **Deu certo quando:** o campo *Source* mostra **GitHub Actions**.

| Se aparecer… | Faça |
|---|---|
| Não vê **Settings** | O repositório não é seu (você está no modelo). Volte ao passo 1. |
| "Upgrade or make this repository public" | O repositório ficou privado. Em **Settings → General**, lá embaixo, **Change visibility → Public**. |

> Esqueceu este passo? Sem problema: o painel avisa na lista **Seu progresso** e depois de **Publicar**, com o link direto para esta tela.

## 3. Abra o painel

1. Na página do repositório, clique no botão verde **Code** → aba **Codespaces** → **Create codespace on main**.
2. Abre uma página parecida com um editor de código (é o VS Code no navegador). Não precisa mexer no código.
3. Se aparecer **"Do you trust the authors of the files?"**, clique em **Yes, I trust the authors**: os arquivos são do seu repositório.
4. Abre o arquivo **COMECE-AQUI.md**. No terminal, embaixo, a instalação roda sozinha: na primeira vez leva 1 ou 2 minutos.
5. Quando o terminal mostrar **✔ Painel pronto**, o painel abre numa aba nova.

✅ **Deu certo quando:** você vê o painel, com a lista **Seu progresso** no topo.

| Se aparecer… | Faça |
|---|---|
| A aba do painel não abriu | Clique na aba **PORTAS** (embaixo, ao lado de *Terminal*) e no endereço da porta **3000**. Ou permita pop-ups para o site. |
| O site do Brian em vez do painel | Clique em **✎ Editar no painel**, no canto de baixo. |
| O terminal sumiu ou o painel parou de responder | Menu **☰ → Terminal → New Terminal**, digite `npm run painel` e aperte Enter. |
| "Codespace usage limit" | A cota gratuita do mês acabou. Ela renova todo mês; enquanto isso, o site publicado continua no ar. |

> Deixe a aba do Codespaces aberta enquanto usa o painel: é ela que mantém o painel ligado.

## 4. Preencha seguindo "Seu progresso"

<img alt="A lista Seu progresso no topo do painel, com o próximo passo em destaque" src="readme/guia-progresso.png" width="640">

A lista no topo do painel mostra o que falta, na ordem. O passo em destaque tem o botão **Fazer agora**, que leva à tela certa.

- **Atalho:** em **Importar**, envie a exportação do LinkedIn e o painel preenche quase tudo. O LinkedIn manda o arquivo
  por e-mail (em minutos ou horas); enquanto isso, preencha à mão.
- **Tire o conteúdo do exemplo:** os projetos e experiências do Brian têm botões para apagar ou esconder.
  A lista diz exatamente o que ainda é do exemplo.
- **Campos com \* são obrigatórios** para salvar aquela tela; o painel diz qual falta assim que você sai do campo.
  O **Publicar** nunca trava: ele só avisa o que ainda é do exemplo.
- **Tudo salva sozinho.** A bolinha no topo fica verde em **salvo**.
- O inglês é opcional: com os campos em inglês vazios, o site usa o português.

## 5. Publique e confira

1. Clique em **Publicar**, no topo do painel. O número no botão é quantas mudanças ainda não foram para o site.
2. Se ainda houver algo do exemplo, o painel mostra o quê. Escolha **Voltar e revisar** ou **Publicar mesmo assim**.
3. Um quadro mostra o andamento no GitHub: *Conferindo o conteúdo → Montando o site → Colocando no ar*. Leva 1 ou 2 minutos.
4. Quando aparecer **✓ Seu site está no ar**, clique em **Abrir meu site**.


| Se o quadro disser… | Faça |
|---|---|
| "Falta ligar o GitHub Pages" | Clique em **Resolver no GitHub**, faça o passo 2 e publique de novo. |
| "O conteúdo tem um erro" | Clique em **Resolver no GitHub** para ver qual campo. Corrija no painel e publique de novo. |
| "Sem permissão para publicar" | O painel está aberto no modelo, não na sua cópia. Faça o passo 1 e abra o painel nela. |
| "Não deu para acompanhar daqui" | O site deve atualizar mesmo assim. Confira em **Actions → Publicar site** no seu repositório. |
| O site abre, mas com o texto antigo | O navegador guardou a versão anterior: recarregue a página em 1 minuto. |

## 6. Voltar a editar outro dia

1. Abra o seu repositório → **Code → Codespaces** → clique no codespace que já existe (não crie outro).
2. Espere o **✔ Painel pronto**, edite e clique em **Publicar**.

| Se… | Faça |
|---|---|
| O codespace sumiu | O GitHub apaga os parados há 30 dias. Crie outro (passo 3): o que você publicou está salvo, e o que ficou sem publicar está na branch `rascunho`. |
| Quer mudar algo pelo celular, rápido | Dá para editar o arquivo `conteudo/conteudo.json` direto no GitHub, mas o painel é mais seguro. |

---

Ainda travou? Abra uma [issue](https://github.com/eduardoerig/portifolIA/issues) dizendo em que passo e o que apareceu na tela.
