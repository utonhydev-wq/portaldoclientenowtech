# NowTech Solar — Portal do Cliente & Central de Acompanhamento (PWA)

Aplicação web progressiva (PWA) da **NowTech Energia Solar** com autenticação persistente (`browserLocalPersistence`), sincronização em tempo real (`onSnapshot`), cadastro isolado de clientes (`AdminClientCreator`) e configuração pronta para deploy na Vercel.

---

## 1. Configurar o Firebase

1. Acesse o [Firebase Console](https://console.firebase.google.com/) e abra seu projeto.
2. Em **Authentication → Sign-in method**, ative **E-mail/senha**.
3. Em **Firestore Database**, crie o banco de dados em modo de produção.
4. Na aba **Regras (Rules)** do Firestore, cole integralmente o conteúdo de `firestore.rules` e clique em **Publicar**.
5. Em **Configurações do projeto → Seus aplicativos → Web (`</>`)**, copie as credenciais do app.

---

## 2. Variáveis de Ambiente na Vercel

Em **Settings → Environment Variables** no projeto da Vercel, configure as 6 variáveis (para *Production*, *Preview* e *Development*):

```env
VITE_FIREBASE_API_KEY=sua_api_key
VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu-project-id
VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=seu_sender_id
VITE_FIREBASE_APP_ID=seu_app_id
```

> Para desenvolvimento local, copie `.env.example` para `.env`, preencha os valores e execute `npm install && npm run dev`.

---

## 3. Criar o Primeiro Usuário `admin` (Central de Atendimento)

1. Em **Firebase Console → Authentication → Users**, clique em **Adicionar usuário**, informe e-mail e senha da Central e copie o **UID** gerado.
2. Em **Firestore Database → Dados → Iniciar coleção**:
   - **ID da coleção:** `users`
   - **ID do documento:** cole o **UID** do administrador
   - **Campos:**
     - `uid` *(string)*: mesmo UID do usuário
     - `role` *(string)*: `admin`
     - `nome` *(string)*: ex. `Central NowTech Solar`
     - `email` *(string)*: e-mail do administrador
3. Faça login no portal com esse e-mail e senha para abrir automaticamente o **Painel Administrativo**.

Ao cadastrar clientes pelo botão **Novo Cliente**, o sistema cria o login na instância secundária isolada (`AdminClientCreator`), grava o documento completo em `users/{uid}` com `role: "client"` e encerra apenas a sessão secundária — mantendo o administrador sempre logado.

---

## 4. Deploy na Vercel

- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- `vercel.json` já contém o rewrite SPA (`/(.*) -> /index.html`) e cabeçalhos adequados para o PWA.

> Recomenda-se revisar periodicamente as regras em `firestore.rules` antes de ampliar o acesso da equipe.
