# 🚀 Setup do Sistema de Beta com Convites

Este guia explica como configurar o Supabase para o sistema de convites beta.

## 📋 Pré-requisitos

1. Conta no [Supabase](https://supabase.com)
2. Node.js instalado

## 🔧 Passo a Passo

### 1. Criar Projeto no Supabase

1. Acesse [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Clique em "New Project"
3. Preencha:
   - **Name**: WhiteMind Beta
   - **Database Password**: (escolha uma senha forte)
   - **Region**: South America (São Paulo)
4. Aguarde a criação do projeto (~2 minutos)

### 2. Configurar Variáveis de Ambiente

1. No dashboard do Supabase, vá em **Settings** → **API**
2. Copie:
   - **Project URL** (ex: `https://xxxxx.supabase.co`)
   - **anon public** key
3. Crie o arquivo `.env.local` na raiz do projeto:

```bash
cp .env.example .env.local
```

4. Edite `.env.local` e adicione suas credenciais:

```env
API_KEY=sua_gemini_api_key_aqui
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_KEY=sua-chave-publica-anon-aqui
```

### 3. Executar Migrations do Banco

1. No dashboard do Supabase, vá em **SQL Editor**
2. Execute as migrations na ordem:

#### Migration 1: Core Tables
```sql
-- Cole o conteúdo de: supabase/migrations/001_beta_invite_system.sql
```

#### Migration 2: RLS Policies
```sql
-- Cole o conteúdo de: supabase/migrations/002_rls_policies.sql
```

#### Migration 3: Functions
```sql
-- Cole o conteúdo de: supabase/migrations/003_invite_functions.sql
```

### 4. Criar Primeiro Usuário Admin (Manual)

Como o sistema está em beta fechado, você precisa criar o primeiro usuário manualmente:

1. No SQL Editor do Supabase, execute:

```sql
-- Primeiro, crie um convite válido
INSERT INTO public.invites (code, invited_by, status, expires_at)
VALUES ('ADMIN001', NULL, 'pending', NOW() + INTERVAL '365 days');
```

2. Use o código `ADMIN001` para criar sua conta no app
3. Após criar sua conta, você terá 2 convites para distribuir

### 5. Configurar Email (Opcional mas Recomendado)

1. No dashboard, vá em **Authentication** → **Email Templates**
2. Customize os templates de:
   - Confirmação de email
   - Recuperação de senha
3. Configure SMTP customizado em **Settings** → **Auth** → **SMTP Settings**

### 6. Testar o Sistema

1. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

2. Acesse `http://localhost:3000`
3. Clique em "Cadastre-se"
4. Use o código `ADMIN001` para criar sua conta
5. Após login, acesse o dashboard e teste gerar convites

## 🎮 Como Funciona a Gamificação

- Cada usuário começa com **2 convites**
- Convites expiram em **30 dias**
- Quando **2 convidados usarem a plataforma**, você ganha **+2 convites extras**
- "Usar a plataforma" = gerar o primeiro prontuário

## 🔒 Segurança (RLS)

O sistema usa Row Level Security (RLS) do Supabase:
- Usuários só veem seus próprios dados
- Convites só podem ser criados se houver quota
- Validação de convites é pública (necessário para registro)

## 📊 Monitoramento

Para ver estatísticas de convites:

```sql
-- Ver todos os convites
SELECT * FROM public.invites ORDER BY created_at DESC;

-- Ver estatísticas por usuário
SELECT 
  p.display_name,
  p.email,
  p.invite_quota,
  p.invites_sent,
  p.invites_accepted,
  p.invites_used_platform
FROM public.profiles p
ORDER BY p.invites_accepted DESC;

-- Taxa de conversão
SELECT 
  COUNT(*) FILTER (WHERE status = 'used') * 100.0 / COUNT(*) as conversion_rate
FROM public.invites;
```

## 🐛 Troubleshooting

### Erro: "Cannot find name 'useSupabaseClient'"
- **Solução**: Reinicie o servidor dev (`npm run dev`)
- O módulo `@nuxtjs/supabase` injeta os composables automaticamente

### Erro: "Convite inválido"
- Verifique se o convite existe no banco
- Verifique se não expirou
- Verifique se já foi usado

### Erro ao criar perfil
- Verifique se as migrations foram executadas corretamente
- Verifique se o RLS está habilitado

## 📝 Próximos Passos

1. ✅ Configure o Supabase
2. ✅ Execute as migrations
3. ✅ Crie seu primeiro usuário
4. 🔄 Convide outros médicos para testar
5. 🔄 Monitore o uso e ajuste quotas se necessário
6. 🔄 Configure emails customizados
7. 🔄 Adicione analytics (opcional)

## 🆘 Suporte

Se tiver problemas, verifique:
1. Logs do Supabase: **Logs** → **Postgres Logs**
2. Console do navegador (F12)
3. Documentação: [https://supabase.com/docs](https://supabase.com/docs)
