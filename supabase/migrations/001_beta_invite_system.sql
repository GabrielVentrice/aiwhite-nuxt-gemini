-- Migration: Beta Invite System - Core Tables
-- Created: 2025-12-11
-- Description: Creates tables for invite system, user profiles, and gamification

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabela de convites
CREATE TABLE public.invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  invited_email TEXT,
  used_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'used', 'expired')),
  expires_at TIMESTAMP WITH TIME ZONE,
  used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabela de perfis de usuários (estendendo auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  crm TEXT NOT NULL,
  rqe TEXT,
  specialty TEXT NOT NULL,
  subscription_status TEXT DEFAULT 'beta' CHECK (subscription_status IN ('beta', 'trial', 'active', 'inactive')),
  invite_quota INTEGER DEFAULT 2, -- Quantos convites o usuário pode enviar (inicial: 2)
  invites_sent INTEGER DEFAULT 0,
  invites_accepted INTEGER DEFAULT 0,
  invites_used_platform INTEGER DEFAULT 0, -- Quantos convidados usaram a plataforma
  has_used_platform BOOLEAN DEFAULT FALSE, -- Se o usuário já usou a plataforma
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX idx_invites_code ON public.invites(code);
CREATE INDEX idx_invites_status ON public.invites(status);
CREATE INDEX idx_invites_invited_by ON public.invites(invited_by);
CREATE INDEX idx_invites_used_by ON public.invites(used_by);
CREATE INDEX idx_profiles_email ON public.profiles(email);

-- Função para gerar código de convite único
CREATE OR REPLACE FUNCTION generate_invite_code()
RETURNS TEXT AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result TEXT := '';
  i INTEGER;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Comentários nas tabelas
COMMENT ON TABLE public.invites IS 'Sistema de convites para beta fechado';
COMMENT ON TABLE public.profiles IS 'Perfis estendidos dos usuários médicos';
COMMENT ON COLUMN public.profiles.invite_quota IS 'Total de convites que o usuário pode enviar';
COMMENT ON COLUMN public.profiles.invites_used_platform IS 'Contador para gamificação - quantos convidados usaram a plataforma';
