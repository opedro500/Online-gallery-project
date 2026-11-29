# Natalart — Galeria Online & E-commerce de Arte

Plataforma web de e-commerce voltada para artistas independentes de Natal/RN exporem e venderem suas obras diretamente para clientes, com autenticação segura via JWT em cookie `httpOnly`, controle de papéis (`buyer`, `seller`, `admin`), gestão de estoque, fluxo completo de pedidos e painel administrativo.

---

## Como Rodar o Projeto

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente (`.env`)
Crie um arquivo `.env` na raiz do projeto com base no `.env.example`:

```env
PORT=3000
MONGO_URI=mongodb://admin:secret@localhost:27017/natalart?authSource=admin
JWT_SECRET=sua_chave_secreta_aqui

# Usado apenas pelo script: npm run seed:admin
ADMIN_NAME=Admin Natalart
ADMIN_EMAIL=admin@natalart.com
ADMIN_PASSWORD=troque_esta_senha
```

Para gerar uma `JWT_SECRET` segura pelo terminal:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. Configurar o Banco de Dados (MongoDB)

#### Opção A (Padrão): MongoDB via Docker
Com o Docker Desktop em execução, suba o container definido no `docker-compose.yml`:
```bash
docker compose up -d
```
A `MONGO_URI` padrão do `.env.example` já está pronta para essa conexão (`admin` / `secret` na porta `27017`).

*(Para parar o container depois: `docker compose down`.)*

#### Opção B (Opcional): MongoDB Atlas (Nuvem)
Se preferir conectar na sua conta do **MongoDB Atlas** sem usar Docker:
1. No painel do Atlas, vá em **Clusters → Connect → Drivers (Node.js)** e copie a connection string.
2. Substitua a `MONGO_URI` no seu `.env`, incluindo `/natalart` antes do `?`:
   ```env
   MONGO_URI=mongodb+srv://<usuario>:<senha>@cluster0.<codigo>.mongodb.net/natalart?retryWrites=true&w=majority
   ```
3. Certifique-se de que:
   - A senha não possui caracteres especiais sem URL-encode (ex.: `@` → `%40`), ou use apenas letras e números.
   - Seu IP está liberado em **Security → Network Access** (ou `0.0.0.0/0` em desenvolvimento).
   - O usuário em **Database Access** tem permissão de leitura e escrita (*Read and write*).

### 4. Criar o primeiro usuário Administrador
```bash
npm run seed:admin
```

### 5. Iniciar o servidor
```bash
npm run dev
```

Acesse no navegador: `http://localhost:3000` (redireciona automaticamente para `/login` se não autenticado, `/home` para clientes/artistas ou `/admin` para administradores).

---

## Funcionalidades Principais

- **Autenticação e Controle de Acesso (RBAC):**
  - Cadastro sempre atribui automaticamente a role `buyer` (Cliente).
  - Login com JWT em cookie `httpOnly` (também compatível com `Authorization: Bearer <token>` no Postman).
  - Proteção real de páginas e APIs no servidor via middlewares (`authenticatePage`, `authorizePage`, `authenticateApi`, `authorizeApi`).
  - `admin` é uma role exclusiva: ao logar, o administrador é redirecionado diretamente para `/admin`.
- **Fluxo Cliente → Artista:**
  - Clientes podem editar perfil/avatar e ativar o perfil de **Artista (`seller`)** em `/profile`.
  - Artistas gerenciam seu catálogo em `/seller` (publicar, editar, controlar estoque e excluir obras com upload de imagem via `multer`).
- **Vitrine, Carrinho e Pedidos:**
  - Vitrine dinâmica em `/home` com busca, filtro por categoria em português e paginação.
  - Página de detalhes (`/artwork?id=...`) com controle de quantidade disponível.
  - Carrinho (`/cart`) com checkout, baixa atômica de estoque e esgotamento automático ao atingir `0`.
  - Ciclo de vida de pedidos em `/profile` (**Minhas Compras** e **Minhas Vendas**): `paid` → `shipped` (*Entregue aos correios*) → `delivered` (*Pedido recebido*) ou `cancelled` (*Cancelar pedido*, devolvendo estoque).
- **Painel Administrativo (`/admin`):**
  - Dashboard com métricas gerais, gestão de usuários (com visualização das obras sob responsabilidade de cada usuário) e gestão de obras.
  - **Exclusão lógica (Desativar / Reativar)** no painel web, preservando histórico de pedidos e cancelando automaticamente pedidos em andamento de contas desativadas. Exclusões físicas ficam restritas a rotas de API (Postman).

---

## Tecnologias Utilizadas

- **Backend:** Node.js, Express 5, MongoDB, Mongoose
- **Autenticação e Segurança:** JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`, `helmet`, `express-rate-limit`
- **Upload de Imagens:** `multer`
- **Frontend:** HTML5, CSS3, JavaScript Vanilla, Swiper.js, Font Awesome
- **Infraestrutura Local:** Docker Compose (MongoDB)

---

## Estrutura do Projeto

```text
src/
├── config/
│   ├── db.js                  # Conexão com MongoDB
│   └── upload.js              # Configuração do Multer (obras e avatares)
├── controllers/
│   ├── artworkController.js   # CRUD de obras, estoque e status
│   ├── orderController.js     # Pedidos, compras, vendas e transições de status
│   └── userController.js      # Auth, perfil, virar artista e gestão admin
├── middlewares/
│   ├── authMiddleware.js      # Autenticação e autorização (API e páginas)
│   └── errorHandler.js        # Tratamento centralizado de erros e 404
├── models/
│   ├── Artwork.js
│   ├── Order.js
│   └── User.js
├── resources/
│   ├── assets/                # CSS, JS, imagens e avatar padrão
│   └── views/                 # Páginas HTML e componentes (header/footer)
├── routes/
│   ├── artworkRoutes.js
│   ├── orderRoutes.js
│   └── userRoutes.js
├── scripts/
│   └── seedAdmin.js           # Criação/atualização do usuário admin inicial
└── server.js                  # Entrada da aplicação Express
```
