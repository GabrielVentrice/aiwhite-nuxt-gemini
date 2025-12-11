import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {
    // State
    const user = ref<UserProfile | null>(null)
    const isAuthenticated = computed(() => user.value !== null)

    // Actions
    const login = (email: string, password: string) => {
        // Hardcoded test credentials
        const TEST_EMAIL = 'admin@test.com'
        const TEST_PASSWORD = 'admin123'

        if (email === TEST_EMAIL && password === TEST_PASSWORD) {
            user.value = {
                uid: 'user-123',
                displayName: 'Dr. Usuário Demo',
                email: 'admin@test.com',
                crm: '123456/SP',
                rqe: '54321',
                specialty: 'Psiquiatria',
                subscriptionStatus: 'trial',
                createdAt: new Date()
            }

            // Persist to localStorage
            if (process.client) {
                localStorage.setItem('user', JSON.stringify(user.value))
            }

            return true
        }

        return false
    }

    const logout = () => {
        user.value = null
        if (process.client) {
            localStorage.removeItem('user')
        }
    }

    const initAuth = () => {
        // Restore user from localStorage on app init
        if (process.client) {
            const storedUser = localStorage.getItem('user')
            if (storedUser) {
                try {
                    user.value = JSON.parse(storedUser)
                } catch (e) {
                    console.error('Failed to parse stored user', e)
                    localStorage.removeItem('user')
                }
            }
        }
    }

    return {
        user,
        isAuthenticated,
        login,
        logout,
        initAuth
    }
})
