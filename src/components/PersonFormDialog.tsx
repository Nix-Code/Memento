import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Cake, ImagePlus, Loader2, Sparkles, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { SignedImage } from '@/components/SignedImage'
import { ContactFields, type ContactFieldValues } from '@/components/ContactFields'
import { useAuth } from '@/contexts/AuthContext'
import {
  addPersonPhoto,
  createPerson,
  getPersonBirthdayDate,
  updatePerson,
  upsertPersonBirthday,
} from '@/services/people'
import { uploadPrivatePhoto } from '@/services/storage'
import { formatErrorMessage } from '@/lib/utils'
import type { Person } from '@/types/database'

interface PersonFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  person?: Person | null
  onSaved?: (saved: Person) => void
}

export function PersonFormDialog({
  open,
  onOpenChange,
  person,
  onSaved,
}: PersonFormDialogProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isEdit = Boolean(person)

  const [fullName, setFullName] = useState('')
  const [nickname, setNickname] = useState('')
  const [birthday, setBirthday] = useState('')
  const [shortDescription, setShortDescription] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [traitsInput, setTraitsInput] = useState('')
  const [contact, setContact] = useState<ContactFieldValues>({
    email: '',
    phoneCountryCode: '+91',
    phoneCountryName: 'India',
    mobileNumber: '',
    homeAddress: '',
    country: '',
  })
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  const birthdayQuery = useQuery({
    queryKey: ['person-birthday', person?.id],
    queryFn: () => getPersonBirthdayDate(person!.id),
    enabled: open && Boolean(person?.id),
  })

  useEffect(() => {
    if (!open) return
    if (person) {
      setFullName(person.full_name)
      setNickname(person.nickname ?? '')
      setBirthday(birthdayQuery.data?.date_value ?? '')
      setShortDescription(person.short_description ?? '')
      setTagsInput(person.tags.join(', '))
      setTraitsInput(person.physical_traits.join(', '))
      setContact({
        email: person.email ?? '',
        phoneCountryCode: person.phone_country_code ?? '+91',
        phoneCountryName: person.phone_country_name ?? 'India',
        mobileNumber: person.mobile_number ?? '',
        homeAddress: person.home_address ?? '',
        country: person.country ?? '',
      })
    } else {
      setFullName('')
      setNickname('')
      setBirthday('')
      setShortDescription('')
      setTagsInput('')
      setTraitsInput('')
      setContact({
        email: '',
        phoneCountryCode: '+91',
        phoneCountryName: 'India',
        mobileNumber: '',
        homeAddress: '',
        country: '',
      })
    }
    setPhotoFile(null)
    setPhotoPreviewUrl(null)
    setUploadProgress(null)
  }, [open, person, birthdayQuery.data])

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    }
  }, [photoPreviewUrl])

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Please pick an image under 5 MB.')
      return
    }
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    setPhotoFile(file)
    setPhotoPreviewUrl(URL.createObjectURL(file))
  }

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('You must be signed in.')
      if (!fullName.trim()) throw new Error('Full name is required.')

      const parsedTags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      const parsedTraits = traitsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      let uploadedPath: string | null | undefined = person?.main_photo_path

      if (photoFile) {
        setUploadProgress(10)
        uploadedPath = await uploadPrivatePhoto({
          ownerId: user.id,
          folder: 'people',
          file: photoFile,
          onProgress: (pct) => setUploadProgress(pct),
        })
      }

      if (isEdit && person) {
        const updated = await updatePerson(person.id, {
          full_name: fullName,
          nickname,
          email: contact.email,
          phone_country_code: contact.mobileNumber.trim() ? contact.phoneCountryCode : null,
          phone_country_name: contact.mobileNumber.trim() ? contact.phoneCountryName : null,
          mobile_number: contact.mobileNumber,
          home_address: contact.homeAddress,
          country: contact.country,
          short_description: shortDescription,
          tags: parsedTags,
          physical_traits: parsedTraits,
          main_photo_path: uploadedPath,
        })
        if (photoFile && uploadedPath) {
          await addPersonPhoto({
            owner_id: user.id,
            person_id: updated.id,
            storage_path: uploadedPath,
            caption: 'Profile photo',
            is_primary: true,
          })
        }
        if (birthday.trim() || birthdayQuery.data) {
          await upsertPersonBirthday({
            owner_id: user.id,
            person_id: updated.id,
            birthday: birthday.trim() || null,
          })
        }
        return updated
      }

      const created = await createPerson({
        owner_id: user.id,
        full_name: fullName,
        nickname,
        email: contact.email,
        phone_country_code: contact.mobileNumber.trim() ? contact.phoneCountryCode : null,
        phone_country_name: contact.mobileNumber.trim() ? contact.phoneCountryName : null,
        mobile_number: contact.mobileNumber,
        home_address: contact.homeAddress,
        country: contact.country,
        short_description: shortDescription,
        tags: parsedTags,
        physical_traits: parsedTraits,
        main_photo_path: uploadedPath ?? null,
      })

      if (photoFile && uploadedPath) {
        await addPersonPhoto({
          owner_id: user.id,
          person_id: created.id,
          storage_path: uploadedPath,
          caption: 'Profile photo',
          is_primary: true,
        })
      }

      if (birthday.trim()) {
        await upsertPersonBirthday({
          owner_id: user.id,
          person_id: created.id,
          birthday: birthday.trim(),
        })
      }

      return created
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['people'] })
      queryClient.invalidateQueries({ queryKey: ['people-light'] })
      queryClient.invalidateQueries({ queryKey: ['people-tags'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      queryClient.invalidateQueries({ queryKey: ['important-dates'] })
      queryClient.invalidateQueries({ queryKey: ['person-birthday', saved.id] })
      queryClient.invalidateQueries({ queryKey: ['person', saved.id] })
      toast.success(isEdit ? 'Profile updated.' : `${saved.full_name} added to Memento.`)
      onSaved?.(saved)
      onOpenChange(false)
    },
    onError: (err) => {
      setUploadProgress(null)
      toast.error(formatErrorMessage(err, 'Could not save person.'))
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    mutation.mutate()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Edit ${person?.full_name}` : 'Add someone new'}</DialogTitle>
          <DialogDescription>
            Save their photo, helpful recognition cues, and context. Everything stays private to you.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-1">
          {/* Photo Picker */}
          <div className="flex items-center gap-4 rounded-2xl border border-cream-300/80 bg-white p-3.5">
            <div className="h-18 w-18 rounded-2xl overflow-hidden shrink-0 border border-cream-200 bg-forest-50">
              {photoPreviewUrl ? (
                <img
                  src={photoPreviewUrl}
                  alt="Preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <SignedImage
                  path={person?.main_photo_path}
                  alt={fullName || 'Person'}
                  fallbackName={fullName || 'M'}
                  className="h-full w-full"
                />
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-cream-50 px-3 py-1.5 text-xs font-medium text-ink-900 hover:bg-cream-200/70 cursor-pointer transition-colors">
                  <ImagePlus className="h-3.5 w-3.5 text-forest-800" />
                  {photoFile ? 'Change photo' : 'Upload photo'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </label>
                {photoFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null)
                      setPhotoPreviewUrl(null)
                    }}
                    className="text-xs text-ink-500 hover:text-ink-900 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-ink-400">
                Stored in your private Supabase bucket. JPG, PNG, WebP or GIF up to 5 MB.
              </p>
              {uploadProgress !== null && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-forest-900 font-medium">
                    <span className="inline-flex items-center gap-1">
                      <Upload className="h-3 w-3" />
                      Uploading photo...
                    </span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-cream-200 overflow-hidden">
                    <div
                      className="h-full bg-forest-800 transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="person-full-name">Full name *</Label>
              <Input
                id="person-full-name"
                placeholder="Aarav Menon"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="person-nickname">Nickname (optional)</Label>
              <Input
                id="person-nickname"
                placeholder="Avi"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="person-birthday" className="inline-flex items-center gap-1.5">
              <Cake className="h-3.5 w-3.5 text-[#9A6316]" />
              Birthday (optional — syncs to Calendar)
            </Label>
            <Input
              id="person-birthday"
              type="date"
              value={birthday}
              onChange={(e) => setBirthday(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="person-description">Short description</Label>
            <Textarea
              id="person-description"
              placeholder="Product designer I met at the design meetup. Loves film photography and espresso."
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="rounded-2xl border border-cream-200 bg-white p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-800">
              Contact details (optional)
            </p>
            <ContactFields
              values={contact}
              onChange={setContact}
              showEmailField={true}
              idPrefix="person"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="person-tags">Tags (comma separated)</Label>
            <Input
              id="person-tags"
              placeholder="Tech, Photography, College"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
            {tagsInput.trim() && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tagsInput
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((t) => (
                    <Badge key={t} variant="default">
                      {t}
                    </Badge>
                  ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="person-traits" className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-forest-700" />
              Helpful recognition cues (optional, comma separated)
            </Label>
            <Input
              id="person-traits"
              placeholder="Glasses, Curly hair, Red backpack"
              value={traitsInput}
              onChange={(e) => setTraitsInput(e.target.value)}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save changes' : 'Add person'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
