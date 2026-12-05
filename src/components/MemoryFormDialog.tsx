import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Loader2, Upload, X } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PlaceAutocompleteInput } from '@/components/PlaceAutocompleteInput'
import { useAuth } from '@/contexts/AuthContext'
import { listPeopleLight } from '@/services/people'
import { createMemory, updateMemory } from '@/services/memories'
import { uploadPrivatePhoto } from '@/services/storage'
import { formatErrorMessage } from '@/lib/utils'
import type { Memory, PlaceSelection } from '@/types/database'

interface MemoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultPersonId?: string
  memory?: Memory | null
}

export function MemoryFormDialog({
  open,
  onOpenChange,
  defaultPersonId,
  memory,
}: MemoryFormDialogProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isEdit = Boolean(memory)
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10))

  const [personId, setPersonId] = useState(defaultPersonId ?? '')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [memoryDate, setMemoryDate] = useState(todayStr)
  const [locationName, setLocationName] = useState('')
  const [placeSelection, setPlaceSelection] = useState<PlaceSelection | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  const peopleQuery = useQuery({
    queryKey: ['people-light', user?.id],
    queryFn: listPeopleLight,
    enabled: open && Boolean(user),
    staleTime: 1000 * 60 * 3,
  })

  useEffect(() => {
    if (!open) return
    if (memory) {
      setPersonId(memory.person_id)
      setTitle(memory.title)
      setDescription(memory.description ?? '')
      setMemoryDate(memory.memory_date)
      setLocationName(memory.location_name ?? '')
      setPlaceSelection(
        memory.location_name
          ? {
              location_name: memory.location_name,
              location_address: memory.location_address,
              google_place_id: null,
              latitude: memory.latitude,
              longitude: memory.longitude,
            }
          : null,
      )
    } else {
      setPersonId(defaultPersonId ?? '')
      setTitle('')
      setDescription('')
      setMemoryDate(todayStr)
      setLocationName('')
      setPlaceSelection(null)
    }
    setPhotoFile(null)
    setUploadProgress(null)
  }, [open, memory, defaultPersonId, todayStr])

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error('You must be signed in.')
      if (!personId) throw new Error('Please choose a person.')
      if (!title.trim()) throw new Error('Memory title is required.')

      let photoPath: string | null | undefined = memory?.photo_path
      if (photoFile) {
        setUploadProgress(15)
        photoPath = await uploadPrivatePhoto({
          ownerId: user.id,
          folder: 'memories',
          file: photoFile,
          onProgress: setUploadProgress,
        })
      }

      if (isEdit && memory) {
        return updateMemory(memory.id, {
          person_id: personId,
          title,
          description,
          memory_date: memoryDate,
          location_name: locationName || null,
          location_address: placeSelection?.location_address ?? null,
          latitude: placeSelection?.latitude ?? null,
          longitude: placeSelection?.longitude ?? null,
          photo_path: photoPath,
        })
      }

      return createMemory({
        owner_id: user.id,
        person_id: personId,
        title,
        description,
        memory_date: memoryDate,
        location_name: locationName || null,
        location_address: placeSelection?.location_address ?? null,
        latitude: placeSelection?.latitude ?? null,
        longitude: placeSelection?.longitude ?? null,
        photo_path: photoPath ?? null,
      })
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['memories'] })
      queryClient.invalidateQueries({ queryKey: ['person', saved.person_id] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success(isEdit ? 'Memory updated.' : 'Memory saved.')
      onOpenChange(false)
    },
    onError: (err) => {
      setUploadProgress(null)
      toast.error(formatErrorMessage(err))
    },
  })

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setPhotoFile(file)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit memory' : 'Save a memory'}</DialogTitle>
          <DialogDescription>
            Record a story, shared outing, or moment worth revisiting.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            mutation.mutate()
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Person *</Label>
              <Select value={personId} onValueChange={setPersonId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose person" />
                </SelectTrigger>
                <SelectContent>
                  {(peopleQuery.data ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="memory-date">Date *</Label>
              <Input
                id="memory-date"
                type="date"
                value={memoryDate}
                onChange={(e) => setMemoryDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="memory-title">Memory title *</Label>
            <Input
              id="memory-title"
              placeholder="Sunday afternoon sketch walk at Cubbon Park"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="memory-description">Description</Label>
            <Textarea
              id="memory-description"
              placeholder="What happened, what stood out, or what you laughed about..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="memory-location">Location (optional)</Label>
            <PlaceAutocompleteInput
              id="memory-location"
              value={locationName}
              onTextChange={(val) => {
                setLocationName(val)
                if (placeSelection && val !== placeSelection.location_name) {
                  setPlaceSelection(null)
                }
              }}
              onPlaceSelected={(place) => {
                setPlaceSelection(place)
                setLocationName(place.location_name)
              }}
            />
          </div>

          <div className="space-y-2">
            <Label>Optional photo</Label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs font-medium text-ink-900 hover:bg-cream-50 cursor-pointer">
                <ImagePlus className="h-4 w-4 text-forest-800" />
                {photoFile ? photoFile.name : memory?.photo_path ? 'Replace photo' : 'Attach photo'}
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
                  onClick={() => setPhotoFile(null)}
                  className="text-xs text-ink-500 hover:text-ink-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
            {uploadProgress !== null && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-forest-900">
                  <span className="inline-flex items-center gap-1">
                    <Upload className="h-3 w-3" />
                    Uploading...
                  </span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-cream-200 overflow-hidden">
                  <div
                    className="h-full bg-forest-800 transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save changes' : 'Save memory'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
