const EARTH_RADIUS_KM = 6371

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toRadians(degrees) {
  return (degrees * Math.PI) / 180
}

/**
 * Calculates great-circle distance in kilometers between two lat/lng coordinates.
 */
export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return null
  }

  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100
}

/**
 * Geocodes a real street/locality/city/PIN address using OpenStreetMap Nominatim.
 * Returns { latitude, longitude, displayName } or null if unavailable.
 */
export async function geocodeAddress({ address = '', locality = '', city = '', state = '', pinCode = '', country = 'India' }) {
  const parts = [address, locality, city, state, pinCode, country]
    .map((p) => String(p || '').trim())
    .filter(Boolean)

  if (parts.length <= 1 && !pinCode && !city && !locality) {
    return null
  }

  const query = encodeURIComponent(parts.join(', '))
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4500)

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${query}`,
      {
        headers: {
          'User-Agent': 'EstateFlowCRM/1.0 (real-estate-routing)',
          Accept: 'application/json',
        },
        signal: controller.signal,
      },
    )
    if (!response.ok) return null
    const results = await response.json()
    if (!Array.isArray(results) || results.length === 0) return null

    const first = results[0]
    const latitude = Number(first.lat)
    const longitude = Number(first.lon)
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null

    return {
      latitude,
      longitude,
      displayName: first.display_name || parts.join(', '),
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

/**
 * Checks whether a branch is open at the given timestamp based on holidays,
 * workingDays, and workingHours (HH:MM).
 */
export function isBranchOpenAt(branch, now = new Date()) {
  const dateStr = now.toISOString().slice(0, 10)
  const holiday = (branch.holidays || []).find((h) => h.date === dateStr)
  if (holiday) {
    return { open: false, reason: `Holiday: ${holiday.title}` }
  }

  const dayName = DAY_NAMES[now.getDay()]
  const workingDays = branch.workingHours?.workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  if (workingDays.length > 0 && !workingDays.includes(dayName)) {
    return { open: false, reason: `Closed on ${dayName}` }
  }

  const start = branch.workingHours?.start || '09:30'
  const end = branch.workingHours?.end || '18:30'
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const currentTime = `${hh}:${mm}`

  if (currentTime < start || currentTime > end) {
    return { open: false, reason: `Outside working hours (${start}-${end})` }
  }

  return { open: true, reason: 'Open' }
}
