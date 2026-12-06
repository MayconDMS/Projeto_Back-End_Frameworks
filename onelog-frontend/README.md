# OneLog ERP — Front-end

Interface do ERP OneLog recuperada do projeto Figma Make. O frontend fica isolado em `onelog-frontend/`; o backend Flask será desenvolvido separadamente em `backend/`.

## Tecnologias

- React 19 + TypeScript
- Vite
- Tailwind CSS 4

## Executar localmente

```bash
npm install
npm run dev
```

## Build de produção

```bash
npm run build
npm run preview
```

## API REST

O frontend ainda não está conectado a uma API. Para preparar a URL base quando o backend estiver disponível, copie `.env.example` para `.env.local` e defina `VITE_API_BASE_URL`. Nenhum endpoint está definido nesta etapa.
