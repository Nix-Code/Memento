import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, MapPin, Search, Sparkles } from 'lucide-react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { SignedImage } from '@/components/SignedImage'
import { QueryErrorState } from '@/components/QueryErrorState'
import { useAuth } from '@/contexts/AuthContext'
import { searchMemento } from '@/services/search'

const EXAMPLE_QUERIES = [
  'Who did I meet at the coffee shop?',
  'Person with curly hair and glasses',
  'Who likes Japanese food?',
  'Who did I meet at the game development event?',
]

export function SearchPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlQuery = searchParams.get('q') ?? ''

  const [inputVal, setInputVal] = useState(urlQuery)

  useEffect(() => {
    setInputVal(urlQuery)
  }, [urlQuery])

  const searchQuery = useQuery({
    queryKey: ['memento-search', urlQuery],
    queryFn: () => searchMemento({ query: urlQuery, limit: 30 }),
    enabled: Boolean(user && urlQuery.trim().length > 0),
  })

  function runSearch(q: string) {
    const trimmed = q.trim()
    if (!trimmed) return
    setSearchParams({ q: trimmed })
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    runSearch(inputVal)
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-ink-900">
          Memory Search
        </h1>
        <p className="text-sm text-ink-500 mt-1">
          Powered by PostgreSQL full-text search across names, places, physical cues,
          preferences, and conversation notes.
        </p>
      </div>

      <Card>
        <CardContent className="p-5 space-y-4">
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-ink-400 absolute left-3.5 top-3" />
              <Input
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Ask or search anything you saved..."
                className="pl-10 h-11"
              />
            </div>
            <Button type="submit" className="h-11 px-6">
              Search memories
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-400">Try:</span>
            {EXAMPLE_QUERIES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => {
                  setInputVal(example)
                  runSearch(example)
                }}
                className="rounded-full border border-cream-300 bg-cream-50 px-3 py-1 text-xs text-ink-700 hover:bg-forest-50 hover:border-forest-200 hover:text-forest-900 transition-colors cursor-pointer"
              >
                &ldquo;{example}&rdquo;
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {urlQuery.trim() && (
        <div className="space-y-4">
          {searchQuery.isError ? (
            <QueryErrorState error={searchQuery.error} onRetry={() => searchQuery.refetch()} />
          ) : searchQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28 rounded-2xl" />
              ))}
            </div>
          ) : (searchQuery.data?.length ?? 0) === 0 ? (
            <Card>
              <CardContent className="p-10 text-center space-y-2">
                <Sparkles className="h-7 w-7 text-ink-400 mx-auto" />
                <p className="font-serif text-lg font-semibold text-ink-900">
                  No matching records found
                </p>
                <p className="text-sm text-ink-500">
                  Try searching for a name, venue, food preference, tag, or conversation keyword.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-400">
                {searchQuery.data!.length} matching{' '}
                {searchQuery.data!.length === 1 ? 'person' : 'people'}
              </p>

              {searchQuery.data!.map((res) => (
                <Link key={res.person_id} to={`/people/${res.person_id}`} className="block group">
                  <Card className="transition-all group-hover:shadow-md group-hover:border-forest-500/35">
                    <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <SignedImage
                          path={res.main_photo_path}
                          alt={res.full_name}
                          fallbackName={res.full_name}
                          className="h-14 w-14 rounded-2xl shrink-0 border border-cream-200"
                        />
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-semibold text-base text-ink-900 group-hover:text-forest-900">
                              {res.full_name}
                            </h2>
                            {res.nickname && (
                              <span className="text-xs text-ink-400">
                                &ldquo;{res.nickname}&rdquo;
                              </span>
                            )}
                            {res.matched_fields?.map((field) => (
                              <Badge key={field} variant="default" className="text-[10px]">
                                {field}
                              </Badge>
                            ))}
                          </div>

                          {res.matched_snippet && (
                            <p className="text-sm text-ink-700 line-clamp-2">
                              {res.matched_snippet.replace(/\*\*/g, '')}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-400">
                            {res.last_met_location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-forest-700" />
                                {res.last_met_location}
                              </span>
                            )}
                            {res.last_met_at && (
                              <span>
                                {format(new Date(`${res.last_met_at}T00:00:00`), 'MMM d, yyyy')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <ArrowRight className="h-4 w-4 text-ink-400 group-hover:text-forest-900 shrink-0 self-end sm:self-center" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
