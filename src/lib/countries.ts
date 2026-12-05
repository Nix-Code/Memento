export interface CountryOption {
  iso: string
  name: string
  dialCode: string
}

export const COUNTRY_OPTIONS: CountryOption[] = [
  { iso: 'IN', name: 'India', dialCode: '+91' },
  { iso: 'US', name: 'United States', dialCode: '+1' },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { iso: 'CA', name: 'Canada', dialCode: '+1' },
  { iso: 'AU', name: 'Australia', dialCode: '+61' },
  { iso: 'DE', name: 'Germany', dialCode: '+49' },
  { iso: 'FR', name: 'France', dialCode: '+33' },
  { iso: 'SG', name: 'Singapore', dialCode: '+65' },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { iso: 'JP', name: 'Japan', dialCode: '+81' },
  { iso: 'KR', name: 'South Korea', dialCode: '+82' },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31' },
  { iso: 'CH', name: 'Switzerland', dialCode: '+41' },
  { iso: 'SE', name: 'Sweden', dialCode: '+46' },
  { iso: 'ES', name: 'Spain', dialCode: '+34' },
  { iso: 'IT', name: 'Italy', dialCode: '+39' },
  { iso: 'BR', name: 'Brazil', dialCode: '+55' },
  { iso: 'MX', name: 'Mexico', dialCode: '+52' },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62' },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60' },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64' },
  { iso: 'IE', name: 'Ireland', dialCode: '+353' },
  { iso: 'PT', name: 'Portugal', dialCode: '+351' },
  { iso: 'PL', name: 'Poland', dialCode: '+48' },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27' },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966' },
  { iso: 'PH', name: 'Philippines', dialCode: '+63' },
  { iso: 'TH', name: 'Thailand', dialCode: '+66' },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84' },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234' },
]

export function findCountryByName(name: string | null | undefined): CountryOption | undefined {
  if (!name) return undefined
  const lower = name.trim().toLowerCase()
  return COUNTRY_OPTIONS.find((c) => c.name.toLowerCase() === lower)
}

export function formatPhoneNumber(
  dialCode: string | null | undefined,
  mobileNumber: string | null | undefined,
): string {
  const num = mobileNumber?.trim()
  if (!num) return ''
  const code = dialCode?.trim()
  if (!code) return num
  return `${code} ${num}`
}
