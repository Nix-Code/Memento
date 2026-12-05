import { Globe, Home, Mail, Phone } from 'lucide-react'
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
import { COUNTRY_OPTIONS, findCountryByName } from '@/lib/countries'

export interface ContactFieldValues {
  email?: string
  phoneCountryCode: string
  phoneCountryName: string
  mobileNumber: string
  homeAddress: string
  country: string
}

interface ContactFieldsProps {
  values: ContactFieldValues
  onChange: (next: ContactFieldValues) => void
  showEmailField?: boolean
  idPrefix?: string
}

export function ContactFields({
  values,
  onChange,
  showEmailField = true,
  idPrefix = 'contact',
}: ContactFieldsProps) {
  function handlePhoneCountrySelect(countryName: string) {
    const matched = findCountryByName(countryName)
    onChange({
      ...values,
      phoneCountryName: countryName,
      phoneCountryCode: matched?.dialCode ?? values.phoneCountryCode,
      country: values.country || countryName,
    })
  }

  return (
    <div className="space-y-4">
      {showEmailField && (
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-email`}>Email ID</Label>
          <div className="relative">
            <Mail className="h-4 w-4 text-ink-400 absolute left-3.5 top-3 pointer-events-none" />
            <Input
              id={`${idPrefix}-email`}
              type="email"
              placeholder="aarav@example.com"
              className="pl-10"
              value={values.email ?? ''}
              onChange={(e) => onChange({ ...values, email: e.target.value })}
            />
          </div>
        </div>
      )}

      {/* Mobile Number with Country Details */}
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-mobile`}>Mobile number &amp; country</Label>
        <div className="grid grid-cols-1 sm:grid-cols-[180px_96px_1fr] gap-2">
          <Select
            value={
              COUNTRY_OPTIONS.some((c) => c.name === values.phoneCountryName)
                ? values.phoneCountryName
                : 'custom'
            }
            onValueChange={(val) => {
              if (val === 'custom') {
                onChange({ ...values, phoneCountryName: '' })
              } else {
                handlePhoneCountrySelect(val)
              }
            }}
          >
            <SelectTrigger aria-label="Phone country">
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              {COUNTRY_OPTIONS.map((c) => (
                <SelectItem key={`${c.iso}-${c.dialCode}`} value={c.name}>
                  {c.name} ({c.dialCode})
                </SelectItem>
              ))}
              <SelectItem value="custom">Other country</SelectItem>
            </SelectContent>
          </Select>

          <Input
            id={`${idPrefix}-dial-code`}
            aria-label="Country dial code"
            placeholder="+91"
            value={values.phoneCountryCode}
            onChange={(e) => onChange({ ...values, phoneCountryCode: e.target.value })}
          />

          <div className="relative">
            <Phone className="h-4 w-4 text-ink-400 absolute left-3.5 top-3 pointer-events-none" />
            <Input
              id={`${idPrefix}-mobile`}
              type="tel"
              placeholder="98765 43210"
              className="pl-10"
              value={values.mobileNumber}
              onChange={(e) => onChange({ ...values, mobileNumber: e.target.value })}
            />
          </div>
        </div>
        {!COUNTRY_OPTIONS.some((c) => c.name === values.phoneCountryName) && (
          <Input
            id={`${idPrefix}-phone-country-custom`}
            placeholder="Country name (e.g. Norway)"
            value={values.phoneCountryName}
            onChange={(e) => onChange({ ...values, phoneCountryName: e.target.value })}
            className="mt-2"
          />
        )}
      </div>

      {/* Home Address & Country */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_190px] gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-address`}>Home address</Label>
          <div className="relative">
            <Home className="h-4 w-4 text-ink-400 absolute left-3.5 top-3 pointer-events-none" />
            <Textarea
              id={`${idPrefix}-address`}
              placeholder="12th Main Road, Indiranagar, Bengaluru 560038"
              className="pl-10 min-h-[72px]"
              rows={2}
              value={values.homeAddress}
              onChange={(e) => onChange({ ...values, homeAddress: e.target.value })}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-country`}>Country</Label>
          <div className="relative">
            <Globe className="h-4 w-4 text-ink-400 absolute left-3.5 top-3 pointer-events-none" />
            <Input
              id={`${idPrefix}-country`}
              placeholder="India"
              className="pl-10"
              value={values.country}
              onChange={(e) => onChange({ ...values, country: e.target.value })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
