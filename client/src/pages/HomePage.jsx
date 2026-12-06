import { useEffect, useState } from 'react'
import {
  AppBar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Grid,
  LinearProgress,
  Stack,
  Switch,
  Toolbar,
  Typography,
} from '@mui/material'
import AltRouteIcon from '@mui/icons-material/AltRoute'
import ApartmentIcon from '@mui/icons-material/Apartment'
import BusinessIcon from '@mui/icons-material/Business'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import SecurityIcon from '@mui/icons-material/Security'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import StorefrontIcon from '@mui/icons-material/Storefront'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import { Link as RouterLink } from 'react-router-dom'
import { authApi, subscriptionsApi } from '../api/client.js'
import { SparklineKpiCard } from '../components/DashboardWidgets.jsx'

const CORE_FEATURES = [
  {
    icon: <AltRouteIcon sx={{ color: '#ea580c' }} />,
    bg: '#fff7ed',
    title: 'Smart Geo Lead Routing',
    desc: 'Captures customer GPS or PIN coordinates, checks branch working hours, holidays & lead capacity, and notifies only the matched branch.',
  },
  {
    icon: <HomeWorkIcon sx={{ color: '#2563eb' }} />,
    bg: '#eff6ff',
    title: 'Property Inventory Suite',
    desc: 'Manage residential, commercial & industrial listings with carpet/super built-up specs, floor plans, price history, map view & comparison.',
  },
  {
    icon: <LeaderboardIcon sx={{ color: '#059669' }} />,
    bg: '#ecfdf5',
    title: '8-Stage Sales Pipeline',
    desc: 'Track every lead from New Inquiry to Closed Won with Kanban boards, duplicate detection, CSV import, recurring tasks & site visit check-ins.',
  },
  {
    icon: <ReceiptLongIcon sx={{ color: '#7c3aed' }} />,
    bg: '#f5f3ff',
    title: 'Bookings, GST & Commissions',
    desc: 'Reserve property inventory, manage negotiations, generate GST invoices & customer ledgers, calculate EMI, and approve executive commissions.',
  },
  {
    icon: <SmartToyIcon sx={{ color: '#ea580c' }} />,
    bg: '#fff7ed',
    title: 'AI Sales Assistant',
    desc: 'Built-in lead scoring, property matching, natural language property search, sales message drafts, and call transcript summaries.',
  },
  {
    icon: <SecurityIcon sx={{ color: '#2563eb' }} />,
    bg: '#eff6ff',
    title: 'Multi-Tenant SaaS & RBAC',
    desc: 'Strict company-wise & branch-level isolation, custom editable role permissions, 2FA, audit trails, and integrated Customer Portal.',
  },
]

const ROLE_PILLS = [
  'Super Admin',
  'Company Admin',
  'Branch Manager',
  'Sales Manager',
  'Sales Executive',
  'Accountant',
  'Custom Roles',
  'Customer Portal',
]

const INDIA_HUBS = [
  { name: 'Delhi', x: 108, y: 82 },
  { name: 'Noida', x: 118, y: 88 },
  { name: 'Lucknow', x: 142, y: 96 },
  { name: 'Mumbai', x: 64, y: 168 },
  { name: 'Bengaluru', x: 104, y: 214 },
]

function formatPipelineShort(value) {
  const num = Number(value) || 0
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  return `₹${num.toLocaleString('en-IN')}`
}

export default function HomePage() {
  const [plans, setPlans] = useState([])
  const [publicStats, setPublicStats] = useState({
    companiesCount: 0,
    branchesCount: 0,
    propertiesCount: 0,
    leadsCount: 0,
    pipelineValue: 0,
  })
  const [yearly, setYearly] = useState(false)

  useEffect(() => {
    subscriptionsApi
      .listPlans()
      .then((list) => {
        if (Array.isArray(list)) setPlans(list)
      })
      .catch(() => {})
    authApi
      .getPublicStats()
      .then((data) => {
        if (data) setPublicStats(data)
      })
      .catch(() => {})
  }, [])

  const sparkBase = [
    Math.max(1, Math.round((publicStats.propertiesCount || 2) * 0.4)),
    Math.max(1, Math.round((publicStats.propertiesCount || 2) * 0.6)),
    Math.max(2, Math.round((publicStats.propertiesCount || 2) * 0.75)),
    Math.max(2, Math.round((publicStats.propertiesCount || 2) * 0.9)),
    Math.max(3, publicStats.propertiesCount || 3),
  ]

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7fb', color: '#0f172a' }}>
      {/* Executive Glass Header matching AppShell */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #edf0f5',
          color: '#0f172a',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', py: 0.75, minHeight: { xs: 62, sm: 68 } }}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
                  color: '#ffffff',
                  boxShadow: '0 6px 14px rgba(249, 115, 22, 0.28)',
                }}
              >
                <ApartmentIcon fontSize="small" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.15, color: '#0f172a' }}>
                  EstateFlow
                </Typography>
                <Typography variant="caption" sx={{ color: '#ea580c', fontWeight: 600, fontSize: '0.68rem', display: { xs: 'none', sm: 'block' } }}>
                  Dream · Buy · Grow
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', display: { xs: 'none', md: 'flex' } }}>
              <Button color="inherit" href="#features" sx={{ fontWeight: 600 }}>Features</Button>
              <Button color="inherit" href="#routing" sx={{ fontWeight: 600 }}>Smart Routing</Button>
              <Button color="inherit" href="#pricing" sx={{ fontWeight: 600 }}>Pricing</Button>
            </Stack>

            <Stack direction="row" spacing={{ xs: 0.75, sm: 1.25 }} sx={{ alignItems: 'center' }}>
              <Button
                component={RouterLink}
                to="/login"
                variant="outlined"
                sx={{ px: { xs: 1.5, sm: 2 }, borderRadius: 99, borderColor: '#cbd5e1', color: '#0f172a' }}
              >
                Sign In
              </Button>
              <Button
                component={RouterLink}
                to="/register-company"
                variant="contained"
                sx={{
                  px: { xs: 1.75, sm: 2.25 },
                  borderRadius: 99,
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                  boxShadow: '0 6px 16px rgba(249, 115, 22, 0.28)',
                }}
              >
                Start Free
              </Button>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Main Dashboard-Styled Executive Showcase */}
      <Container maxWidth="lg" sx={{ py: { xs: 2.5, md: 4.5 } }}>
        <Stack spacing={{ xs: 2.5, md: 3 }}>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              display: { xs: 'flex', md: 'none' },
              overflowX: 'auto',
              pb: 0.25,
            }}
          >
            <Button size="small" variant="outlined" href="#features" sx={{ borderRadius: 99, flexShrink: 0, borderColor: '#e2e8f0', color: '#0f172a', bgcolor: '#ffffff' }}>
              Features
            </Button>
            <Button size="small" variant="outlined" href="#routing" sx={{ borderRadius: 99, flexShrink: 0, borderColor: '#e2e8f0', color: '#0f172a', bgcolor: '#ffffff' }}>
              Smart Routing
            </Button>
            <Button size="small" variant="outlined" href="#pricing" sx={{ borderRadius: 99, flexShrink: 0, borderColor: '#e2e8f0', color: '#0f172a', bgcolor: '#ffffff' }}>
              Pricing
            </Button>
            <Button size="small" variant="outlined" component={RouterLink} to="/register-customer" sx={{ borderRadius: 99, flexShrink: 0, borderColor: '#fed7aa', color: '#ea580c', bgcolor: '#fff7ed' }}>
              Customer Portal
            </Button>
          </Stack>
          {/* Hero Villa Welcome Banner matching Dashboard HeroWelcomeBanner */}
          <Box
            sx={{
              position: 'relative',
              borderRadius: 4,
              overflow: 'hidden',
              border: '1px solid #e8ecf3',
              bgcolor: '#f8fafc',
              backgroundImage: 'url(/images/hero-villa.jpg)',
              backgroundSize: 'cover',
              backgroundPosition: 'right center',
              minHeight: { xs: 280, md: 310 },
              display: 'flex',
              alignItems: 'center',
              boxShadow: '0 10px 32px rgba(15, 23, 42, 0.06)',
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background: {
                  xs: 'linear-gradient(180deg, rgba(248,250,255,0.96) 0%, rgba(248,250,255,0.9) 62%, rgba(15,23,42,0.58) 100%)',
                  md: 'linear-gradient(90deg, rgba(248,250,255,0.98) 0%, rgba(248,250,255,0.94) 48%, rgba(248,250,255,0.28) 76%, rgba(15,23,42,0.35) 100%)',
                },
              }}
            />

            <Stack
              direction={{ xs: 'column', md: 'row' }}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', md: 'center' },
                gap: 3,
                position: 'relative',
                zIndex: 1,
                width: '100%',
                p: { xs: 2.75, sm: 4 },
              }}
            >
              <Box sx={{ maxWidth: 590 }}>
                <Chip
                  icon={<ApartmentIcon sx={{ color: '#ea580c !important' }} />}
                  label="Multi-Branch Real Estate SaaS CRM"
                  size="small"
                  sx={{
                    mb: 1.75,
                    bgcolor: '#fff7ed',
                    color: '#ea580c',
                    border: '1px solid #fed7aa',
                    fontWeight: 700,
                  }}
                />
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 800,
                    color: '#0f172a',
                    fontSize: { xs: '1.75rem', sm: '2.35rem', md: '2.65rem' },
                    lineHeight: 1.15,
                    letterSpacing: '-0.02em',
                  }}
                >
                  From Property Listing to{' '}
                  <Box component="span" sx={{ color: '#ea580c' }}>
                    Smart Geo-Routed
                  </Box>{' '}
                  Closed Deals.
                </Typography>
                <Typography variant="body1" sx={{ color: '#475569', mt: 1.25, fontWeight: 500, lineHeight: 1.55 }}>
                  Run multi-city branches, 8-stage Kanban lead pipelines, site visit GPS check-ins, GST invoices, executive commissions, custom RBAC roles, and a dedicated Customer Portal from one premium workspace.
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 2.5, width: { xs: '100%', sm: 'auto' } }}>
                  <Button
                    component={RouterLink}
                    to="/register-company"
                    variant="contained"
                    size="large"
                    sx={{
                      width: { xs: '100%', sm: 'auto' },
                      px: 3,
                      borderRadius: 2.5,
                      background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                      boxShadow: '0 8px 20px rgba(249, 115, 22, 0.30)',
                    }}
                  >
                    Register Your Company
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/register-customer"
                    variant="outlined"
                    size="large"
                    sx={{
                      width: { xs: '100%', sm: 'auto' },
                      px: 2.75,
                      borderRadius: 2.5,
                      bgcolor: 'rgba(255,255,255,0.92)',
                      borderColor: '#cbd5e1',
                      color: '#0f172a',
                    }}
                  >
                    Customer Portal Sign Up
                  </Button>
                </Stack>
              </Box>

              {/* Right Dark Glass Metric Pill matching Dashboard Hero Banner */}
              <Box
                sx={{
                  bgcolor: 'rgba(15, 23, 42, 0.88)',
                  backdropFilter: 'blur(12px)',
                  color: '#ffffff',
                  borderRadius: 3.5,
                  px: 2.75,
                  py: 2.25,
                  minWidth: { xs: '100%', sm: 245 },
                  maxWidth: { xs: '100%', sm: 280 },
                  border: '1px solid rgba(255,255,255,0.16)',
                  boxShadow: '0 14px 32px rgba(15, 23, 42, 0.28)',
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                  <VerifiedUserIcon sx={{ color: '#fb923c', fontSize: 18 }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)', fontWeight: 700 }}>
                    Live Inventory Pipeline
                  </Typography>
                </Stack>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                      {formatPipelineShort(publicStats.pipelineValue)}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#34d399', fontWeight: 700, display: 'block', mt: 0.5 }}>
                      {publicStats.companiesCount} active companies · Live DB
                    </Typography>
                  </Box>
                  <Box sx={{ width: 42, height: 34, display: 'grid', placeItems: 'center', borderRadius: 1.5, bgcolor: 'rgba(16,185,129,0.18)', color: '#34d399' }}>
                    <TrendingUpIcon fontSize="small" />
                  </Box>
                </Stack>
              </Box>
            </Stack>
          </Box>

          {/* 4-Card Live Platform KPI Row matching Dashboard SparklineKpiCard */}
          <Grid container spacing={2.25}>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <SparklineKpiCard
                label="Listed Properties"
                value={Number(publicStats.propertiesCount || 0).toLocaleString('en-IN')}
                sub="Verified inventory"
                icon={<HomeWorkIcon />}
                accentColor="#f97316"
                iconBg="#fff7ed"
                trendValues={sparkBase}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <SparklineKpiCard
                label="Tracked Leads"
                value={Number(publicStats.leadsCount || 0).toLocaleString('en-IN')}
                sub="8-stage pipeline"
                icon={<LeaderboardIcon />}
                accentColor="#2563eb"
                iconBg="#eff6ff"
                trendValues={sparkBase.map((n, i) => n + i)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <SparklineKpiCard
                label="Active Branches"
                value={Number(publicStats.branchesCount || 0).toLocaleString('en-IN')}
                sub="Geo-routing ready"
                icon={<StorefrontIcon />}
                accentColor="#10b981"
                iconBg="#ecfdf5"
                trendValues={[1, 1, 2, Math.max(2, publicStats.branchesCount || 2)]}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <SparklineKpiCard
                label="Tenant Companies"
                value={Number(publicStats.companiesCount || 0).toLocaleString('en-IN')}
                sub="Isolated workspaces"
                icon={<BusinessIcon />}
                accentColor="#8b5cf6"
                iconBg="#f5f3ff"
                trendValues={[1, 1, 2, Math.max(2, publicStats.companiesCount || 2)]}
              />
            </Grid>
          </Grid>

          {/* 3-Card Row mirroring Dashboard Middle Row: Geo Routing Steps, India Map, Promo Card */}
          <Grid container spacing={2.25} id="routing">
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent sx={{ p: { xs: 2.25, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                      <AltRouteIcon fontSize="small" />
                    </Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      Smart Geo-Lead Routing
                    </Typography>
                  </Stack>

                  <Stack spacing={1.5}>
                    {[
                      ['01 · GPS / PIN Capture', 'Resolves live customer coordinates or geocodes city & PIN automatically.', 100],
                      ['02 · Branch Eligibility', 'Scores active same-company offices by distance, working hours & open capacity.', 85],
                      ['03 · Instant Assignment', 'Assigns lowest-workload executive & sends real-time Socket.IO notification.', 95],
                    ].map(([step, text, pct]) => (
                      <Box key={step} sx={{ p: 1.25, borderRadius: 2, bgcolor: '#f8fafc', border: '1px solid #edf0f5' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#0f172a' }}>{step}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 0.75 }}>{text}</Typography>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{ height: 5, borderRadius: 99, bgcolor: '#e2e8f0', '& .MuiLinearProgress-bar': { bgcolor: '#f97316', borderRadius: 99 } }}
                        />
                      </Box>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
              <Card variant="outlined" sx={{ height: '100%' }}>
                <CardContent sx={{ p: { xs: 2.25, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 1.5 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                        <LocationOnIcon fontSize="small" />
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Multi-City RBAC Roles
                      </Typography>
                    </Stack>
                    <Chip size="small" label={`${ROLE_PILLS.length} Roles`} sx={{ bgcolor: '#fff7ed', color: '#ea580c', fontWeight: 700 }} />
                  </Stack>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: { xs: 115, sm: 135 }, flexShrink: 0 }}>
                      <svg viewBox="0 0 240 265" style={{ width: '100%', height: 'auto', display: 'block' }}>
                        <path
                          d="M 105 14 L 135 28 L 138 56 L 166 78 L 210 74 L 222 96 L 195 114 L 165 114 L 154 148 L 128 175 L 116 226 L 100 250 L 82 216 L 62 174 L 40 132 L 54 102 L 74 86 L 84 44 Z"
                          fill="#f1ede8"
                          stroke="#e2d9cf"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                        {INDIA_HUBS.map((spot) => (
                          <g key={spot.name}>
                            <circle cx={spot.x} cy={spot.y} r={10} fill="#f97316" fillOpacity={0.22} />
                            <circle cx={spot.x} cy={spot.y} r={4.5} fill="#f97316" stroke="#ffffff" strokeWidth="1.5" />
                          </g>
                        ))}
                      </svg>
                    </Box>

                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                      {ROLE_PILLS.map((role) => (
                        <Chip
                          key={role}
                          size="small"
                          label={role}
                          variant="outlined"
                          sx={{ borderColor: '#fed7aa', bgcolor: '#fffaf5', fontWeight: 600 }}
                        />
                      ))}
                    </Stack>
                  </Stack>

                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    Isolated data access per company & branch with customizable module-level RBAC matrix.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
              {/* Dark Promo Card matching PromoUpgradeCard */}
              <Box
                sx={{
                  position: 'relative',
                  borderRadius: 3.5,
                  overflow: 'hidden',
                  height: '100%',
                  minHeight: 270,
                  bgcolor: '#0f172a',
                  backgroundImage: 'url(/images/promo-tower.jpg)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  border: '1px solid #1e293b',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(105deg, rgba(15,23,42,0.96) 0%, rgba(15,23,42,0.82) 55%, rgba(15,23,42,0.35) 100%)',
                  }}
                />
                <Box sx={{ position: 'relative', zIndex: 1, p: 3, maxWidth: 320 }}>
                  <Chip
                    size="small"
                    icon={<WorkspacePremiumIcon sx={{ color: '#fbbf24 !important', fontSize: 15 }} />}
                    label="Instant Self-Onboarding"
                    sx={{
                      mb: 1.5,
                      bgcolor: 'rgba(251, 191, 36, 0.16)',
                      color: '#fde68a',
                      border: '1px solid rgba(251, 191, 36, 0.32)',
                      fontWeight: 700,
                    }}
                  />
                  <Typography variant="h6" sx={{ color: '#ffffff', fontWeight: 800, lineHeight: 1.25 }}>
                    Verify GST / RERA & Launch Your Workspace
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.78)', display: 'block', mt: 1, mb: 2.25, lineHeight: 1.5 }}>
                    Activate your 14-day free trial immediately with business document verification—no waiting queue.
                  </Typography>
                  <Button
                    component={RouterLink}
                    to="/register-company"
                    variant="contained"
                    size="small"
                    sx={{
                      borderRadius: 99,
                      px: 2.25,
                      background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    }}
                  >
                    Activate Workspace
                  </Button>
                </Box>
              </Box>
            </Grid>
          </Grid>

          {/* Core Features Grid matching Dashboard Card Style */}
          <Box id="features" sx={{ pt: 3 }}>
            <Stack spacing={0.75} sx={{ mb: 2.5 }}>
              <Typography variant="overline" sx={{ color: '#ea580c', fontWeight: 800 }}>
                Complete 26-Module Architecture
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
                Built for Modern Real Estate Teams
              </Typography>
            </Stack>

            <Grid container spacing={2.25}>
              {CORE_FEATURES.map((feat) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={feat.title}>
                  <Card
                    variant="outlined"
                    sx={{
                      height: '100%',
                      transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        borderColor: '#fdba74',
                        boxShadow: '0 10px 26px rgba(15, 23, 42, 0.06)',
                      },
                    }}
                  >
                    <CardContent sx={{ p: 2.75 }}>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 2.5,
                          bgcolor: feat.bg,
                          display: 'grid',
                          placeItems: 'center',
                          mb: 1.75,
                        }}
                      >
                        {feat.icon}
                      </Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                        {feat.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.55 }}>
                        {feat.desc}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* SaaS Pricing Section matching Executive Theme */}
          <Box id="pricing" sx={{ pt: 3 }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' }, gap: 2, mb: 2.5 }}
            >
              <Box>
                <Typography variant="overline" sx={{ color: '#ea580c', fontWeight: 800 }}>
                  SaaS Subscriptions
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f172a' }}>
                  Plans Built for Every Stage of Growth
                </Typography>
              </Box>
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  alignItems: 'center',
                  alignSelf: { xs: 'flex-start', sm: 'auto' },
                  flexWrap: 'wrap',
                  bgcolor: '#ffffff',
                  border: '1px solid #edf0f5',
                  borderRadius: 99,
                  px: 1.75,
                  py: 0.4,
                }}
              >
                <Typography variant="body2" sx={{ fontWeight: !yearly ? 700 : 400 }}>Monthly</Typography>
                <Switch size="small" checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
                <Typography variant="body2" sx={{ fontWeight: yearly ? 700 : 400, color: yearly ? '#ea580c' : 'inherit' }}>
                  Yearly (Save ~17%)
                </Typography>
              </Stack>
            </Stack>

            <Grid container spacing={2.25}>
              {plans.map((plan) => {
                const price = yearly ? plan.yearlyPrice : plan.monthlyPrice
                const highlight = plan.code === 'professional'
                return (
                  <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={plan.code}>
                    <Card
                      variant="outlined"
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        borderColor: highlight ? '#f97316' : '#edf0f5',
                        boxShadow: highlight ? '0 14px 30px rgba(249, 115, 22, 0.14)' : undefined,
                      }}
                    >
                      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.5, p: 2.75 }}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>{plan.name}</Typography>
                          {highlight && (
                            <Chip
                              size="small"
                              label="Popular"
                              sx={{ bgcolor: '#fff7ed', color: '#ea580c', fontWeight: 700 }}
                            />
                          )}
                        </Stack>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: highlight ? '#ea580c' : '#0f172a' }}>
                          ₹{Number(price || 0).toLocaleString('en-IN')}
                          <Typography component="span" variant="caption" sx={{ color: 'text.secondary' }}>
                            /{yearly ? 'yr' : 'mo'}
                          </Typography>
                        </Typography>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>{plan.description}</Typography>
                        <Divider />
                        <Stack spacing={0.75} sx={{ flexGrow: 1 }}>
                          {(plan.features || []).map((f) => (
                            <Stack key={f} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                              <CheckCircleIcon sx={{ fontSize: 16, color: '#10b981' }} />
                              <Typography variant="caption">{f}</Typography>
                            </Stack>
                          ))}
                        </Stack>
                        <Button
                          component={RouterLink}
                          to="/register-company"
                          variant={highlight ? 'contained' : 'outlined'}
                          fullWidth
                          sx={
                            highlight
                              ? { background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' }
                              : { borderColor: '#cbd5e1', color: '#0f172a' }
                          }
                        >
                          Get Started
                        </Button>
                      </CardContent>
                    </Card>
                  </Grid>
                )
              })}
              {plans.length === 0 && (
                <Grid size={{ xs: 12 }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center' }}>
                    No subscription plans configured yet.
                  </Typography>
                </Grid>
              )}
            </Grid>
          </Box>
        </Stack>
      </Container>

      {/* Executive Dark Footer matching Dark Promo Aesthetic */}
      <Box sx={{ bgcolor: '#0f172a', color: 'white', py: 5.5, mt: 4 }}>
        <Container maxWidth="lg">
          <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' }, gap: 3 }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 800 }} gutterBottom>
                Ready to launch your Real Estate CRM workspace?
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                Register your company in 60 seconds or sign in to your branch dashboard.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
              <Button component={RouterLink} to="/login" variant="outlined" sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.35)' }}>
                Sign In
              </Button>
              <Button
                component={RouterLink}
                to="/register-company"
                variant="contained"
                sx={{ background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)' }}
              >
                Register Company
              </Button>
            </Stack>
          </Stack>
          <Divider sx={{ my: 3.5, borderColor: 'rgba(255,255,255,0.12)' }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1 }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
              © {new Date().getFullYear()} EstateFlow CRM · Multi-Company Real Estate SaaS · Developed by{' '}
              <Box component="span" sx={{ color: '#fb923c', fontWeight: 700 }}>
                Arpit Rai
              </Box>
            </Typography>
            <Stack direction="row" spacing={2}>
              <Typography component={RouterLink} to="/register-customer" variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', textDecoration: 'none' }}>
                Customer Portal
              </Typography>
              <Typography component={RouterLink} to="/forgot-password" variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', textDecoration: 'none' }}>
                Reset Password
              </Typography>
            </Stack>
          </Stack>
        </Container>
      </Box>
    </Box>
  )
}
