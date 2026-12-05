import { useEffect, useRef, useState } from 'react'
import { MapPin, Navigation } from 'lucide-react'
import { isGoogleMapsConfigured, loadMapsLibrary } from '@/lib/googleMaps'
import { cn } from '@/lib/utils'

export interface MapMarkerItem {
  id: string
  title: string
  subtitle?: string | null
  dateLabel?: string | null
  latitude?: number | null
  longitude?: number | null
  onSelect?: () => void
}

interface MemoryMapProps {
  markers: MapMarkerItem[]
  className?: string
  heightClass?: string
  emptyLabel?: string
}

export function MemoryMap({
  markers,
  className,
  heightClass = 'h-64',
  emptyLabel = 'Save a meeting with a Google Maps venue to see your memory pins here.',
}: MemoryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [mapError, setMapError] = useState<string | null>(null)

  const validMarkers = markers.filter(
    (m): m is MapMarkerItem & { latitude: number; longitude: number } =>
      typeof m.latitude === 'number' && typeof m.longitude === 'number',
  )

  useEffect(() => {
    if (!isGoogleMapsConfigured || !containerRef.current || validMarkers.length === 0) return

    let cancelled = false
    let mapInstance: google.maps.Map | null = null
    const mapMarkers: google.maps.Marker[] = []

    loadMapsLibrary()
      .then((mapsLib) => {
        if (cancelled || !containerRef.current) return

        const center = {
          lat: validMarkers[0].latitude,
          lng: validMarkers[0].longitude,
        }

        mapInstance = new mapsLib.Map(containerRef.current, {
          center,
          zoom: validMarkers.length === 1 ? 14 : 11,
          disableDefaultUI: false,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels.icon',
              stylers: [{ visibility: 'off' }],
            },
          ],
        })

        const bounds = new google.maps.LatLngBounds()
        const infoWindow = new google.maps.InfoWindow()

        for (const item of validMarkers) {
          const position = { lat: item.latitude, lng: item.longitude }
          bounds.extend(position)

          const marker = new google.maps.Marker({
            position,
            map: mapInstance,
            title: item.title,
          })

          marker.addListener('click', () => {
            const safeTitle = item.title.replace(/</g, '&lt;').replace(/>/g, '&gt;')
            const safeSubtitle = (item.subtitle || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            const safeDate = (item.dateLabel || '').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            infoWindow.setContent(
              `<div style="font-family: Plus Jakarta Sans, sans-serif; padding: 4px 2px;">
                <strong style="color:#1B3829;font-size:13px;">${safeTitle}</strong>
                ${safeSubtitle ? `<div style="color:#4B5B52;font-size:12px;margin-top:2px;">${safeSubtitle}</div>` : ''}
                ${safeDate ? `<div style="color:#7C8A82;font-size:11px;margin-top:2px;">${safeDate}</div>` : ''}
              </div>`,
            )
            infoWindow.open({ anchor: marker, map: mapInstance ?? undefined })
            item.onSelect?.()
          })

          mapMarkers.push(marker)
        }

        if (validMarkers.length > 1) {
          mapInstance.fitBounds(bounds, 48)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMapError('Unable to initialize Google Maps. Verify VITE_GOOGLE_MAPS_API_KEY.')
        }
      })

    return () => {
      cancelled = true
      for (const m of mapMarkers) m.setMap(null)
    }
  }, [validMarkers])

  if (!isGoogleMapsConfigured || mapError) {
    return (
      <div
        className={cn(
          'relative rounded-2xl border border-cream-300/80 bg-[#EAF0E7] overflow-hidden flex flex-col items-center justify-center p-5 text-center',
          heightClass,
          className,
        )}
      >
        <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#9CB59F_1px,transparent_1px)] [background-size:14px_14px]" />
        <div className="relative z-10 max-w-sm space-y-2.5">
          <div className="mx-auto h-10 w-10 rounded-full bg-white shadow-xs flex items-center justify-center text-forest-900">
            <Navigation className="h-4 w-4" />
          </div>
          <p className="text-sm font-semibold text-ink-900">
            {mapError ? 'Google Maps unavailable' : 'Memory map (Phase 2)'}
          </p>
          <p className="text-xs text-ink-500">
            {mapError ??
              'Your meeting locations are saved below. Interactive Google Maps & Places pins will be connected in the next phase.'}
          </p>
          {markers.length > 0 && (
            <div className="pt-1 flex flex-wrap justify-center gap-1.5">
              {markers.slice(0, 4).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={m.onSelect}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-ink-700 shadow-2xs hover:bg-forest-50 transition-colors cursor-pointer"
                >
                  <MapPin className="h-3 w-3 text-forest-700 shrink-0" />
                  <span className="truncate max-w-[140px]">{m.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (validMarkers.length === 0) {
    return (
      <div
        className={cn(
          'relative rounded-2xl border border-cream-300/80 bg-[#EAF0E7] overflow-hidden flex flex-col items-center justify-center p-5 text-center',
          heightClass,
          className,
        )}
      >
        <div className="absolute inset-0 opacity-35 bg-[radial-gradient(#9CB59F_1px,transparent_1px)] [background-size:14px_14px]" />
        <div className="relative z-10 max-w-xs space-y-1.5">
          <div className="mx-auto h-9 w-9 rounded-full bg-white shadow-xs flex items-center justify-center text-forest-900">
            <MapPin className="h-4 w-4" />
          </div>
          <p className="text-sm font-medium text-ink-900">No pinned places yet</p>
          <p className="text-xs text-ink-500">{emptyLabel}</p>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={cn('w-full rounded-2xl border border-cream-300/80 overflow-hidden', heightClass, className)}
    />
  )
}
