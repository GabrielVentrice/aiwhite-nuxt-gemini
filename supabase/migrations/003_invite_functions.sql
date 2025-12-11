-- Migration: Database Functions for Invite System
-- Created: 2025-12-11
-- Description: Functions for invite management and gamification

-- ============================================
-- FUNÇÃO: Criar Convite
-- ============================================
CREATE OR REPLACE FUNCTION create_invite(
  p_invited_email TEXT DEFAULT NULL,
  p_expires_in_days INTEGER DEFAULT 30
)
RETURNS TABLE(invite_code TEXT, invite_id UUID) AS $$
DECLARE
  v_user_id UUID;
  v_quota INTEGER;
  v_sent INTEGER;
  v_code TEXT;
  v_invite_id UUID;
BEGIN
  -- Pegar ID do usuário autenticado
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;
  
  -- Verificar quota
  SELECT invite_quota, invites_sent INTO v_quota, v_sent
  FROM public.profiles
  WHERE id = v_user_id;
  
  IF v_sent >= v_quota THEN
    RAISE EXCEPTION 'Você atingiu o limite de convites disponíveis';
  END IF;
  
  -- Gerar código único
  LOOP
    v_code := generate_invite_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.invites WHERE code = v_code);
  END LOOP;
  
  -- Criar convite
  INSERT INTO public.invites (code, invited_by, invited_email, expires_at)
  VALUES (
    v_code,
    v_user_id,
    p_invited_email,
    CASE WHEN p_expires_in_days > 0 THEN NOW() + (p_expires_in_days || ' days')::INTERVAL ELSE NULL END
  )
  RETURNING id INTO v_invite_id;
  
  -- Atualizar contador
  UPDATE public.profiles
  SET invites_sent = invites_sent + 1
  WHERE id = v_user_id;
  
  RETURN QUERY SELECT v_code, v_invite_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- FUNÇÃO: Validar e Usar Convite
-- ============================================
CREATE OR REPLACE FUNCTION use_invite(p_code TEXT, p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_invite_id UUID;
  v_invited_by UUID;
BEGIN
  -- Buscar convite válido
  SELECT id, invited_by INTO v_invite_id, v_invited_by
  FROM public.invites
  WHERE code = UPPER(p_code)
    AND status = 'pending'
    AND (expires_at IS NULL OR expires_at > NOW())
    AND used_by IS NULL;
  
  IF v_invite_id IS NULL THEN
    RAISE EXCEPTION 'Convite inválido ou expirado';
  END IF;
  
  -- Marcar convite como usado
  UPDATE public.invites
  SET status = 'used',
      used_by = p_user_id,
      used_at = NOW()
  WHERE id = v_invite_id;
  
  -- Incrementar contador de convites aceitos
  UPDATE public.profiles
  SET invites_accepted = invites_accepted + 1
  WHERE id = v_invited_by;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- FUNÇÃO: Marcar Uso da Plataforma (Gamificação)
-- ============================================
CREATE OR REPLACE FUNCTION mark_platform_usage(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_inviter_id UUID;
  v_current_usage_count INTEGER;
  v_already_used BOOLEAN;
BEGIN
  -- Verificar se usuário já foi marcado como tendo usado
  SELECT has_used_platform INTO v_already_used
  FROM public.profiles
  WHERE id = p_user_id;
  
  -- Se já usou antes, não contar novamente
  IF v_already_used THEN
    RETURN FALSE;
  END IF;
  
  -- Marcar que usuário usou a plataforma
  UPDATE public.profiles
  SET has_used_platform = TRUE
  WHERE id = p_user_id;
  
  -- Buscar quem convidou este usuário
  SELECT invited_by INTO v_inviter_id
  FROM public.invites
  WHERE used_by = p_user_id
    AND status = 'used';
  
  -- Se não foi convidado por ninguém, retornar
  IF v_inviter_id IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- Incrementar contador de uso da plataforma do inviter
  UPDATE public.profiles
  SET invites_used_platform = invites_used_platform + 1
  WHERE id = v_inviter_id
  RETURNING invites_used_platform INTO v_current_usage_count;
  
  -- Verificar se atingiu o threshold para ganhar convites extras
  -- A cada 2 usos, ganha +2 convites
  IF v_current_usage_count % 2 = 0 THEN
    UPDATE public.profiles
    SET invite_quota = invite_quota + 2
    WHERE id = v_inviter_id;
  END IF;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comentários
COMMENT ON FUNCTION create_invite IS 'Cria novo convite respeitando quota do usuário';
COMMENT ON FUNCTION use_invite IS 'Valida e marca convite como usado durante registro';
COMMENT ON FUNCTION mark_platform_usage IS 'Gamificação: marca primeiro uso e recompensa inviter';
