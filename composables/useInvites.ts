export const useInvites = () => {
  const supabase = useSupabaseClient()
  const user = useSupabaseUser()
  
  /**
   * Gera um novo convite
   * @param email Email opcional do convidado
   * @returns Código e ID do convite gerado
   */
  const generateInvite = async (email?: string) => {
    const { data, error } = await supabase.rpc('create_invite', {
      p_invited_email: email || null,
      p_expires_in_days: 30
    })
    
    if (error) throw error
    return data
  }
  
  /**
   * Valida se um código de convite é válido
   * @param code Código do convite
   * @returns Dados do convite ou null se inválido
   */
  const validateInvite = async (code: string) => {
    const { data, error } = await supabase
      .from('invites')
      .select('*')
      .eq('code', code.toUpperCase())
      .eq('status', 'pending')
      .single()
    
    if (error) return null
    
    // Verificar expiração
    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return null
    }
    
    return data
  }
  
  /**
   * Marca um convite como usado
   * @param code Código do convite
   * @param userId ID do usuário que está usando
   */
  const useInviteCode = async (code: string, userId: string) => {
    const { data, error } = await supabase.rpc('use_invite', {
      p_code: code.toUpperCase(),
      p_user_id: userId
    })
    
    if (error) throw error
    return data
  }
  
  /**
   * Busca todos os convites criados pelo usuário atual
   */
  const getMyInvites = async () => {
    if (!user.value) return []
    
    const { data, error } = await supabase
      .from('invites')
      .select(`
        *,
        used_by_profile:profiles!invites_used_by_fkey(email, display_name)
      `)
      .eq('invited_by', user.value.id)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data || []
  }
  
  /**
   * Busca estatísticas de convites do usuário
   */
  const getInviteStats = async () => {
    if (!user.value) return null
    
    const { data, error } = await supabase
      .from('profiles')
      .select('invite_quota, invites_sent, invites_accepted, invites_used_platform')
      .eq('id', user.value.id)
      .single()
    
    if (error) throw error
    return data
  }
  
  /**
   * Marca que o usuário usou a plataforma (para gamificação)
   */
  const markPlatformUsage = async (userId?: string) => {
    const targetUserId = userId || user.value?.id
    if (!targetUserId) return false
    
    const { data, error } = await supabase.rpc('mark_platform_usage', {
      p_user_id: targetUserId
    })
    
    if (error) {
      console.error('Erro ao marcar uso da plataforma:', error)
      return false
    }
    
    return data
  }
  
  /**
   * Copia link de convite para clipboard
   */
  const copyInviteLink = (code: string) => {
    const baseUrl = window.location.origin
    const inviteUrl = `${baseUrl}/invite/${code}`
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteUrl)
      return true
    }
    
    return false
  }
  
  return {
    generateInvite,
    validateInvite,
    useInviteCode,
    getMyInvites,
    getInviteStats,
    markPlatformUsage,
    copyInviteLink
  }
}
