# Site do Yulo Meira

Site estático, sem dependências, com painel em `/admin`. **Todos os arquivos ficam soltos no repositório, sem pastas.** O `build.mjs` organiza tudo na hora de publicar.

| Arquivo | O que é |
| --- | --- |
| `site.json`, `fotos.json`, `projetos.json`, `artigo-*.json` | Conteúdo que o painel edita |
| `build.mjs` | Modelos das páginas |
| `conteudo.mjs` | Textos das páginas por profissão |
| `estilo.css`, `site.js` | Visual e interações |
| `painel.*`, `blocos.js` | O painel |
| `painel-api.js`, `contato-api.js` | Login, gravação e e-mail do formulário |

Não mude o nome dos arquivos.

## Publicar pela primeira vez

1. **GitHub:** crie um repositório **privado** chamado `site-yulo`. Descompacte o zip, abra a pasta, selecione **todos os arquivos** (Ctrl+A ou Cmd+A) e arraste de uma vez pra página do repositório (`uploading an existing file`). Espere terminar e confirme em `Commit changes`.
2. **Vercel:** em `Add New > Project`, escolha o repositório e clique em `Deploy`. Não mude nenhuma configuração.
3. **Token:** no GitHub, abra `Settings > Developer settings > Fine-grained tokens > Generate new token`. Em `Repository access`, escolha só o `site-yulo`. Em `Permissions`, ligue `Contents: Read and write`. Copie o token e anote a data em que ele vence.
4. **Senha:** na Vercel, em `Settings > Environment Variables`, crie `ADMIN_SENHA` (12 caracteres ou mais, que você não usa em outro lugar) e `GITHUB_TOKEN` (o token do passo 3).
5. Em `Deployments`, abra o menu do último e clique em `Redeploy`. O painel fica em `seudominio/admin`.

O endereço usado no Google acompanha o domínio de produção. Pra fixar outro, crie `SITE_URL`.

## O painel

- **Artigos:** cria, guarda rascunho, publica, edita, tira do ar e apaga.
- **Projetos:** adiciona, reordena, esconde e apaga.
- **Páginas:** clique em um texto ou foto e troque. Também muda o título do Google e a mensagem do WhatsApp de cada página.
- **Ajustes:** WhatsApp, Instagram e mensagem do orçamento.

Cada publicação vira um registro no GitHub, e a Vercel atualiza o site em cerca de um minuto. Rascunhos ficam no repositório e não geram publicação, por isso ele precisa ser privado. Pra desfazer, use `Instant Rollback` na Vercel.

Ficam no código: a foto grande da abertura, o menu e as perguntas do diagnóstico.

## Variáveis (Settings > Environment Variables)

| Nome | Pra que serve | Obrigatória |
| --- | --- | --- |
| `ADMIN_SENHA` | Senha do painel, com 12 caracteres ou mais | Pro painel |
| `GITHUB_TOKEN` | Deixa o painel gravar neste repositório | Pro painel |
| `RESEND_API_KEY` | Envia a cópia do formulário por e-mail (conta em resend.com) | Pra receber por e-mail |
| `CONTATO_EMAIL` | Seu e-mail, que recebe os pedidos | Pra receber por e-mail |
| `CONTATO_REMETENTE` | Remetente com domínio verificado no Resend | Não |
| `CLARITY_ID` | Liga o Microsoft Clarity | Não |
| `SITE_URL` | Fixa o domínio | Não |

Sem as duas primeiras, o formulário continua abrindo o WhatsApp normalmente. Sem domínio verificado, o Resend só entrega no e-mail da própria conta.

## Depois de publicar

1. Cadastre o domínio no Google Search Console e envie `/sitemap.xml`.
2. Coloque o link no Perfil da Empresa no Google e na bio do Instagram.
3. O Clarity usa cookies. Antes de ligar, avalie incluir um aviso de consentimento.

Pra ver no computador: `node build.mjs` e abra a pasta `dist` com um servidor local.
