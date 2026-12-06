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
import BusinessIcon from '@mui/icons-material/Business'
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import GroupIcon from '@mui/icons-material/Group'
import HandshakeIcon from '@mui/icons-material/Handshake'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import LaunchIcon from '@mui/icons-material/Launch'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import PaymentsIcon from '@mui/icons-material/Payments'
import PublicIcon from '@mui/icons-material/Public'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { bookingsApi, leadsApi, propertiesApi, reportsApi, resolveAssetUrl, superAdminApi } from '../api/client.js'
import {
  HeroWelcomeBanner,
  IndiaSalesMapCard,
  PromoUpgradeCard,
  SalesAnalyticsChartCard,
  SparklineKpiCard,
} from '../components/DashboardWidgets.jsx'
import { useAuth } from '../context/useAuth.js'

const ROLE_SUBTITLES = {
  super_admin: "Here's what's happening across your multi-tenant Real Estate SaaS platform today.",
  company_admin: "Here's what's happening with your real estate company today.",
  branch_manager: 'Branch operations, active capacity, and lead distribution summary.',
  sales_manager: 'Team pipeline, site visits, and conversion monitoring.',
  sales_executive: 'My leads, daily follow-ups, site visits, and closed deals.',
  accountant: 'Verified revenue, GST invoices, expenses, and net profit.',
  customer: 'Property search, saved favourites, site visits, and bookings.',
}

const KPI_PALETTES = [
  { color: '#f97316', bg: '#fff7ed', icon: <HomeWorkIcon /> },
  { color: '#2563eb', bg: '#eff6ff', icon: <GroupIcon /> },
  { color: '#059669', bg: '#ecfdf5', icon: <EventAvailableIcon /> },
  { color: '#7c3aed', bg: '#f5f3ff', icon: <PaymentsIcon /> },
]

const STATUS_CHIP_COLOR = {
  approved: 'success',
  pending: 'warning',
  suspended: 'default',
  rejected: 'error',
}

function SuperAdminExecutiveView({ user, saOverview, onEnterWorkspace, enteringId, actionError }) {
  const stats = saOverview.stats || {}
  const topCompanies = saOverview.topCompanies || []
  const openTickets = saOverview.openTickets || []
  const recentLogs = saOverview.recentLogs || []
  const monthlyAnalytics = saOverview.monthlyAnalytics || []
  const cityStats = saOverview.cityStats || []

  const verifiedPct =
    stats.totalCompanies > 0
      ? Math.round(((stats.verifiedCompaniesCount || 0) / stats.totalCompanies) * 100)
      : 0

  const maxCompanyActivity = Math.max(
    1,
    ...topCompanies.map((c) => (c.usage?.propertiesCount || 0) + (c.usage?.leadsCount || 0) + (c.usage?.bookingsCount || 0)),
  )

  return (
    <Stack spacing={2.75}>
      <HeroWelcomeBanner
        userName={user?.name}
        subtitle={ROLE_SUBTITLES.super_admin}
        growthLabel="Active Workspaces"
        growthValue={`${stats.approvedCompanies || 0} / ${stats.totalCompanies || 0}`}
        growthSub={`${verifiedPct}% document verified`}
      />

      {actionError && <Alert severity="error">{actionError}</Alert>}

      <Grid container spacing={2.25}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Total Properties"
            value={Number(stats.totalProperties || 0).toLocaleString('en-IN')}
            sub={`${stats.totalCompanies || 0} companies · ${stats.totalBranches || 0} offices`}
            icon={<HomeWorkIcon />}
            accentColor="#f97316"
            iconBg="#fff7ed"
            trendValues={monthlyAnalytics.map((m) => m.companies || 0)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Total Platform Leads"
            value={Number(stats.totalLeads || 0).toLocaleString('en-IN')}
            sub={`${stats.totalUsers || 0} registered CRM users`}
            icon={<GroupIcon />}
            accentColor="#2563eb"
            iconBg="#eff6ff"
            trendValues={monthlyAnalytics.map((m) => m.leads || 0)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Total Bookings"
            value={Number(stats.totalBookings || 0).toLocaleString('en-IN')}
            sub={`${stats.approvedCompanies || 0} active workspaces`}
            icon={<EventAvailableIcon />}
            accentColor="#059669"
            iconBg="#ecfdf5"
            trendValues={monthlyAnalytics.map((m) => m.bookings || 0)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SparklineKpiCard
            label="Monthly Recurring (MRR)"
            value={`₹${Number(stats.mrr || 0).toLocaleString('en-IN')}`}
            sub={`Collected: ₹${Number(stats.totalRevenue || 0).toLocaleString('en-IN')}`}
            icon={<PaymentsIcon />}
            accentColor="#7c3aed"
            iconBg="#f5f3ff"
            trendValues={monthlyAnalytics.map((m) => m.revenue || 0)}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.25}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <SalesAnalyticsChartCard
            title="SaaS Platform Analytics"
            series={monthlyAnalytics}
          />
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', mb: 1.75, gap: 1 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                    <BusinessIcon fontSize="small" />
                  </Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    Company Performance
                  </Typography>
                </Stack>
                <Button
                  component={RouterLink}
                  to="/super-admin/companies"
                  size="small"
                  sx={{ color: '#ea580c' }}
                >
                  View All
                </Button>
              </Stack>

              <Stack spacing={1.75} sx={{ flexGrow: 1 }}>
                {topCompanies.slice(0, 4).map((comp) => {
                  const totalActivity =
                    (comp.usage?.propertiesCount || 0) +
                    (comp.usage?.leadsCount || 0) +
                    (comp.usage?.bookingsCount || 0)
                  const activityScore = Math.round((totalActivity / maxCompanyActivity) * 100)
                  return (
                    <Stack key={comp._id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 40,
                          height: 40,
                          bgcolor: '#fff7ed',
                          color: '#ea580c',
                          fontWeight: 800,
                          fontSize: '0.95rem',
                          border: '1px solid #fed7aa',
                        }}
                      >
                        {comp.name?.[0] || 'C'}
                      </Avatar>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                            {comp.name}
                          </Typography>
                          <Typography variant="caption" sx={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            {comp.usage?.leadsCount || 0} leads · {comp.usage?.propertiesCount || 0} props
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={activityScore}
                          sx={{
                            mt: 0.65,
                            height: 6,
                            borderRadius: 99,
                            bgcolor: '#f1f5f9',
                            '& .MuiLinearProgress-bar': { bgcolor: '#f97316', borderRadius: 99 },
                          }}
                        />
                      </Box>
                      {comp.status === 'approved' && (
                        <Button
                          size="small"
                          variant="outlined"
                          disabled={enteringId === comp._id}
                          onClick={() => onEnterWorkspace(comp._id)}
                          sx={{ minWidth: 0, px: 1, fontSize: '0.72rem', whiteSpace: 'nowrap' }}
                        >
                          {enteringId === comp._id ? '...' : 'Enter'}
                        </Button>
                      )}
                    </Stack>
                  )
                })}
                {topCompanies.length === 0 && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    No registered companies yet.
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <IndiaSalesMapCard cityStats={cityStats} />
        </Grid>
      </Grid>

      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.75, gap: 1, flexWrap: 'wrap' }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                <VerifiedUserIcon fontSize="small" />
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  Tenant Workspaces (Direct Access)
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  Jump directly into any approved company workspace or inspect verification documents.
                </Typography>
              </Box>
            </Stack>
            <Button component={RouterLink} to="/super-admin/companies" size="small" sx={{ color: '#ea580c' }}>
              View All
            </Button>
          </Stack>

          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 200 }}>Company</TableCell>
                  <TableCell>Plan</TableCell>
                  <TableCell>Verification</TableCell>
                  <TableCell>Usage (Users / Props / Leads)</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Direct Access</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {topCompanies.slice(0, 6).map((comp) => (
                  <TableRow key={comp._id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {comp.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        {comp.email}{comp.city ? ` · ${comp.city}` : ''}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap', textTransform: 'capitalize' }}>
                      {(comp.subscriptionPlan || 'free_trial').replace('_', ' ')}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Chip
                        size="small"
                        color={comp.verification?.isVerified ? 'secondary' : 'default'}
                        variant="outlined"
                        label={comp.verification?.isVerified ? comp.verification.documentType : 'Pending'}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {comp.usage?.usersCount || 0} / {comp.usage?.propertiesCount || 0} / {comp.usage?.leadsCount || 0}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Chip size="small" label={comp.status} color={STATUS_CHIP_COLOR[comp.status] || 'default'} />
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {comp.status === 'approved' ? (
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<LaunchIcon sx={{ fontSize: 14 }} />}
                          disabled={enteringId === comp._id}
                          onClick={() => onEnterWorkspace(comp._id)}
                          sx={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)', whiteSpace: 'nowrap' }}
                        >
                          {enteringId === comp._id ? 'Opening...' : 'Manage Workspace'}
                        </Button>
                      ) : (
                        <Button component={RouterLink} to="/super-admin/companies" size="small" variant="outlined">
                          Review
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={2.25}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card variant="outlined" sx={{ height: '100%' }}>
            <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5, gap: 1 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                    <ConfirmationNumberIcon fontSize="small" />
                  </Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    Platform Activity & Tickets
                  </Typography>
                </Stack>
                <Button component={RouterLink} to="/super-admin/saas" size="small" sx={{ color: '#ea580c' }}>
                  View All
                </Button>
              </Stack>

              <Stack spacing={1.25} sx={{ flexGrow: 1, maxHeight: 270, overflowY: 'auto', pr: 0.5 }}>
                {openTickets.map((t) => (
                  <Stack key={t._id} direction="row" spacing={1.25} sx={{ alignItems: 'center', justifyContent: 'space-between', p: 1, borderRadius: 2, bgcolor: '#fff7ed' }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{t.subject}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                        {t.ticketCode} · {t.companyId?.name || 'Platform'}
                      </Typography>
                    </Box>
                    <Button component={RouterLink} to="/super-admin/saas" size="small" variant="outlined" sx={{ whiteSpace: 'nowrap' }}>
                      Resolve
                    </Button>
                  </Stack>
                ))}
                {recentLogs.slice(0, 5).map((log) => (
                  <Stack key={log._id} direction="row" spacing={1.25} sx={{ alignItems: 'center', justifyContent: 'space-between', py: 0.65, borderBottom: '1px solid #f1f5f9' }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                        {log.action.replace(/_/g, ' ')}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                        {log.companyId?.name || log.module} · {new Date(log.createdAt).toLocaleTimeString()}
                      </Typography>
                    </Box>
                    <Chip size="small" label={log.module} variant="outlined" />
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <PromoUpgradeCard
            badge="Super Admin · Full Access"
            title="Take Your SaaS Platform Further"
            subtitle="Directly enter any company workspace, audit permissions, or customize subscription plans."
            ctaLabel="Manage Companies"
            ctaTo="/super-admin/companies"
          />
        </Grid>
      </Grid>
    </Stack>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user, company, hasPermission, enterCompanyWorkspace } = useAuth()
  const [roleDash, setRoleDash] = useState(null)
  const [saOverview, setSaOverview] = useState(null)
  const [recentProperties, setRecentProperties] = useState([])
  const [recentLeads, setRecentLeads] = useState([])
  const [recentBookings, setRecentBookings] = useState([])
  const [enteringId, setEnteringId] = useState('')
  const [actionError, setActionError] = useState('')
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
        if (hasPermission('leads', 'view')) {
          leadsApi
            .list()
            .then((list) => active && setRecentLeads(list.slice(0, 5)))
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

  const handleEnterWorkspace = async (companyId) => {
    setActionError('')
    setEnteringId(companyId)
    try {
      await enterCompanyWorkspace(companyId)
      navigate('/')
    } catch (err) {
      setActionError(err.message)
    } finally {
      setEnteringId('')
    }
  }

  if (user?.role === 'super_admin' && saOverview) {
    return (
      <SuperAdminExecutiveView
        user={user}
        saOverview={saOverview}
        onEnterWorkspace={handleEnterWorkspace}
        enteringId={enteringId}
        actionError={actionError}
      />
    )
  }

  const kpiCards = (roleDash?.kpis || []).slice(0, 4).map((k) => ({
    label: k.label,
    value: k.isCurrency ? `₹${Number(k.value || 0).toLocaleString('en-IN')}` : k.value,
  }))

  const branchCapacity = roleDash?.charts?.branchCapacity || []
  const monthlyAnalytics = roleDash?.charts?.monthlyAnalytics || []
  const cityStats = roleDash?.charts?.cityStats || []
  const leadSeries = monthlyAnalytics.map((m) => m.leads || 0)
  const revSeries = monthlyAnalytics.map((m) => m.revenue || 0)

  return (
    <Stack spacing={2.75}>
      <HeroWelcomeBanner
        userName={user?.name}
        subtitle={`${ROLE_SUBTITLES[user?.role] || 'EstateFlow CRM Workspace'}${company ? ` · ${company.name}` : ''}`}
        growthLabel="Active Deals"
        growthValue={`${recentBookings.length} Bookings`}
        growthSub={`${recentLeads.length} recent leads`}
      />

      {error && <Alert severity="warning">{error}</Alert>}

      {kpiCards.length > 0 && (
        <Grid container spacing={2.25}>
          {kpiCards.map((card, idx) => {
            const palette = KPI_PALETTES[idx % KPI_PALETTES.length]
            return (
              <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={card.label}>
                <SparklineKpiCard
                  label={card.label}
                  value={card.value}
                  sub="Live workspace metric"
                  icon={palette.icon}
                  accentColor={palette.color}
                  iconBg={palette.bg}
                  trendValues={idx === 3 ? revSeries : leadSeries}
                />
              </Grid>
            )
          })}
        </Grid>
      )}

      {user?.role !== 'customer' && (
        <>
          <Grid container spacing={2.25}>
            <Grid size={{ xs: 12, lg: 4 }}>
              <SalesAnalyticsChartCard
                title="Sales Analytics"
                series={monthlyAnalytics}
              />
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', mb: 1.75, gap: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                        <LocationOnIcon fontSize="small" />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Branch Performance
                      </Typography>
                    </Stack>
                    <Button component={RouterLink} to="/branches" size="small" sx={{ color: '#ea580c' }}>
                      View All
                    </Button>
                  </Stack>

                  <Stack spacing={1.75} sx={{ flexGrow: 1 }}>
                    {branchCapacity.slice(0, 4).map((b) => {
                      const pct = Math.min(100, Math.round(((b.currentActiveLeadCount || 0) / Math.max(1, b.maxLeadCapacity)) * 100))
                      return (
                        <Stack key={b._id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                          <Avatar variant="rounded" sx={{ width: 38, height: 38, bgcolor: '#fff7ed', color: '#ea580c', fontWeight: 700, fontSize: '0.85rem' }}>
                            {b.city?.[0] || b.name?.[0] || 'B'}
                          </Avatar>
                          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{b.name}</Typography>
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>{b.currentActiveLeadCount}/{b.maxLeadCapacity}</Typography>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              value={pct}
                              sx={{
                                mt: 0.6,
                                height: 6,
                                borderRadius: 99,
                                bgcolor: '#f1f5f9',
                                '& .MuiLinearProgress-bar': { bgcolor: '#f97316', borderRadius: 99 },
                              }}
                            />
                          </Box>
                        </Stack>
                      )
                    })}
                    {branchCapacity.length === 0 && (
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        Add branches to view live branch lead performance.
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
              <IndiaSalesMapCard cityStats={cityStats} />
            </Grid>
          </Grid>

          <Grid container spacing={2.25}>
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', mb: 1.5, gap: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                        <LeaderboardIcon fontSize="small" />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Recent Leads & Bookings
                      </Typography>
                    </Stack>
                    <Button component={RouterLink} to="/leads" size="small" sx={{ color: '#ea580c' }}>
                      View All
                    </Button>
                  </Stack>
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small" sx={{ '& td, & th': { px: 1 } }}>
                      <TableHead>
                        <TableRow>
                          <TableCell>Client</TableCell>
                          <TableCell>Location</TableCell>
                          <TableCell align="right">Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {recentLeads.map((l) => (
                          <TableRow key={l._id} hover>
                            <TableCell sx={{ maxWidth: 170 }}>
                              <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{l.name}</Typography>
                              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                                {l.interestedProperty?.title || l.preferredLocation || l.leadCode}
                              </Typography>
                            </TableCell>
                            <TableCell sx={{ maxWidth: 110 }}>
                              <Typography variant="body2" noWrap>
                                {l.preferredCity || l.preferredLocation || '—'}
                              </Typography>
                            </TableCell>
                            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                              <Chip
                                size="small"
                                label={l.status}
                                color={l.priority === 'Hot' ? 'error' : 'primary'}
                                variant="outlined"
                                sx={{ fontWeight: 600 }}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                        {recentLeads.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
                              <Typography variant="body2" sx={{ color: 'text.secondary' }}>No recent leads yet.</Typography>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6, lg: 4 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', mb: 1.5, gap: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                        <HandshakeIcon fontSize="small" />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Featured Properties
                      </Typography>
                    </Stack>
                    <Button component={RouterLink} to="/properties" size="small" sx={{ color: '#ea580c' }}>
                      Browse
                    </Button>
                  </Stack>
                  <Stack spacing={1.25}>
                    {recentProperties.map((p) => (
                      <Stack key={p._id} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Avatar variant="rounded" src={resolveAssetUrl(p.images?.[0]) || undefined} sx={{ width: 42, height: 42, bgcolor: '#fff7ed', color: '#ea580c' }}>
                          <ApartmentIcon fontSize="small" />
                        </Avatar>
                        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{p.title}</Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                            {p.location} {p.city ? `· ${p.city}` : ''}
                          </Typography>
                        </Box>
                        <Chip
                          size="small"
                          label={`₹${Number(p.price).toLocaleString('en-IN')}`}
                          variant="outlined"
                          sx={{
                            flexShrink: 0,
                            fontWeight: 700,
                            color: '#ea580c',
                            bgcolor: '#fff7ed',
                            borderColor: '#fed7aa',
                          }}
                        />
                      </Stack>
                    ))}
                    {recentProperties.length === 0 && (
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>No properties listed yet.</Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6, lg: 3 }}>
              <PromoUpgradeCard
                badge={`${(company?.subscriptionPlan || 'free_trial').replace('_', ' ').toUpperCase()} Active`}
                title="Take Your Business to the Next Level"
                subtitle="Unlock AI sales assistant, multi-branch geo routing & customer self-service portal."
                ctaLabel="Explore AI & Plans"
                ctaTo="/ai-assistant"
              />
            </Grid>
          </Grid>
        </>
      )}

      {user?.role === 'customer' && (
        <Grid container spacing={2.25}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2.5, sm: 3 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 2.5 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>Customer Self-Service Portal</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      Explore verified properties, schedule site visits, track bookings & raise support tickets.
                    </Typography>
                  </Box>
                  <Button
                    component={RouterLink}
                    to="/portal"
                    variant="contained"
                    startIcon={<PublicIcon />}
                    sx={{
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                      background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    }}
                  >
                    Open Property Marketplace
                  </Button>
                </Stack>

                <Grid container spacing={1.5}>
                  {[
                    { title: 'Verified Inventory', desc: 'Browse villas, flats, plots & commercial listings', to: '/portal' },
                    { title: 'My Profile & Preferences', desc: 'Update your phone, city, and preferred property type', to: '/profile' },
                  ].map((item) => (
                    <Grid size={{ xs: 12, sm: 6 }} key={item.title}>
                      <Box
                        component={RouterLink}
                        to={item.to}
                        sx={{
                          display: 'block',
                          textDecoration: 'none',
                          color: 'inherit',
                          p: 2,
                          borderRadius: 2.5,
                          bgcolor: '#f8fafc',
                          border: '1px solid #edf0f5',
                          '&:hover': { borderColor: '#fdba74', bgcolor: '#fffaf5' },
                        }}
                      >
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#0f172a' }}>
                          {item.title}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.35 }}>
                          {item.desc}
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <PromoUpgradeCard
              badge="Verified Buyer Access"
              title="Discover Your Next Dream Property"
              subtitle="Save your favourite listings, book guided visits, and access GST booking receipts."
              ctaLabel="Browse Properties"
              ctaTo="/portal"
            />
          </Grid>
        </Grid>
      )}
    </Stack>
  )
}
