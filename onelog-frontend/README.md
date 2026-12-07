# OneLog ERP — Front-end

Interface do ERP OneLog recuperada do projeto Figma Make. O frontend fica isolado em `onelog-frontend/`; o backend Flask é mantido separadamente em `backend/`.

## Tecnologias

- React 19 + TypeScript
- Vite
- Tailwind CSS 4

## Executar localmente

```bash
npm install
npm run dev
```

Inicie também o backend em `http://127.0.0.1:5000` seguindo `../backend/README.md`. O servidor Vite encaminha as chamadas `/api` para esse endereço; configure `API_PROXY_TARGET` caso o backend esteja em outro host.

Para subir os dois servidores e preparar as contas/dados locais de apresentação de uma vez, use `../scripts/demo.sh` na raiz do repositório. As credenciais de demonstração estão em `../backend/README.md`.

## Build de produção

```bash
npm run build
npm run preview
```

O build de publicação usa o caminho base `/Projeto_Back-End_Frameworks/`, definido automaticamente pelo GitHub Actions. O `BrowserRouter` usa a base do Vite e o workflow publica uma cópia do `index.html` como `404.html`, permitindo abrir/atualizar rotas do cliente no GitHub Pages.

## API REST

O login, cadastro, consulta da sessão e logout usam os endpoints de autenticação Flask. A URL base pode ser configurada em `.env.local` por `VITE_API_BASE_URL` quando necessário; por padrão as chamadas usam o proxy local do Vite. Para GitHub Pages, configure a variável de repositório `VITE_API_BASE_URL` com a URL HTTPS pública do serviço Render (por exemplo, `https://onelog-api.onrender.com`). Os dados e operações de estoque ainda não estão conectados à API.

## Publicação no GitHub Pages

O workflow `../.github/workflows/deploy-frontend.yml` compila e publica o frontend quando há push em `main` (ou execução manual). Em **Settings → Pages**, selecione **GitHub Actions** como origem. Configure `VITE_API_BASE_URL` em **Settings → Secrets and variables → Actions → Variables**; essa URL é pública e não deve conter segredos. A URL do site do projeto será `https://maycondms.github.io/Projeto_Back-End_Frameworks/`.

O domínio `github.io` e o Render são sites diferentes. O backend usa cookie de sessão `SameSite=None; Secure`, mas políticas de bloqueio a cookies de terceiros dos navegadores ainda podem impedir a persistência de sessões. Para evitar essa limitação, configure domínios próprios para o frontend e a API sob o mesmo domínio registrável e atualize `FRONTEND_ORIGINS` no Render.
