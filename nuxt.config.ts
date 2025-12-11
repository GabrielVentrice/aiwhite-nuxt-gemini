// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({


  devtools: { enabled: true },

  modules: [
    '@nuxtjs/tailwindcss',
    '@pinia/nuxt',
    '@vueuse/nuxt',
    '@nuxtjs/supabase'
  ],




  supabase: {
    redirect: false,
    redirectOptions: {
      login: '/',
      callback: '/confirm',
      exclude: ['/']
    }
  },

  runtimeConfig: {
    public: {
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      betaMode: true,
      inviteQuota: 2,
      inviteExpireDays: 30,
      inviteRewardThreshold: 2,
      inviteRewardAmount: 2
    }
  },

  app: {
    head: {
      title: 'WhiteMind.ai',
      htmlAttrs: {
        lang: 'pt-BR'
      },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Sistema de análise multimodal para consultas psiquiátricas com IA' }
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap' }
      ]
    }
  },

  typescript: {
    strict: true,
    typeCheck: false
  }
})
