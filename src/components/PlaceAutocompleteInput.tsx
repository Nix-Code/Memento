import { useEffect, useRef } from 'react'
import { MapPin } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { isGoogleMapsConfigured, loadPlacesLibrary } from '@/lib/googleMaps'
import type { PlaceSelection } from '@/types/database'

interface PlaceAutocompleteInputProps {
  value: string
  onTextChange: (value: string) => void
  onPlaceSelected: (place: PlaceSelection) => void
  placeholder?: string
  id?: string
}

export function PlaceAutocompleteInput({
  value,
  onTextChange,
  onPlaceSelected,
  placeholder = 'Search venue, cafe, park, or address...',
  id,
}: PlaceAutocompleteInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const onPlaceSelectedRef = useRef(onPlaceSelected)
  const onTextChangeRef = useRef(onTextChange)

  useEffect(() => {
    onPlaceSelectedRef.current = onPlaceSelected
    onTextChangeRef.current = onTextChange
  }, [onPlaceSelected, onTextChange])

  useEffect(() => {
    if (!isGoogleMapsConfigured || !inputRef.current) return

    let listener: google.maps.MapsEventListener | null = null
    let cancelled = false

    loadPlacesLibrary()
      .then((placesLib) => {
        if (cancelled || !inputRef.current) return

        const autocomplete = new placesLib.Autocomplete(inputRef.current, {
          fields: ['place_id', 'name', 'formatted_address', 'geometry'],
        })

        listener = autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace()
          const locName = place.name || place.formatted_address || inputRef.current?.value || ''
          const lat = place.geometry?.location?.lat() ?? null
          const lng = place.geometry?.location?.lng() ?? null

          onTextChangeRef.current(locName)
          onPlaceSelectedRef.current({
            location_name: locName,
            location_address: place.formatted_address ?? null,
            google_place_id: place.place_id ?? null,
            latitude: lat,
            longitude: lng,
          })
        })
      })
      .catch(() => {
        // Fallback smoothly to manual text entry if Places library cannot load
      })

    return () => {
      cancelled = true
      listener?.remove()
    }
  }, [])

  return (
    <div className="relative">
      <MapPin className="h-4 w-4 text-forest-700 absolute left-3.5 top-3 pointer-events-none" />
      <Input
        ref={inputRef}
        id={id}
        value={value}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={placeholder}
        className="pl-10"
      />
    </div>
  )
}
