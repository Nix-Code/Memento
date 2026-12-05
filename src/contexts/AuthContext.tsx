import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { fetchMyProfile } from '@/services/auth'
import type { Profile } from '@/types/database'

interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: Profile | null
  isLoading: boolean
  isConfigured: boolean
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [isInitializing, setIsInitializing] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      setIsInitializing(false)
      return
    }

    let mounted = true
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return
        setSession(data.session ?? null)
        setIsInitializing(false)
      })
      .catch(() => {
        if (!mounted) return
        setIsInitializing(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        queryClient.clear()
      } else {
        queryClient.invalidateQueries({ queryKey: ['profile', nextSession.user.id] })
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [queryClient])

  const user = session?.user ?? null

  const profileQuery = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: () => fetchMyProfile(user!.id),
    enabled: Boolean(user?.id && isSupabaseConfigured),
    staleTime: 1000 * 60 * 5,
  })

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      session,
      profile: profileQuery.data ?? null,
      isLoading: isInitializing || (Boolean(user) && profileQuery.isLoading),
      isConfigured: isSupabaseConfigured,
      refreshProfile: async () => {
        if (user?.id) {
          await queryClient.invalidateQueries({ queryKey: ['profile', user.id] })
        }
      },
    }),
    [user, session, profileQuery.data, profileQuery.isLoading, isInitializing, queryClient],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
