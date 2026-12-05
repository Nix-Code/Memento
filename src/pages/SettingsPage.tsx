import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import {
  Download,
  ImagePlus,
  KeyRound,
  Loader2,
  LogOut,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { SignedImage } from '@/components/SignedImage'
import { ContactFields, type ContactFieldValues } from '@/components/ContactFields'
import { useAuth } from '@/contexts/AuthContext'
import { deleteOwnAccount, signOut, updateMyProfile, updatePassword } from '@/services/auth'
import { exportUserMementoJson } from '@/services/export'
import { uploadPrivatePhoto } from '@/services/storage'
import { formatErrorMessage } from '@/lib/utils'

export function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [timezone, setTimezone] = useState('UTC')
  const [contact, setContact] = useState<ContactFieldValues>({
    phoneCountryCode: '+91',
    phoneCountryName: 'India',
    mobileNumber: '',
    homeAddress: '',
    country: '',
  })
  const [hideTraits, setHideTraits] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState<number | null>(null)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [exporting, setExporting] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
      setTimezone(profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
      setHideTraits(Boolean(profile.privacy_hide_sensitive_traits))
      setContact({
        phoneCountryCode: profile.phone_country_code ?? '+91',
        phoneCountryName: profile.phone_country_name ?? 'India',
        mobileNumber: profile.mobile_number ?? '',
        homeAddress: profile.home_address ?? '',
        country: profile.country ?? '',
      })
    } else if (user) {
      setFullName((user.user_metadata?.full_name as string | undefined) ?? '')
      setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC')
    }
  }, [profile, user])

  const saveProfileMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in.')
      return updateMyProfile(user.id, {
        full_name: fullName.trim() || null,
        phone_country_code: contact.mobileNumber.trim() ? contact.phoneCountryCode.trim() || null : null,
        phone_country_name: contact.mobileNumber.trim() ? contact.phoneCountryName.trim() || null : null,
        mobile_number: contact.mobileNumber.trim() || null,
        home_address: contact.homeAddress.trim() || null,
        country: contact.country.trim() || null,
        timezone: timezone.trim() || 'UTC',
        privacy_hide_sensitive_traits: hideTraits,
      })
    },
    onSuccess: async () => {
      await refreshProfile()
      toast.success('Profile and privacy settings saved.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  async function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !user) return
    try {
      setAvatarUploading(15)
      const path = await uploadPrivatePhoto({
        ownerId: user.id,
        folder: 'avatar',
        file,
        onProgress: setAvatarUploading,
      })
      await updateMyProfile(user.id, { avatar_path: path })
      await refreshProfile()
      toast.success('Avatar updated.')
    } catch (err) {
      toast.error(formatErrorMessage(err))
    } finally {
      setAvatarUploading(null)
    }
  }

  const passwordMutation = useMutation({
    mutationFn: async () => {
      if (newPassword.length < 8) {
        throw new Error('New password must be at least 8 characters.')
      }
      if (newPassword !== confirmPassword) {
        throw new Error('Passwords do not match.')
      }
      await updatePassword(newPassword)
    },
    onSuccess: () => {
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password updated.')
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  async function handleExportJson() {
    if (!user) return
    setExporting(true)
    try {
      const payload = await exportUserMementoJson(user.id)
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `memento-export-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Exported your personal Memento archive as JSON.')
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Unable to export data.'))
    } finally {
      setExporting(false)
    }
  }

  const deleteAccountMutation = useMutation({
    mutationFn: deleteOwnAccount,
    onSuccess: () => {
      toast.success('Your account and data have been permanently deleted.')
      navigate('/', { replace: true })
    },
    onError: (err) => toast.error(formatErrorMessage(err, 'Unable to delete account.')),
  })

  async function handleSignOut() {
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      toast.error(formatErrorMessage(err))
    }
  }

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in-up">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">Settings</h1>
        <p className="text-sm text-ink-500 mt-1">
          Manage your profile, security, privacy preferences, and personal data archive.
        </p>
      </div>

      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <User className="h-5 w-5 text-forest-800" />
            Profile settings
          </CardTitle>
          <CardDescription>
            Personalize your account name, avatar, and local timezone.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              saveProfileMutation.mutate()
            }}
            className="space-y-5"
          >
            <div className="flex items-center gap-4">
              <SignedImage
                path={profile?.avatar_path}
                alt={fullName || 'Avatar'}
                fallbackName={fullName || user?.email || 'M'}
                className="h-16 w-16 rounded-full border border-cream-300 shrink-0"
              />
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-cream-50 px-3.5 py-2 text-xs font-medium text-ink-900 hover:bg-cream-200/70 cursor-pointer">
                  <ImagePlus className="h-4 w-4 text-forest-800" />
                  {avatarUploading !== null ? `Uploading ${avatarUploading}%...` : 'Change avatar'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleAvatarUpload}
                  />
                </label>
                <p className="text-[11px] text-ink-400">Stored privately in your Supabase bucket.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="settings-name">Full name</Label>
                <Input
                  id="settings-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="settings-tz">Timezone</Label>
                <Input
                  id="settings-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Account email</Label>
              <Input value={user?.email ?? ''} disabled className="bg-cream-100 text-ink-500" />
            </div>

            <ContactFields
              values={contact}
              onChange={setContact}
              showEmailField={false}
              idPrefix="settings"
            />

            <Button type="submit" disabled={saveProfileMutation.isPending}>
              {saveProfileMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save profile
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Privacy Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <ShieldCheck className="h-5 w-5 text-forest-800" />
            Privacy settings
          </CardTitle>
          <CardDescription>
            All records are protected by PostgreSQL Row Level Security and private photo storage.
            Memento never publishes profiles or runs facial recognition.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-cream-200 bg-cream-50/70 p-4">
            <div>
              <p className="text-sm font-semibold text-ink-900">
                Hide recognition cues on directory cards
              </p>
              <p className="text-xs text-ink-500 mt-0.5">
                Keep optional physical traits hidden while browsing cards in public spaces.
              </p>
            </div>
            <Switch
              checked={hideTraits}
              onCheckedChange={(checked) => {
                setHideTraits(checked)
                if (user) {
                  updateMyProfile(user.id, { privacy_hide_sensitive_traits: checked })
                    .then(() => {
                      refreshProfile()
                      toast.success('Privacy preference updated.')
                    })
                    .catch((err) => toast.error(formatErrorMessage(err)))
                }
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Password Change */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <KeyRound className="h-5 w-5 text-forest-800" />
            Change password
          </CardTitle>
          <CardDescription>
            Update the password associated with your email login.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e: FormEvent) => {
              e.preventDefault()
              passwordMutation.mutate()
            }}
            className="space-y-4 max-w-md"
          >
            <div className="space-y-1.5">
              <Label htmlFor="settings-new-pass">New password</Label>
              <Input
                id="settings-new-pass"
                type="password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-confirm-pass">Confirm new password</Label>
              <Input
                id="settings-confirm-pass"
                type="password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            <Button type="submit" variant="secondary" disabled={passwordMutation.isPending}>
              {passwordMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Update password
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Data Export & Account Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Data export &amp; account</CardTitle>
          <CardDescription>
            Download a portable JSON copy of everything you&apos;ve saved or manage your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={handleExportJson} disabled={exporting}>
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Export all data (JSON)
            </Button>
            <Button variant="ghost" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>

          <Button
            variant="destructive"
            onClick={() => {
              setDeleteConfirmText('')
              setDeleteDialogOpen(true)
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete account
          </Button>
        </CardContent>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes your profile, all saved people, conversations, meetings, dates, and
              memories. Type <strong>DELETE</strong> below to confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteConfirmText !== 'DELETE' || deleteAccountMutation.isPending}
              onClick={() => deleteAccountMutation.mutate()}
            >
              {deleteAccountMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete account
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
