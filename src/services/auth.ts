import { requireSupabase, supabase } from '@/lib/supabase'
import type { Profile } from '@/types/database'

export async function signUpWithEmail(params: {
  email: string
  password: string
  fullName: string
}) {
  const client = requireSupabase()
  const { data, error } = await client.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
      },
      emailRedirectTo: `${window.location.origin}/dashboard`,
    },
  })
  if (error) throw error
  return data
}

export async function signInWithEmail(params: { email: string; password: string }) {
  const client = requireSupabase()
  const { data, error } = await client.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  })
  if (error) throw error
  return data
}

export async function signInWithGoogle() {
  const client = requireSupabase()
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/dashboard`,
      skipBrowserRedirect: true,
    },
  })
  if (error) throw error
  if (!data?.url) {
    throw new Error('Could not initialize Google sign-in.')
  }

  // Probe authorize endpoint first so unconfigured provider errors stay in-app
  // instead of navigating the user to a raw JSON 400 page.
  const probe = await fetch(data.url, { method: 'GET', redirect: 'manual' })
  if (probe.status >= 400) {
    let msg = 'Google login is not configured in Supabase yet.'
    try {
      const body = (await probe.json()) as { msg?: string; message?: string }
      if (body.msg?.includes('missing OAuth secret')) {
        msg =
          'Google login is missing its OAuth Client ID & Secret in Supabase Dashboard (Authentication → Providers → Google). You can sign in with Email & Password right now.'
      } else if (body.msg || body.message) {
        msg = body.msg || body.message || msg
      }
    } catch {
      // Ignore JSON parse error
    }
    throw new Error(msg)
  }

  window.location.assign(data.url)
  return data
}

export async function sendPasswordResetEmail(email: string) {
  const client = requireSupabase()
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}/reset-password`,
  })
  if (error) throw error
}

export async function updatePassword(newPassword: string) {
  const client = requireSupabase()
  const { error } = await client.auth.updateUser({
    password: newPassword,
  })
  if (error) throw error
}

export async function signOut() {
  if (!supabase) return
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function fetchMyProfile(userId: string): Promise<Profile | null> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  return data as Profile | null
}

export async function updateMyProfile(
  userId: string,
  updates: Partial<
    Pick<
      Profile,
      | 'full_name'
      | 'avatar_path'
      | 'phone_country_code'
      | 'phone_country_name'
      | 'mobile_number'
      | 'home_address'
      | 'country'
      | 'timezone'
      | 'privacy_hide_sensitive_traits'
      | 'google_calendar_connected'
    >
  >,
): Promise<Profile> {
  const client = requireSupabase()
  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data as Profile
}

export async function deleteOwnAccount() {
  const client = requireSupabase()
  const { error } = await client.rpc('delete_my_account')
  if (error) throw error
  await client.auth.signOut()
}
