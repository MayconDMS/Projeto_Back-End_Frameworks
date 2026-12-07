# Projeto_Back-End_Frameworks

## Sumário

- [Início](#projeto_back-end_frameworks)
- [1. Sobre o Projeto](#1-sobre-o-projeto)
- [2. Ambiente de Desenvolvimento](#2-ambiente-de-desenvolvimento)
- [3. Front End](#3-front-end)
- [4. Back End](#4-back-end)
- [5. Arquitetura](#5-arquitetura)
- [6. Branches — GitHub Flow](#6-branches----github-flow)
- [7. Pull Requests](#7-pull-requests)
- [8. Issues](#8-issues)
- [9. Divisão de Tarefas](#9-divisao-de-tarefas)
- [10. Demonstração acadêmica](#10-demonstracao-academica)

## 1. Sobre o Projeto

Projeto desenvolvido para a disciplina de **Back-end Frameworks**, ministrada pelo professor **Cloves Rocha**, no curso de **Sistemas de Informação da UNINASSAU Olinda**.

#### 1.1. Sobre o Sistema

ERP voltado à gestão logística para empresas de varejo, com foco na integração dos processos de produtos, fornecedores, estoque, centros de distribuição, pedidos, expedição, transporte e entregas.

O sistema acompanha o ciclo do pedido desde o processamento até a entrega ao cliente, permitindo o controle das movimentações de estoque e o monitoramento do desempenho da operação logística por meio de indicadores e relatórios.

## 2. Ambiente de Desenvolvimento

O frontend exige Node.js e npm. O backend exige Python 3.11+ e Poetry. Instruções completas de configuração, execução e testes estão em `onelog-frontend/README.md` e `backend/README.md`.

Para executar a API, use `cd backend && poetry install`, aplique as migrações com `poetry run flask --app run.py db upgrade` e inicie com `poetry run flask --app run.py run --host 127.0.0.1 --port 5000`. O Swagger UI local fica em `/apidocs/`.

## 3. Front End

O front-end está em `onelog-frontend/` e utiliza React 19, TypeScript, Vite e Tailwind CSS 4. Para executar localmente, acesse essa pasta, instale as dependências com `npm install` e inicie o servidor com `npm run dev`. O guia completo está em `onelog-frontend/README.md`.

O front-end usa a API REST para autenticação. Os dados e operações de estoque permanecem como demonstração estática.

## Publicação online

A publicação está preparada, mas não é executada por esta alteração: o frontend pode ser publicado pelo GitHub Actions no GitHub Pages e a API Flask pode rodar no Render com PostgreSQL. Consulte [onelog-frontend/README.md](onelog-frontend/README.md) para configurar Pages e [backend/README.md](backend/README.md) para configurar o serviço Render, variáveis de ambiente e migrações. A API atual implementa somente autenticação; estoque e demais operações visuais continuam demonstrativos.

## 4. Back End

- **Linguagem:** Python
- **Framework:** Flask
- **ORM:** Flask-SQLAlchemy
- **Migrações:** Flask-Migrate
- **Hashing:** Argon2id (`argon2-cffi`)
- **Banco inicial:** SQLite
- **Sessão:** cookie HttpOnly, SameSite=Lax e proteção CSRF

O backend implementa cadastro e login com criação automática da organização, consulta e encerramento da sessão. As tabelas iniciais incluem usuários, organizações, categorias e produtos; endpoints de produtos, estoque, categorias, movimentações ou administração de usuários ainda não existem.

No desenvolvimento, o Vite encaminha `/api` ao Flask, evitando CORS entre as aplicações. Consulte `backend/README.md` para configuração do segredo de sessão, migrações e documentação Swagger.

## 10. Demonstração acadêmica

### Preparar e iniciar

Na raiz do repositório, execute:

```bash
./scripts/demo.sh
```

O script instala/verifica dependências, aplica as migrações, prepara as contas e os dados fictícios sem duplicá-los e inicia o backend e o frontend. Abra `http://127.0.0.1:5173` no navegador. Para encerrar os servidores, volte ao terminal do script e pressione `Ctrl+C`.

### Testar como Administrador

Na tela de login, use:

- **E-mail:** `admin@demo.onelog.local`
- **Senha:** `OneLogAdmin2026!`

Após entrar, confira a tela de Estoque, navegue pelas categorias, movimentações e relatórios e observe que o perfil Administrador também tem acesso às opções administrativas disponíveis no painel, como Auditoria e Configurações. Use o botão de sair para encerrar a sessão.

### Testar como Espectador

Entre novamente com:

- **E-mail:** `viewer@demo.onelog.local`
- **Senha:** `OneLogViewer2026!`

Confira que o Espectador pode consultar as telas disponíveis, mas não vê os controles administrativos de cadastro/alteração e não tem acesso às opções de Auditoria e Configurações. Encerre a sessão pelo botão de sair.

### Testar cadastro e documentação da API

Na tela `/login`, selecione **Criar conta**, preencha os dados do usuário e o nome de uma organização e envie o formulário. O cadastro deve criar a organização, atribuir o perfil Administrador ao criador, autenticar a conta e encaminhar para `/estoque`. A sessão permanece ativa ao atualizar a página; depois de sair, `/estoque` redireciona para `/login`.

A documentação interativa da API está disponível em `http://127.0.0.1:5000/apidocs/`. O script de preparação de dados também pode ser executado novamente sem duplicar os usuários, categorias e produtos de demonstração.

### Executar verificações automatizadas

Com as dependências instaladas, os testes do backend podem ser executados com:

```bash
cd backend
poetry run pytest
```

Para verificar a compilação do frontend:

```bash
cd onelog-frontend
npm run build
```

**Limitação da demonstração:** os registros fictícios de categorias e produtos ficam no SQLite, mas as telas do estoque ainda exibem a amostra estática original do Figma Make. A API ainda não oferece endpoints para consultar ou alterar esses dados; portanto, cadastros e movimentações nas telas não são persistidos.

## 5. Arquitetura

O projeto seguirá uma **arquitetura em camadas**, separando responsabilidades para facilitar manutenção e evolução do sistema.

Fluxo esperado de responsabilidades:

**Routes → Services → Repositories → Database**

- **Routes:** recebem as requisições e devolvem as respostas da API.
- **Services:** concentram as regras de negócio.
- **Repositories:** cuidam do acesso e persistência dos dados.
- **Database:** camada de armazenamento dos dados.

## 6. Branches — GitHub Flow

> **Regra importante:** o projeto seguirá **GitHub Flow**.

1. A `main` é a branch principal.
2. Não se deve desenvolver diretamente na `main`.
3. Para trabalhar em uma tarefa, deve-se criar uma nova branch a partir da `main`.
4. O desenvolvimento deve ser feito nessa branch.
5. Após concluir a alteração, deve-se fazer `push`.
6. Em seguida, deve-se abrir um Pull Request.
7. O código deve ser revisado por outros integrantes.
8. Depois da revisão e aprovação, o PR pode ser integrado à `main`.

Exemplos de nomes de branch:

- `feature/login`
- `feature/cadastro-usuario`
- `fix/erro-login`
- `docs/readme`

**Cada alteração deve ficar isolada em uma branch apropriada.**

## 7. Pull Requests

> **Regra importante:** Pull Request não é só envio de código — é revisão e colaboração.

Os Pull Requests são parte essencial do processo de desenvolvimento. O objetivo principal de um PR é:

- resumir o que o desenvolvedor alterou;
- explicar, quando necessário, o motivo das alterações;
- indicar qual parte do projeto foi modificada;
- permitir que outros integrantes revisem o código antes do merge.

Um integrante deve conseguir abrir um PR e entender rapidamente o que foi feito e o que precisa ser revisado.

## 8. Issues

> **Regra importante:** antes de começar qualquer tarefa, consulte as **Issues**.

As Issues serão usadas para organizar:

- tarefas pendentes;
- funcionalidades;
- bugs;
- problemas encontrados;
- outras demandas relacionadas ao projeto.

Se alguém encontrar um bug ou problema que ainda esteja registrado, deve criar uma Issue com o máximo de detalhes úteis.

Exemplo:

> Bug: erro durante a validação do login.  
> Local: `app/routes/auth.py`, linha 17.  
> Descrição: a aplicação retorna `200` mesmo quando a senha fornecida está incorreta.

Informar arquivo, função, linha e comportamento observado ajuda os outros integrantes a localizar e resolver o problema mais rápido.

## 9. Divisão de Tarefas

> **Façam o que quiserem, só avisem para evitar que duas pessoas trabalhem na mesma coisa. E peçam ajuda se precisarem.**

No início, não teremos uma divisão rígida de responsabilidades. Cada integrante pode contribuir na parte que quiser, mas deve avisar o grupo para evitar trabalho duplicado. Se travar em algum[...]