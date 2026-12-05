import { importLibrary, setOptions } from '@googlemaps/js-api-loader'

const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined

export const isGoogleMapsConfigured = Boolean(apiKey && apiKey.trim().length > 0)

let configured = false

function ensureConfigured() {
  if (!isGoogleMapsConfigured) {
    throw new Error('Google Maps API key is not configured.')
  }
  if (!configured) {
    setOptions({
      key: apiKey!.trim(),
      v: 'weekly',
    })
    configured = true
  }
}

export async function loadMapsLibrary() {
  ensureConfigured()
  return importLibrary('maps')
}

export async function loadPlacesLibrary() {
  ensureConfigured()
  return importLibrary('places')
}
