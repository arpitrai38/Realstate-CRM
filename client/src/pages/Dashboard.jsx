import { useEffect, useState } from 'react'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import ApartmentIcon from '@mui/icons-material/Apartment'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import HandshakeIcon from '@mui/icons-material/Handshake'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import PaymentsIcon from '@mui/icons-material/Payments'
import { Link as RouterLink } from 'react-router-dom'
import { bookingsApi, propertiesApi, reportsApi, superAdminApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const ROLE_SUBTITLES = {
  super_admin: 'SaaS platform, companies, MRR/ARR, and subscription control.',
  company_admin: 'Multi-branch real estate operations, smart routing & revenue.',
  branch_manager: 'Branch operations, active capacity, and lead distribution.',
  sales_manager: 'Team pipeline, site visits, and conversion monitoring.',
  sales_executive: 'My leads, daily follow-ups, site visits, and closed deals.',
  accountant: 'Verified revenue, GST invoices, expenses, and net profit.',
  customer: 'Property search, saved favourites, site visits, and bookings.',
}

const KPI_THEMES = [
  { bg: 'linear-gradient(135deg, #4f46e5 0%, #2563eb 100%)', icon: <ApartmentIcon /> },
  { bg: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', icon: <LeaderboardIcon /> },
  { bg: 'linear-gradient(135deg, #0284c7 0%, #0ea5e9 100%)', icon: <HandshakeIcon /> },
  { bg: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)', icon: <PaymentsIcon /> },
]

const DONUT_COLORS = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4']

function PipelineAreaSvg({ stages }) {
  const data = stages.length > 0 ? stages : [{ label: 'New', count: 0 }, { label: 'Qualified', count: 0 }, { label: 'Visit', count: 0 }, { label: 'Booking', count: 0 }]
  const maxVal = Math.max(4, ...data.map((d) => d.count))
  const width = 460
  const height = 160
  const padX = 24
  const padY = 20

  const points = data.map((d, idx) => {
    const x = data.length === 1 ? width / 2 : padX + (idx * (width - padX * 2)) / (data.length - 1)
    const y = height - padY - (d.count / maxVal) * (height - padY * 2)
    return { x, y, ...d }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${width} ${height + 24}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="pipelineAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#pipelineAreaFill)" />
        <path d={linePath} fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p) => (
          <g key={p.label}>
            <circle cx={p.x} cy={p.y} r="5" fill="#ffffff" stroke="#059669" strokeWidth="3" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">
              {p.count}
            </text>
            <text x={p.x} y={height + 14} textAnchor="middle" fontSize="10" fill="#64748b">
              {p.label.slice(0, 9)}
            </text>
          </g>
        ))}
      </svg>
    </Box>
  )
}

function DonutDistributionSvg({ items }) {
  const total = items.reduce((s, i) => s + i.count, 0)
  const radius = 52
  const circumference = 2 * Math.PI * radius
  let cumulative = 0

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} alignItems="center">
      <Box sx={{ position: 'relative', width: 140, height: 140, flexShrink: 0 }}>
        <svg viewBox="0 0 140 140" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="16" />
          {total > 0 &&
            items.map((item, idx) => {
              const frac = item.count / total
              const dash = frac * circumference
              const offset = -cumulative * circumference
              cumulative += frac
              return (
                <circle
                  key={item.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                  strokeWidth="16"
                  strokeDasharray={`${dash} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                />
              )
            })}
        </svg>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
          }}
        >
          <Box>
            <Typography variant="h5" fontWeight={800} lineHeight={1}>
              {total}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Total Leads
            </Typography>
          </Box>
        </Box>
      </Box>

      <Stack spacing={1} sx={{ flexGrow: 1, width: '100%' }}>
        {items.map((item, idx) => (
          <Stack key={item.label} direction="row" justifyContent="space-between" alignItems="center">
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  bgcolor: DONUT_COLORS[idx % DONUT_COLORS.length],
                }}
              />
              <Typography variant="body2">{item.label}</Typography>
            </Stack>
            <Typography variant="body2" fontWeight={700}>
              {item.count} ({total > 0 ? Math.round((item.count / total) * 100) : 0}%)
            </Typography>
          </Stack>
        ))}
        {items.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Add leads to see source distribution.
          </Typography>
        )}
      </Stack>
    </Stack>
  )
}

export default function Dashboard() {
  const { user, company, hasPermission } = useAuth()
  const [roleDash, setRoleDash] = useState(null)
  const [saOverview, setSaOverview] = useState(null)
  const [recentProperties, setRecentProperties] = useState([])
  const [recentBookings, setRecentBookings] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    if (user?.role === 'super_admin') {
      superAdminApi
        .getOverview()
        .then((data) => active && setSaOverview(data))
        .catch((err) => active && setError(err.message))
    } else {
      reportsApi
        .getDashboard()
        .then((data) => active && setRoleDash(data))
        .catch((err) => active && setError(err.message))

      if (user?.role !== 'customer') {
        if (hasPermission('properties', 'view')) {
          propertiesApi
            .list()
            .then((list) => active && setRecentProperties(list.slice(0, 4)))
            .catch(() => {})
        }
        if (hasPermission('bookings', 'view')) {
          bookingsApi
            .list()
            .then((list) => active && setRecentBookings(list.slice(0, 5)))
            .catch(() => {})
        }
      }
    }

    return () => {
      active = false
    }
  }, [user?.role, hasPermission])

  const kpiCards =
    user?.role === 'super_admin' && saOverview
      ? [
          { label: 'Total Companies', value: saOverview.stats.totalCompanies },
          { label: 'Pending Approvals', value: saOverview.stats.pendingCompanies },
          { label: 'Registered Users', value: saOverview.stats.totalUsers },
          { label: 'Platform MRR', value: `₹${saOverview.stats.mrr.toLocaleString('en-IN')}` },
        ]
      : (roleDash?.kpis || []).slice(0, 4).map((k) => ({
          label: k.label,
          value: k.isCurrency ? `₹${Number(k.value || 0).toLocaleString('en-IN')}` : k.value,
        }))

  const leadStages = roleDash?.charts?.leadStages || []
  const leadSources = roleDash?.charts?.leadSources || []
  const branchCapacity = roleDash?.charts?.branchCapacity || []

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2}>
        <Box>
          <Typography variant="h4" fontWeight={800}>
            Welcome back, {user?.name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {ROLE_SUBTITLES[user?.role] || 'EstateFlow CRM Workspace'}
            {company ? ` · ${company.name}` : ''}
          </Typography>
        </Box>
        {user?.role !== 'super_admin' && user?.role !== 'customer' && (
          <Stack direction="row" spacing={1.5}>
            <Button component={RouterLink} to="/ai-assistant" variant="outlined" startIcon={<AutoAwesomeIcon />}>
              AI Assistant
            </Button>
            <Button component={RouterLink} to="/leads" variant="contained">
              Open Pipeline
            </Button>
          </Stack>
        )}
        {user?.role === 'customer' && (
          <Button component={RouterLink} to="/portal" variant="contained">
            Browse Properties
          </Button>
        )}
      </Stack>

      {error && <Alert severity="warning">{error}</Alert>}

      <Grid container spacing={2.5}>
        {kpiCards.map((card, idx) => {
          const themeCfg = KPI_THEMES[idx % KPI_THEMES.length]
          return (
            <Grid size={{ xs: 12, sm: 6, md: 3 }} key={card.label}>
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: 3.5,
                  background: themeCfg.bg,
                  color: 'white',
                  boxShadow: '0 10px 22px rgba(15, 23, 42, 0.10)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ opacity: 0.9, fontWeight: 600 }}>
                    {card.label}
                  </Typography>
                  <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5 }}>
                    {card.value}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 46,
                    height: 46,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.2)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {themeCfg.icon}
                </Box>
              </Box>
            </Grid>
          )
        })}
      </Grid>

      {roleDash?.charts && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>
                      Quick Pipeline Analytics
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Live lead distribution across stages
                    </Typography>
                  </Box>
                  <Chip size="small" color="secondary" label="Live Data" />
                </Stack>
                <PipelineAreaSvg stages={leadStages} />
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h6" fontWeight={700} gutterBottom>
                  Lead Source Distribution
                </Typography>
                <DonutDistributionSvg items={leadSources} />
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {user?.role !== 'super_admin' && user?.role !== 'customer' && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                  <Typography variant="h6" fontWeight={700}>
                    Recent Bookings & Deals
                  </Typography>
                  <Button component={RouterLink} to="/bookings" size="small">
                    View All
                  </Button>
                </Stack>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Booking</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Payable</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentBookings.map((b) => (
                      <TableRow key={b._id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600}>{b.bookingCode}</Typography>
                          <Typography variant="caption" color="text.secondary">{b.propertyId?.title}</Typography>
                        </TableCell>
                        <TableCell>{b.customerId?.name || '—'}</TableCell>
                        <TableCell>₹{Number(b.finalPayableAmount || 0).toLocaleString('en-IN')}</TableCell>
                        <TableCell>
                          <Chip size="small" label={b.status} color={b.status === 'Closed' ? 'success' : 'primary'} />
                        </TableCell>
                      </TableRow>
                    ))}
                    {recentBookings.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                          <Typography variant="body2" color="text.secondary">No bookings recorded yet.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack spacing={2.5}>
              <Card variant="outlined">
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                    <Typography variant="h6" fontWeight={700}>
                      Featured & Latest Properties
                    </Typography>
                    <Button component={RouterLink} to="/properties" size="small">
                      Browse
                    </Button>
                  </Stack>
                  <Stack spacing={1.25}>
                    {recentProperties.map((p) => (
                      <Stack key={p._id} direction="row" spacing={1.5} alignItems="center">
                        <Avatar variant="rounded" src={p.images?.[0] || undefined} sx={{ width: 44, height: 44, bgcolor: 'primary.light', color: 'primary.main' }}>
                          <ApartmentIcon fontSize="small" />
                        </Avatar>
                        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                          <Typography variant="body2" fontWeight={700} noWrap>{p.title}</Typography>
                          <Typography variant="caption" color="text.secondary" noWrap display="block">
                            {p.location} {p.city ? `· ${p.city}` : ''}
                          </Typography>
                        </Box>
                        <Chip size="small" label={`₹${Number(p.price).toLocaleString('en-IN')}`} variant="outlined" />
                      </Stack>
                    ))}
                    {recentProperties.length === 0 && (
                      <Typography variant="body2" color="text.secondary">No properties listed yet.</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              {branchCapacity.length > 0 && (
                <Card variant="outlined">
                  <CardContent>
                    <Typography variant="h6" fontWeight={700} gutterBottom>
                      Branch Lead Capacity
                    </Typography>
                    <Stack spacing={1.25}>
                      {branchCapacity.map((b) => (
                        <Box key={b._id}>
                          <Stack direction="row" justifyContent="space-between" mb={0.4}>
                            <Typography variant="caption" fontWeight={600}>{b.name} ({b.city})</Typography>
                            <Typography variant="caption">{b.currentActiveLeadCount}/{b.maxLeadCapacity}</Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={Math.min(100, Math.round(((b.currentActiveLeadCount || 0) / Math.max(1, b.maxLeadCapacity)) * 100))}
                          />
                        </Box>
                      ))}
                    </Stack>
                  </CardContent>
                </Card>
              )}
            </Stack>
          </Grid>
        </Grid>
      )}

      {user?.role === 'super_admin' && saOverview?.stats?.pendingCompanies > 0 && (
        <Alert
          severity="info"
          action={
            <Button component={RouterLink} to="/super-admin/companies" color="inherit" size="small">
              Review Now
            </Button>
          }
        >
          {saOverview.stats.pendingCompanies} company registration(s) waiting for approval.
        </Alert>
      )}

      {user?.role === 'super_admin' && saOverview?.recentLogs?.length > 0 && (
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              Recent Platform Activity Logs
            </Typography>
            <Stack spacing={1}>
              {saOverview.recentLogs.map((log) => (
                <Stack
                  key={log._id}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip size="small" label={log.action} />
                    <Typography variant="body2">{log.module}</Typography>
                  </Stack>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(log.createdAt).toLocaleString()}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}
    </Stack>
  )
}
