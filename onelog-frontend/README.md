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

## API REST

O login, cadastro, consulta da sessão e logout usam os endpoints de autenticação Flask. A URL base pode ser configurada em `.env.local` por `VITE_API_BASE_URL` quando necessário; por padrão as chamadas usam o proxy local do Vite. Os dados e operações de estoque ainda não estão conectados à API.
