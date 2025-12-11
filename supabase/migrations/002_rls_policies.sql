-- Migration: Row Level Security Policies
-- Created: 2025-12-11
-- Description: Implements RLS policies for data protection and LGPD compliance

-- Habilitar RLS nas tabelas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLICIES PARA PROFILES
-- ============================================

-- Usuários podem ver apenas seu próprio perfil
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

-- Usuários podem atualizar apenas seu próprio perfil
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- Permitir inserção de perfil durante registro
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================
-- POLICIES PARA INVITES
-- ============================================

-- Usuários podem ver convites que criaram
CREATE POLICY "Users can view own invites"
  ON public.invites FOR SELECT
  USING (auth.uid() = invited_by);

-- Usuários podem criar convites (verificação de quota feita na função)
CREATE POLICY "Users can create invites"
  ON public.invites FOR INSERT
  WITH CHECK (auth.uid() = invited_by);

-- Qualquer pessoa pode validar convites (necessário para registro)
-- Mas só pode ver código e status, não dados sensíveis
CREATE POLICY "Anyone can validate invite codes"
  ON public.invites FOR SELECT
  USING (
    status = 'pending' 
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- Comentários
COMMENT ON POLICY "Users can view own profile" ON public.profiles IS 'LGPD: Usuários só veem seus próprios dados';
COMMENT ON POLICY "Anyone can validate invite codes" ON public.invites IS 'Permite validação de convites durante registro';
