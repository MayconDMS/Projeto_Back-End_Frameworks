# OneLog Backend

Backend inicial do OneLog em Flask. A API atual oferece cadastro de usuário e organização, login, logout e consulta da sessão autenticada. Ainda não existem endpoints de estoque, produtos, categorias ou movimentações.

## Demonstração acadêmica

Na raiz do repositório, execute:

```bash
./scripts/demo.sh
```

O comando instala/valida dependências, aplica as migrações, cria os dados de demonstração de forma idempotente e inicia Flask e Vite. Acesse `http://127.0.0.1:5173`; encerre ambos com `Ctrl+C`.

Contas locais:

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Administrador | `admin@demo.onelog.local` | `OneLogAdmin2026!` |
| Espectador | `viewer@demo.onelog.local` | `OneLogViewer2026!` |

As duas contas pertencem à organização **OneLog Demonstração**. O seed cria 3 categorias principais, 9 subcategorias e 8 produtos, incluindo itens com estoque baixo e zerado para ilustrar alertas. As senhas são armazenadas como hashes Argon2id. O seed pode ser executado novamente: atualiza os registros de demonstração sem duplicar produtos/categorias nem redefinir senhas que já existam.

Para preparar os dados sem iniciar os servidores, use `cd backend && poetry run python -m scripts.seed_demo`.

Essas credenciais são públicas e exclusivas para apresentação local; nunca as use em produção. O seed se recusa a executar quando `FLASK_ENV=production`.

Os registros de categorias/produtos são persistidos no SQLite e preparados para a evolução da API. Como ainda não há endpoints de estoque, o painel visual continua exibindo os dados estáticos originais do Figma Make; o seed não habilita cadastro/edição persistente dessas telas.

## Requisitos

- Python 3.11 ou superior
- Poetry

## Configuração e execução local

Na pasta `backend/`:

```bash
cd backend
poetry install
cp .env.example .env
poetry run flask --app run.py db upgrade
poetry run flask --app run.py run --host 127.0.0.1 --port 5000
```

Defina `ONELOG_SECRET_KEY` com um segredo aleatório antes de usar fora do ambiente local. `DATABASE_URL` aceita uma URL PostgreSQL ou um arquivo SQLite; o padrão é `backend/instance/onelog.sqlite`.

O Vite encaminha `/api` para `http://127.0.0.1:5000`, portanto o frontend e a API usam a mesma origem durante o desenvolvimento e não precisam de CORS. Defina `API_PROXY_TARGET` se a API estiver em outro endereço.

## Migrações

Após alterar os modelos, gere e aplique uma migração:

```bash
poetry run flask --app run.py db migrate -m "Descrição da alteração"
poetry run flask --app run.py db upgrade
```

## Testes

```bash
poetry run pytest
```

As sessões usam cookie assinado e HttpOnly. No desenvolvimento o cookie usa SameSite=Lax; em produção o padrão é SameSite=None e Secure para permitir a comunicação cross-site via HTTPS. Operações mutáveis requerem o token CSRF obtido na resposta de `GET /api/auth/me`. O perfil do criador da organização é `admin`; `viewer` é somente leitura. Ainda não há fluxo público para convidar ou criar usuários espectadores.

A documentação OpenAPI 3 e Swagger UI ficam disponíveis localmente em `http://127.0.0.1:5000/apidocs/`. O Swagger UI é servido pelo próprio backend, sem CDN ou outros serviços externos.

## Publicação no Render

O arquivo `../render.yaml` descreve o serviço web Flask e instala Gunicorn e o driver PostgreSQL. Para configurar o Render sem publicar automaticamente:

1. Crie um banco PostgreSQL no Render e um Web Service a partir deste repositório, usando o Blueprint `render.yaml`.
2. No serviço, defina `DATABASE_URL` com a **Internal Database URL** do banco PostgreSQL. Não versione nem compartilhe esse valor.
3. Confirme `FLASK_ENV=production`, `ONELOG_SECRET_KEY` gerada pelo Render, `SESSION_COOKIE_SECURE=1`, `SESSION_COOKIE_SAMESITE=None` e `FRONTEND_ORIGINS=https://maycondms.github.io`. A origem não inclui o caminho `/Projeto_Back-End_Frameworks/`.
4. Após o serviço e o banco estarem configurados, abra o Shell do serviço e aplique as migrações:

   ```bash
   poetry run flask --app run.py db upgrade
   ```

5. O comando de inicialização do serviço é `gunicorn run:app --bind 0.0.0.0:$PORT`. A verificação de saúde usa `GET /api/auth/me`.

O Flask mantém sessões assinadas em cookie HttpOnly (não JWT). O CORS permite somente as origens em `FRONTEND_ORIGINS`, com credenciais e cabeçalhos CSRF; não use `*` com cookies. Navegadores podem bloquear cookies de terceiros entre `github.io` e `onrender.com`; para autenticação mais confiável em todos os navegadores, use domínios próprios sob o mesmo domínio registrável (por exemplo, `app.exemplo.com` e `api.exemplo.com`) e atualize as origens configuradas. As telas e operações de estoque continuam sendo uma demonstração estática até a implementação dos endpoints correspondentes.
