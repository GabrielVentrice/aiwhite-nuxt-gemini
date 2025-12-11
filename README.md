# WhiteMind.ai - Sistema de Análise Multimodal para Consultas Psiquiátricas

Plataforma de IA que analisa vídeos/áudios de consultas psiquiátricas e gera prontuários médicos estruturados automaticamente.

## 🚀 Características

- ✅ **Beta Fechado com Convites**: Sistema de convites para crescimento controlado
- ✅ **Autenticação Supabase**: Login/registro seguro com verificação de email
- ✅ **Gamificação**: Ganhe convites extras ao convidar médicos ativos
- ✅ **Análise Multimodal**: Processamento de vídeo/áudio com Google Gemini
- ✅ **Prontuários Automáticos**: Geração de documentação clínica estruturada
- ✅ **LGPD Compliant**: Row Level Security para proteção de dados

## 📋 Pré-requisitos

- Node.js 18+ 
- Conta no [Supabase](https://supabase.com)
- API Key do [Google Gemini](https://aistudio.google.com/app/apikey)

## 🔧 Setup

### 1. Instalar Dependências

```bash
npm install
```

### 2. Configurar Supabase

Siga o guia completo em [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)

**Resumo rápido:**
1. Crie um projeto no Supabase
2. Execute as migrations em `supabase/migrations/`
3. Configure as variáveis de ambiente

### 3. Configurar Variáveis de Ambiente

```bash
cp .env.example .env.local
```

Edite `.env.local`:

```env
# Gemini API
API_KEY=sua_gemini_api_key_aqui

# Supabase
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_KEY=sua-chave-publica-anon-aqui
```

### 4. Iniciar Servidor de Desenvolvimento

```bash
npm run dev
```

Acesse: `http://localhost:3000`

## 🎟️ Sistema de Convites Beta

- Cada usuário começa com **2 convites**
- Convites expiram em **30 dias**
- Ganhe **+2 convites** quando 2 convidados usarem a plataforma
- Primeiro usuário: use código `ADMIN001` (criar manualmente no banco)

## 📁 Estrutura do Projeto

```
├── components/
│   ├── dashboard/        # Componentes do dashboard
│   │   └── InviteManager.vue
│   ├── modals/          # Modais (Auth, etc)
│   └── medical/         # Componentes médicos
├── composables/         # Composables Vue
│   └── useInvites.ts   # Lógica de convites
├── pages/              # Páginas Nuxt
├── stores/             # Pinia stores
├── supabase/
│   └── migrations/     # Migrations do banco
└── types/              # TypeScript types
```

## 🏗️ Build para Produção

```bash
npm run build
npm run preview
```

## 📚 Documentação Adicional

- [Setup do Supabase](./SUPABASE_SETUP.md)
- [Plano de Implementação](/.gemini/antigravity/brain/.../implementation_plan.md)
- [Documentação do Nuxt](https://nuxt.com/docs)
- [Documentação do Supabase](https://supabase.com/docs)

## 🔒 Segurança

- Row Level Security (RLS) habilitado
- Autenticação via Supabase Auth
- Validação de convites server-side
- Proteção LGPD de dados médicos

## 🆘 Suporte

Problemas comuns e soluções em [SUPABASE_SETUP.md](./SUPABASE_SETUP.md#-troubleshooting)

## 📄 Licença

Proprietary - WhiteMind.ai © 2025

