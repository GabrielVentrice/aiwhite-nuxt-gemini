export default defineNuxtPlugin(() => {
    const supabase = useSupabaseClient()
    const user = useSupabaseUser()

    // Listener para mudanças de autenticação
    supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
            console.log('Usuário autenticado:', session.user.email)
        } else if (event === 'SIGNED_OUT') {
            console.log('Usuário deslogado')
        }
    })

    // return {
    //     provide: {
    //         supabase,
    //         user
    //     }
    // }
})
