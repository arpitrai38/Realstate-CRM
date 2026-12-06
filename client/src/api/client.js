const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL) ? new URL(API_BASE_URL).origin : ''
export const SOCKET_BASE_URL = (
  import.meta.env.VITE_SOCKET_URL ||
  API_ORIGIN ||
  '/'
).replace(/\/+$/, '') || '/'

export function resolveAssetUrl(url) {
  if (!url) return ''
  if (/^(https?:\/\/|blob:|data:)/i.test(url)) return url
  if (url.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`
  }
  return url
}

const STORAGE_KEY = 'estateflow_auth_tokens'
const SA_BACKUP_KEY = 'estateflow_superadmin_backup_tokens'

export function getStoredTokens() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setStoredTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(STORAGE_KEY)
    return
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
}

export function getBackupSuperAdminTokens() {
  try {
    const raw = localStorage.getItem(SA_BACKUP_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setBackupSuperAdminTokens(tokens) {
  if (!tokens) {
    localStorage.removeItem(SA_BACKUP_KEY)
    return
  }
  localStorage.setItem(SA_BACKUP_KEY, JSON.stringify(tokens))
}

let refreshPromise = null

async function tryRefreshTokens() {
  const tokens = getStoredTokens()
  if (!tokens?.refreshToken) return null

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) return null
        const next = await res.json()
        setStoredTokens(next)
        return next
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

export async function apiRequest(endpoint, options = {}, { skipAuth = false, retry = true } = {}) {
  const tokens = getStoredTokens()
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...options.headers,
  }

  if (!skipAuth && tokens?.accessToken) {
    headers.Authorization = `Bearer ${tokens.accessToken}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (response.status === 401 && !skipAuth && retry && tokens?.refreshToken) {
    const refreshed = await tryRefreshTokens()
    if (refreshed?.accessToken) {
      return apiRequest(endpoint, options, { skipAuth, retry: false })
    }
    setStoredTokens(null)
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(data?.message || `Request failed with status ${response.status}`)
  }

  return data
}

export const getHealth = () => apiRequest('/health', {}, { skipAuth: true })

export const authApi = {
  listPublicCompanies: () => apiRequest('/auth/public-companies', {}, { skipAuth: true }),
  getPublicStats: () => apiRequest('/auth/public-stats', {}, { skipAuth: true }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }, { skipAuth: true }),
  registerCompany: (payload) =>
    apiRequest(
      '/auth/register-company',
      { method: 'POST', body: payload instanceof FormData ? payload : JSON.stringify(payload) },
      { skipAuth: true },
    ),
  verifyPendingCompany: (payload) =>
    apiRequest(
      '/auth/verify-company-documents',
      { method: 'POST', body: payload instanceof FormData ? payload : JSON.stringify(payload) },
      { skipAuth: true },
    ),
  registerCustomer: (payload) =>
    apiRequest(
      '/auth/register-customer',
      { method: 'POST', body: JSON.stringify(payload) },
      { skipAuth: true },
    ),
  me: () => apiRequest('/auth/me'),
  updateProfile: (payload) =>
    apiRequest('/auth/me', { method: 'PUT', body: JSON.stringify(payload) }),
  uploadAvatar: (file) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return apiRequest('/auth/me/avatar', { method: 'POST', body: formData })
  },
  removeAvatar: () => apiRequest('/auth/me/avatar', { method: 'DELETE' }),
  changePassword: (payload) =>
    apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
  getSessions: () => apiRequest('/auth/sessions'),
  toggleTwoFactor: (enabled) =>
    apiRequest('/auth/2fa/toggle', { method: 'POST', body: JSON.stringify({ enabled }) }),
  logout: (refreshToken) =>
    apiRequest('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
  forgotPassword: (email) =>
    apiRequest(
      '/auth/forgot-password',
      { method: 'POST', body: JSON.stringify({ email }) },
      { skipAuth: true },
    ),
  resetPassword: (payload) =>
    apiRequest(
      '/auth/reset-password',
      { method: 'POST', body: JSON.stringify(payload) },
      { skipAuth: true },
    ),
}

export const superAdminApi = {
  getOverview: () => apiRequest('/super-admin/overview'),
  listCompanies: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/super-admin/companies${query ? `?${query}` : ''}`)
  },
  getCompanyDetails: (id) => apiRequest(`/super-admin/companies/${id}`),
  updateCompanyStatus: (id, payload) =>
    apiRequest(`/super-admin/companies/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  impersonateCompany: (id) =>
    apiRequest(`/super-admin/companies/${id}/impersonate`, {
      method: 'POST',
    }),
  listTransactions: () => apiRequest('/super-admin/transactions'),
  listTickets: (status = '') =>
    apiRequest(`/super-admin/tickets${status ? `?status=${status}` : ''}`),
  updateTicket: (id, payload) =>
    apiRequest(`/super-admin/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getSettings: () => apiRequest('/super-admin/settings'),
  updateSettings: (payload) =>
    apiRequest('/super-admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  listAuditLogs: () => apiRequest('/super-admin/audit-logs'),
}

export const rolesApi = {
  getBuiltIn: () => apiRequest('/roles/built-in'),
  listCustom: () => apiRequest('/roles'),
  createCustom: (payload) =>
    apiRequest('/roles', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustom: (id, payload) =>
    apiRequest(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCustom: (id) => apiRequest(`/roles/${id}`, { method: 'DELETE' }),
}

export const companyApi = {
  getProfile: () => apiRequest('/company/profile'),
  updateProfile: (payload) =>
    apiRequest('/company/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  uploadLogo: (file) => {
    const formData = new FormData()
    formData.append('logo', file)
    return apiRequest('/company/logo', { method: 'POST', body: formData })
  },
  uploadDocument: (file, { title, category }) => {
    const formData = new FormData()
    formData.append('document', file)
    formData.append('title', title)
    formData.append('category', category)
    return apiRequest('/company/documents', { method: 'POST', body: formData })
  },
  deleteDocument: (docId) => apiRequest(`/company/documents/${docId}`, { method: 'DELETE' }),
  downloadBackup: () => apiRequest('/company/backup'),
}

export const branchesApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/branches${query ? `?${query}` : ''}`)
  },
  getDetails: (id) => apiRequest(`/branches/${id}`),
  create: (payload) =>
    apiRequest('/branches', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/branches/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleStatus: (id, isActive) =>
    apiRequest(`/branches/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  remove: (id) => apiRequest(`/branches/${id}`, { method: 'DELETE' }),
}

export const employeesApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/employees${query ? `?${query}` : ''}`)
  },
  create: (payload) =>
    apiRequest('/employees', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleStatus: (id, isActive) =>
    apiRequest(`/employees/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),
  uploadPhoto: (id, file) => {
    const formData = new FormData()
    formData.append('photo', file)
    return apiRequest(`/employees/${id}/photo`, { method: 'POST', body: formData })
  },
  getActivity: (id) => apiRequest(`/employees/${id}/activity`),
  remove: (id) => apiRequest(`/employees/${id}`, { method: 'DELETE' }),
}

export const hrApi = {
  checkIn: (notes = '') =>
    apiRequest('/hr/attendance/check-in', { method: 'POST', body: JSON.stringify({ notes }) }),
  checkOut: () => apiRequest('/hr/attendance/check-out', { method: 'POST' }),
  listAttendance: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/hr/attendance${query ? `?${query}` : ''}`)
  },
  applyLeave: (payload) =>
    apiRequest('/hr/leaves', { method: 'POST', body: JSON.stringify(payload) }),
  listLeaves: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/hr/leaves${query ? `?${query}` : ''}`)
  },
  reviewLeave: (id, payload) =>
    apiRequest(`/hr/leaves/${id}/review`, { method: 'PATCH', body: JSON.stringify(payload) }),
}

export const ownersApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/owners${query ? `?${query}` : ''}`)
  },
  getDetails: (id) => apiRequest(`/owners/${id}`),
  create: (payload) =>
    apiRequest('/owners', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/owners/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/owners/${id}`, { method: 'DELETE' }),
  uploadDocument: (id, file, { title, category }) => {
    const formData = new FormData()
    formData.append('document', file)
    formData.append('title', title)
    formData.append('category', category)
    return apiRequest(`/owners/${id}/documents`, { method: 'POST', body: formData })
  },
  addCommunication: (id, payload) =>
    apiRequest(`/owners/${id}/communications`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export const propertiesApi = {
  getSummary: () => apiRequest('/properties/summary'),
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/properties${query ? `?${query}` : ''}`)
  },
  compare: (ids) => apiRequest(`/properties/compare?ids=${ids.join(',')}`),
  getById: (id) => apiRequest(`/properties/${id}`),
  create: (payload) =>
    apiRequest('/properties', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id, archive = false) =>
    apiRequest(`/properties/${id}${archive ? '?archive=true' : ''}`, { method: 'DELETE' }),
  uploadImages: (id, files) => {
    const formData = new FormData()
    for (const file of files) {
      formData.append('images', file)
    }
    return apiRequest(`/properties/${id}/images`, { method: 'POST', body: formData })
  },
  uploadFloorPlan: (id, file) => {
    const formData = new FormData()
    formData.append('floorPlan', file)
    return apiRequest(`/properties/${id}/floor-plan`, { method: 'POST', body: formData })
  },
  uploadDocument: (id, file, { title, category }) => {
    const formData = new FormData()
    formData.append('document', file)
    formData.append('title', title)
    formData.append('category', category)
    return apiRequest(`/properties/${id}/documents`, { method: 'POST', body: formData })
  },
  verify: (id, verificationStatus) =>
    apiRequest(`/properties/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus }),
    }),
}

export const leadsApi = {
  getSummary: () => apiRequest('/leads/summary'),
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/leads${query ? `?${query}` : ''}`)
  },
  getById: (id) => apiRequest(`/leads/${id}`),
  create: (payload) =>
    apiRequest('/leads', { method: 'POST', body: JSON.stringify(payload) }),
  importCsv: (leads) =>
    apiRequest('/leads/import-csv', { method: 'POST', body: JSON.stringify({ leads }) }),
  update: (id, payload) =>
    apiRequest(`/leads/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateStage: (id, payload) =>
    apiRequest(`/leads/${id}/stage`, { method: 'PATCH', body: JSON.stringify(payload) }),
  addFollowUp: (id, payload) =>
    apiRequest(`/leads/${id}/follow-ups`, { method: 'POST', body: JSON.stringify(payload) }),
  convert: (id) => apiRequest(`/leads/${id}/convert`, { method: 'POST' }),
  remove: (id) => apiRequest(`/leads/${id}`, { method: 'DELETE' }),
}

export const customersApi = {
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/customers${query ? `?${query}` : ''}`)
  },
  getDetails: (id) => apiRequest(`/customers/${id}`),
  create: (payload) =>
    apiRequest('/customers', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/customers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/customers/${id}`, { method: 'DELETE' }),
  uploadDocument: (id, file, { title, category }) => {
    const formData = new FormData()
    formData.append('document', file)
    formData.append('title', title)
    formData.append('category', category)
    return apiRequest(`/customers/${id}/documents`, { method: 'POST', body: formData })
  },
  addCommunication: (id, payload) =>
    apiRequest(`/customers/${id}/communications`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export const tasksApi = {
  getSummary: () => apiRequest('/tasks/summary'),
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/tasks${query ? `?${query}` : ''}`)
  },
  create: (payload) =>
    apiRequest('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  complete: (id, completionNote = '') =>
    apiRequest(`/tasks/${id}/complete`, {
      method: 'PATCH',
      body: JSON.stringify({ completionNote }),
    }),
  remove: (id) => apiRequest(`/tasks/${id}`, { method: 'DELETE' }),
}

export const routingApi = {
  geocode: (payload) =>
    apiRequest('/routing/geocode', { method: 'POST', body: JSON.stringify(payload) }),
  getBranches: () => apiRequest('/routing/branches'),
  getLogs: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/routing/logs${query ? `?${query}` : ''}`)
  },
  autoRouteLead: (leadId, payload = {}) =>
    apiRequest(`/routing/leads/${leadId}/auto-route`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  transferLead: (leadId, payload) =>
    apiRequest(`/routing/leads/${leadId}/transfer`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reassignBranch: (payload) =>
    apiRequest('/routing/reassign-branch', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export const notificationsApi = {
  list: (unreadOnly = false) =>
    apiRequest(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),
  markRead: (id) => apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
  getPreferences: () => apiRequest('/notifications/preferences'),
  updatePreferences: (payload) =>
    apiRequest('/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
}

export const siteVisitsApi = {
  getSummary: () => apiRequest('/site-visits/summary'),
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/site-visits${query ? `?${query}` : ''}`)
  },
  schedule: (payload) =>
    apiRequest('/site-visits', { method: 'POST', body: JSON.stringify(payload) }),
  updateStatus: (id, payload) =>
    apiRequest(`/site-visits/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  checkIn: (id, payload = {}) =>
    apiRequest(`/site-visits/${id}/check-in`, { method: 'POST', body: JSON.stringify(payload) }),
  checkOut: (id, payload = {}) =>
    apiRequest(`/site-visits/${id}/check-out`, { method: 'POST', body: JSON.stringify(payload) }),
}

export const bookingsApi = {
  getSummary: () => apiRequest('/bookings/summary'),
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/bookings${query ? `?${query}` : ''}`)
  },
  getById: (id) => apiRequest(`/bookings/${id}`),
  getReceipt: (id) => apiRequest(`/bookings/${id}/receipt`),
  create: (payload) =>
    apiRequest('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  addNegotiation: (id, payload) =>
    apiRequest(`/bookings/${id}/negotiations`, { method: 'POST', body: JSON.stringify(payload) }),
  approve: (id, note = '') =>
    apiRequest(`/bookings/${id}/approve`, { method: 'PATCH', body: JSON.stringify({ note }) }),
  closeDeal: (id) => apiRequest(`/bookings/${id}/close`, { method: 'PATCH' }),
  cancel: (id, payload) =>
    apiRequest(`/bookings/${id}/cancel`, { method: 'PATCH', body: JSON.stringify(payload) }),
}

export const financeApi = {
  getSummary: () => apiRequest('/finance/summary'),
  listPayments: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/finance/payments${query ? `?${query}` : ''}`)
  },
  recordPayment: (payload) =>
    apiRequest('/finance/payments', { method: 'POST', body: JSON.stringify(payload) }),
  verifyPayment: (id, status) =>
    apiRequest(`/finance/payments/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getInvoice: (id) => apiRequest(`/finance/payments/${id}/invoice`),
  getLedger: (customerId) => apiRequest(`/finance/ledger/${customerId}`),
  listExpenses: () => apiRequest('/finance/expenses'),
  createExpense: (payload) =>
    apiRequest('/finance/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  deleteExpense: (id) => apiRequest(`/finance/expenses/${id}`, { method: 'DELETE' }),
}

export const commissionsApi = {
  getSummary: () => apiRequest('/commissions/summary'),
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/commissions${query ? `?${query}` : ''}`)
  },
  calculate: (payload) =>
    apiRequest('/commissions/calculate', { method: 'POST', body: JSON.stringify(payload) }),
  approve: (id) => apiRequest(`/commissions/${id}/approve`, { method: 'PATCH' }),
  markPaid: (id, payoutReference = '') =>
    apiRequest(`/commissions/${id}/pay`, {
      method: 'PATCH',
      body: JSON.stringify({ payoutReference }),
    }),
}

export const campaignsApi = {
  getSummary: () => apiRequest('/campaigns/summary'),
  list: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/campaigns${query ? `?${query}` : ''}`)
  },
  create: (payload) =>
    apiRequest('/campaigns', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/campaigns/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  recordMetrics: (id, payload) =>
    apiRequest(`/campaigns/${id}/metrics`, { method: 'POST', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/campaigns/${id}`, { method: 'DELETE' }),
}

export const documentsApi = {
  getSummary: () => apiRequest('/documents/summary'),
  getTemplates: () => apiRequest('/documents/templates'),
  list: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/documents${query ? `?${query}` : ''}`)
  },
  upload: (file, fields) => {
    const formData = new FormData()
    formData.append('document', file)
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') formData.append(k, v)
    })
    return apiRequest('/documents', { method: 'POST', body: formData })
  },
  uploadVersion: (id, file, note = '') => {
    const formData = new FormData()
    formData.append('document', file)
    if (note) formData.append('note', note)
    return apiRequest(`/documents/${id}/version`, { method: 'POST', body: formData })
  },
  verify: (id, verificationStatus, verificationNote = '') =>
    apiRequest(`/documents/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verificationStatus, verificationNote }),
    }),
  sign: (id, signedByName = '') =>
    apiRequest(`/documents/${id}/sign`, {
      method: 'PATCH',
      body: JSON.stringify({ signedByName }),
    }),
  remove: (id) => apiRequest(`/documents/${id}`, { method: 'DELETE' }),
}

export const portalApi = {
  browseProperties: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/portal/properties${query ? `?${query}` : ''}`)
  },
  toggleFavourite: (propertyId) =>
    apiRequest(`/portal/favourites/${propertyId}`, { method: 'POST' }),
  submitInquiry: (payload) =>
    apiRequest('/portal/inquiries', { method: 'POST', body: JSON.stringify(payload) }),
  requestSiteVisit: (payload) =>
    apiRequest('/portal/site-visits', { method: 'POST', body: JSON.stringify(payload) }),
  getMyOverview: () => apiRequest('/portal/my-overview'),
  raiseTicket: (payload) =>
    apiRequest('/portal/tickets', { method: 'POST', body: JSON.stringify(payload) }),
}

export const aiApi = {
  getLeadInsights: (leadId) =>
    apiRequest(`/ai/lead-insights/${leadId}`, { method: 'POST' }),
  nlSearch: (query) =>
    apiRequest('/ai/nl-search', { method: 'POST', body: JSON.stringify({ query }) }),
  generateMessage: (payload) =>
    apiRequest('/ai/generate-message', { method: 'POST', body: JSON.stringify(payload) }),
  chat: (message) =>
    apiRequest('/ai/chat', { method: 'POST', body: JSON.stringify({ message }) }),
}

export const reportsApi = {
  getDashboard: () => apiRequest('/reports/dashboard'),
  getAnalytics: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined),
    )
    const query = new URLSearchParams(clean).toString()
    return apiRequest(`/reports/analytics${query ? `?${query}` : ''}`)
  },
  downloadCsv: async (type) => {
    const tokens = getStoredTokens()
    const res = await fetch(`${API_BASE_URL}/reports/export?type=${encodeURIComponent(type)}`, {
      headers: tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : {},
    })
    if (!res.ok) throw new Error('Failed to export report')
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `estateflow-${type}-report.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  },
}

export const subscriptionsApi = {
  listPlans: () => apiRequest('/subscriptions/plans', {}, { skipAuth: true }),
  savePlan: (payload) =>
    apiRequest('/subscriptions/plans', { method: 'POST', body: JSON.stringify(payload) }),
  getMySubscription: () => apiRequest('/subscriptions/my-subscription'),
  checkout: (payload) =>
    apiRequest('/subscriptions/checkout', { method: 'POST', body: JSON.stringify(payload) }),
  cancel: () => apiRequest('/subscriptions/cancel', { method: 'POST' }),
  listCoupons: () => apiRequest('/subscriptions/coupons'),
  createCoupon: (payload) =>
    apiRequest('/subscriptions/coupons', { method: 'POST', body: JSON.stringify(payload) }),
}
