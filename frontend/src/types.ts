// Dates arrive as ISO strings. The server only sends public fields.
export type Role = 'resident' | 'admin'
export type Category = 'roads' | 'garbage' | 'streetlights' | 'accessibility' | 'icy_roads'
export type Status = 'open' | 'in_progress' | 'fixed'
export type Point = { lat: number; lng: number }

export type PublicUser = {
  id: string
  name: string
  email: string
  role: Role
  createdAt: string
}

export type HistoryEntry = {
  status: Status
  at: string
  note: string
  by?: { name: string; role: Role }
}

export type ReportText = { title: string; description: string }

export type ImpactChoices = { affectedGroups?: string; accessEffects?: string; severity?: string }

export type PublicReport = ImpactChoices & ReportText & Point & {
  id: string
  code: string
  category: Category
  status: Status
  neighborhood: string
  createdAt: string
  history: HistoryEntry[]
  supporters: number
  stillBroken: number
  photo: string | null
  afterPhoto: string | null
  // Only staff and the author see the review status.
  photoStatus?: 'pending' | 'approved' | null
  supportedByMe?: boolean
  stillBrokenByMe?: boolean
  isMine?: boolean
}

export type NewReport = ImpactChoices & ReportText & Point & {
  requestId: string
  category: Category
  photo: File | null
}

export type StatusChange = { status: Status; note: string; afterPhoto: File | null }
export type PhotoAction = 'approve' | 'remove'
export type Support = { supporters: number; supportedByMe: boolean }

export type Notification = {
  id: string
  code: string
  title: string
  status: Status | 'alert'
  note: string
  at: string
  read: boolean
}

type StatusCounts = { open: number; inProgress: number; fixed: number }
export type ReportStats = StatusCounts & { total: number; avgDaysToFix: number }
export type CategoryCounts = StatusCounts & { category: Category }
export type NeighborhoodCounts = StatusCounts & { name: string; avgDaysToFix: number | null }

export type CityStatus = {
  totals: StatusCounts & { reports: number }
  fixedLast30Days: number
  avgDaysToFix: number | null
  byNeighborhood: NeighborhoodCounts[]
  byCategory: CategoryCounts[]
  topOpen: PublicReport[]
}

export type AdminSummary = {
  counts: { byStatus: Record<Status, number>; byCategory: Record<Category, number> }
  photosToReview: number
  users: { residents: number; admins: number }
}

export type WeatherData = {
  location: string
  current: {
    temperature: number
    feelsLike: number
    humidity: number
    precipitation: number
    snowfall: number
    windSpeed: number
  }
  icyRisk: boolean
}
