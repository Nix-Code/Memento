import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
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
import { MemoryFormDialog } from '@/components/MemoryFormDialog'
import { QueryErrorState } from '@/components/QueryErrorState'
import { useAuth } from '@/contexts/AuthContext'
import { deleteMemory, listMemories } from '@/services/memories'
import { formatErrorMessage } from '@/lib/utils'
import type { MemoryWithPerson } from '@/types/database'

const PAGE_SIZE = 10

export function MemoriesPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editingMemory, setEditingMemory] = useState<MemoryWithPerson | null>(null)
  const [deletingMemory, setDeletingMemory] = useState<MemoryWithPerson | null>(null)

  const memoriesQuery = useQuery({
    queryKey: ['memories', page],
    queryFn: () => listMemories({ page, pageSize: PAGE_SIZE }),
    enabled: Boolean(user),
    placeholderData: (prev) => prev,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteMemory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memories'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] })
      toast.success('Memory deleted.')
      setDeletingMemory(null)
    },
    onError: (err) => toast.error(formatErrorMessage(err)),
  })

  const items = memoriesQuery.data?.items ?? []
  const totalCount = memoriesQuery.data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">Memories</h1>
          <p className="text-sm text-ink-500 mt-1">
            A chronological journal of shared moments, locations, and photos.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingMemory(null)
            setFormOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          New memory
        </Button>
      </div>

      {memoriesQuery.isError ? (
        <QueryErrorState error={memoriesQuery.error} onRetry={() => memoriesQuery.refetch()} />
      ) : memoriesQuery.isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-2 border-cream-300 bg-white/80">
          <CardContent className="p-12 text-center max-w-md mx-auto space-y-3">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-[#ECE8FA] text-[#5E45A6] flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="font-serif text-xl font-semibold text-ink-900">
              Your memory timeline is ready
            </h2>
            <p className="text-sm text-ink-500">
              Save memorable afternoons, coffee catch-ups, or stories attached to anyone in your
              directory.
            </p>
            <Button
              onClick={() => {
                setEditingMemory(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add your first memory
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-2.5 sm:before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-cream-300">
          {items.map((memory) => (
            <div key={memory.id} className="relative">
              <span className="absolute -left-[22px] sm:-left-[26px] top-6 h-3.5 w-3.5 rounded-full border-2 border-cream-100 bg-forest-800 shadow-xs" />

              <Card className="overflow-hidden">
                <div className="grid grid-cols-1 md:grid-cols-[1fr_240px]">
                  <CardContent className="p-5 sm:p-6 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Link to={`/people/${memory.person_id}`} className="shrink-0">
                          <SignedImage
                            path={memory.people?.main_photo_path}
                            alt={memory.people?.full_name || 'Person'}
                            fallbackName={memory.people?.full_name || 'M'}
                            className="h-10 w-10 rounded-full border border-cream-200"
                          />
                        </Link>
                        <div className="min-w-0">
                          <Link
                            to={`/people/${memory.person_id}`}
                            className="text-xs font-semibold uppercase tracking-wider text-forest-800 hover:underline"
                          >
                            {memory.people?.full_name}
                          </Link>
                          <h2 className="font-serif text-xl font-semibold text-ink-900">
                            {memory.title}
                          </h2>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingMemory(memory)
                            setFormOpen(true)
                          }}
                          aria-label="Edit memory"
                        >
                          <Edit3 className="h-4 w-4 text-ink-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-[#9E2D23]"
                          onClick={() => setDeletingMemory(memory)}
                          aria-label="Delete memory"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {memory.description && (
                      <p className="text-sm text-ink-700 leading-relaxed whitespace-pre-wrap">
                        {memory.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-forest-700" />
                        {format(new Date(`${memory.memory_date}T00:00:00`), 'MMMM d, yyyy')}
                      </span>
                      {memory.location_name && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-forest-700" />
                          {memory.location_name}
                        </span>
                      )}
                    </div>
                  </CardContent>

                  {memory.photo_path && (
                    <div className="h-48 md:h-auto bg-cream-200">
                      <SignedImage
                        path={memory.photo_path}
                        alt={memory.title}
                        className="h-full w-full"
                      />
                    </div>
                  )}
                </div>
              </Card>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-ink-500">
            Page {page} of {totalPages} ({totalCount} memories)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <MemoryFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingMemory(null)
        }}
        memory={editingMemory}
      />

      <AlertDialog
        open={Boolean(deletingMemory)}
        onOpenChange={(open) => {
          if (!open) setDeletingMemory(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete memory?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{deletingMemory?.title}&rdquo; will be permanently removed from your timeline.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingMemory) deleteMutation.mutate(deletingMemory.id)
              }}
            >
              Delete memory
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
