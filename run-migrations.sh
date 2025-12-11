#!/bin/bash

# Script para executar migrations do Supabase via SQL Editor
# Execute este script para ver as migrations que precisam ser executadas

echo "======================================"
echo "MIGRATIONS DO SUPABASE"
echo "======================================"
echo ""
echo "Execute cada migration NA ORDEM no SQL Editor do Supabase:"
echo "https://supabase.com/dashboard → Seu Projeto → SQL Editor"
echo ""
echo "======================================"
echo "MIGRATION 1: Core Tables"
echo "======================================"
cat supabase/migrations/001_beta_invite_system.sql
echo ""
echo ""
echo "======================================"
echo "MIGRATION 2: RLS Policies"
echo "======================================"
cat supabase/migrations/002_rls_policies.sql
echo ""
echo ""
echo "======================================"
echo "MIGRATION 3: Functions"
echo "======================================"
cat supabase/migrations/003_invite_functions.sql
echo ""
echo ""
echo "======================================"
echo "APÓS EXECUTAR AS MIGRATIONS:"
echo "======================================"
echo "Execute este SQL para criar o primeiro convite admin:"
echo ""
echo "INSERT INTO public.invites (code, invited_by, status, expires_at)"
echo "VALUES ('ADMIN001', NULL, 'pending', NOW() + INTERVAL '365 days');"
echo ""
echo "Use o código ADMIN001 para criar sua primeira conta!"
echo "======================================"
