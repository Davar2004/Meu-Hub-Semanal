# Meu Hub Semanal

Hub pessoal integrando **Google Agenda (bidirecional)**, **Treinos ABCD com evolução de cargas**, **Cardio & Hábitos**, **Tarefas com Modo Foco (Pomodoro)**, **Projetos**, **Revisão de Domingo**, **Widget Android** e banco **Supabase pronto para Claude (MCP)**.

## Rodar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:5173`.

## Publicar na Vercel (gratuito)

1. Crie um repositório privado no GitHub e envie os arquivos desta pasta.
2. Em [vercel.com](https://vercel.com), clique em **Add New Project** e importe o repositório.
3. Clique em **Deploy** (o projeto já vem pré-configurado com sua URL pública e Publishable Key do Supabase, e também aceita `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` via Environment Variables).
4. Após gerar o link da Vercel (ex.: `https://meu-hub-semanal.vercel.app`), adicione esse endereço em:
   - **Supabase** -> Authentication -> URL Configuration -> **Site URL** e **Redirect URLs**.
   - **Google Cloud** -> Google Auth Platform -> Clientes -> **Origens JavaScript autorizadas**.
