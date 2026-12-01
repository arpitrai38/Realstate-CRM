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
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import HandshakeIcon from '@mui/icons-material/Handshake'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import SecurityIcon from '@mui/icons-material/Security'
import { Link as RouterLink } from 'react-router-dom'
import { subscriptionsApi } from '../api/client.js'

const CORE_FEATURES = [
  {
    icon: <AltRouteIcon color="primary" />,
    title: 'Smart Geo-Lead Routing',
    desc: 'Automatically assigns customer inquiries to the nearest eligible company office using real GPS or PIN geocoding, checking capacity & working hours.',
  },
  {
    icon: <HomeWorkIcon color="secondary" />,
    title: '360° Property Inventory',
    desc: 'Manage residential, commercial & industrial listings with carpet/super built-up specs, floor plans, price history, map split view & side-by-side comparison.',
  },
  {
    icon: <LeaderboardIcon color="primary" />,
    title: '8-Stage Sales Pipeline',
    desc: 'Track every lead from New Inquiry to Closed Won with Kanban boards, duplicate detection, CSV import, recurring tasks & site visit check-ins.',
  },
  {
    icon: <ReceiptLongIcon color="secondary" />,
    title: 'Bookings, GST & Commissions',
    desc: 'Reserve property inventory, manage negotiations, generate GST invoices & customer ledgers, calculate EMI, and approve executive commissions.',
  },
  {
    icon: <AutoAwesomeIcon color="primary" />,
    title: 'AI Sales Assistant',
    desc: 'Built-in lead scoring, property matching, natural language property search, sales message drafts, and call transcript summaries.',
  },
  {
    icon: <SecurityIcon color="secondary" />,
    title: 'Multi-Tenant SaaS & RBAC',
    desc: 'Strict company-wise & branch-level isolation, 7 role dashboards, custom roles, 2FA, audit trails, and integrated Customer Portal.',
  },
]

const ROLE_PILLS = [
  'Super Admin',
  'Company Admin',
  'Branch Manager',
  'Sales Manager',
  'Sales Executive',
  'Accountant',
  'Customer Portal',
]

const FALLBACK_PLANS = [
  {
    code: 'free_trial',
    name: 'Free Trial',
    monthlyPrice: 0,
    yearlyPrice: 0,
    description: '14-day evaluation for growing brokerages.',
    features: ['3 Branches', '15 Employees', '100 Properties', 'Smart Geo Lead Routing'],
  },
  {
    code: 'basic',
    name: 'Basic Plan',
    monthlyPrice: 1999,
    yearlyPrice: 19990,
    description: 'Essential CRM for single or dual-branch teams.',
    features: ['2 Branches', '10 Employees', '250 Properties', 'GST Invoicing & Reports'],
  },
  {
    code: 'professional',
    name: 'Professional Plan',
    monthlyPrice: 4999,
    yearlyPrice: 49990,
    description: 'Multi-branch CRM with AI Assistant & Portal.',
    features: ['10 Branches', '50 Employees', '1,000 Properties', 'AI Assistant & Customer Portal'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise Plan',
    monthlyPrice: 9999,
    yearlyPrice: 99990,
    description: 'High-scale SaaS operations & priority support.',
    features: ['100 Branches', '500 Employees', '10,000 Properties', 'Custom Roles & Dedicated Support'],
  },
]

export default function HomePage() {
  const [plans, setPlans] = useState(FALLBACK_PLANS)
  const [yearly, setYearly] = useState(false)

  useEffect(() => {
    subscriptionsApi
      .listPlans()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) setPlans(list)
      })
      .catch(() => {})
  }, [])

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f6f8fb', color: 'text.primary' }}>
      {/* Glassmorphic Header */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid',
          borderColor: 'divider',
          color: 'text.primary',
        }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ justifyContent: 'space-between', py: 0.75 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(135deg, #2563eb 0%, #059669 100%)',
                  color: 'white',
                  boxShadow: '0 6px 14px rgba(37, 99, 235, 0.25)',
                }}
              >
                <ApartmentIcon fontSize="small" />
              </Box>
              <Box>
                <Typography variant="h6" fontWeight={800} lineHeight={1.1}>
                  EstateFlow
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Real Estate SaaS CRM
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={2} sx={{ display: { xs: 'none', md: 'flex' } }}>
              <Button color="inherit" href="#features">Features</Button>
              <Button color="inherit" href="#routing">Smart Routing</Button>
              <Button color="inherit" href="#pricing">Pricing</Button>
            </Stack>

            <Stack direction="row" spacing={1.25}>
              <Button component={RouterLink} to="/login" variant="outlined">
                Sign In
              </Button>
              <Button
                component={RouterLink}
                to="/register-company"
                variant="contained"
                endIcon={<ArrowForwardIcon />}
              >
                Start Free
              </Button>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Hero Section */}
      <Box
        sx={{
          pt: { xs: 6, md: 9 },
          pb: { xs: 7, md: 10 },
          background:
            'radial-gradient(circle at 12% 18%, rgba(37,99,235,0.10), transparent 42%), radial-gradient(circle at 88% 12%, rgba(5,150,105,0.10), transparent 38%)',
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={5} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                <Chip
                  icon={<AutoAwesomeIcon />}
                  label="MERN Multi-Branch Real Estate SaaS"
                  color="primary"
                  variant="outlined"
                  sx={{ alignSelf: 'flex-start', bgcolor: 'white', fontWeight: 700 }}
                />
                <Typography variant="h2" fontWeight={800} sx={{ fontSize: { xs: '2.1rem', md: '3.1rem' }, lineHeight: 1.12, letterSpacing: '-0.03em' }}>
                  From Property Listing to{' '}
                  <Box component="span" sx={{ color: 'primary.main' }}>
                    Smart Geo-Routed
                  </Box>{' '}
                  Closed Deals.
                </Typography>
                <Typography variant="h6" color="text.secondary" fontWeight={400} lineHeight={1.55}>
                  Empower your real estate company with nearest-branch lead routing, 8-stage Kanban pipelines, site visit tracking, GST invoicing, commissions, AI assistant, and a dedicated Customer Portal.
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button
                    component={RouterLink}
                    to="/register-company"
                    variant="contained"
                    size="large"
                    endIcon={<ArrowForwardIcon />}
                    sx={{ px: 3, py: 1.4 }}
                  >
                    Register Your Company
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/register-customer"
                    variant="outlined"
                    size="large"
                    sx={{ px: 3, py: 1.4, bgcolor: 'white' }}
                  >
                    Customer Portal Sign Up
                  </Button>
                </Stack>

                <Stack direction="row" spacing={2.5} flexWrap="wrap" useFlexGap pt={0.5}>
                  {['7 Role Dashboards', 'Real GPS + PIN Routing', '14-Day Free Trial'].map((item) => (
                    <Stack key={item} direction="row" spacing={0.75} alignItems="center">
                      <CheckCircleIcon color="secondary" fontSize="small" />
                      <Typography variant="body2" fontWeight={600}>{item}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Stack>
            </Grid>

            {/* Interactive UI Preview Card */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Card
                variant="outlined"
                sx={{
                  p: 1,
                  borderRadius: 4,
                  boxShadow: '0 24px 60px rgba(15, 23, 42, 0.12)',
                  bgcolor: 'white',
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Stack spacing={2.5}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="subtitle1" fontWeight={700}>
                        Live Command Center Preview
                      </Typography>
                      <Chip size="small" color="success" label="Smart Routing Active" />
                    </Stack>

                    <Grid container spacing={1.5}>
                      {[
                        { label: 'Active Properties', value: '148', bg: 'linear-gradient(135deg, #4f46e5, #2563eb)' },
                        { label: 'Hot Leads', value: '36', bg: 'linear-gradient(135deg, #059669, #10b981)' },
                        { label: 'Deal Pipeline', value: '₹4.8Cr', bg: 'linear-gradient(135deg, #7c3aed, #a855f7)' },
                      ].map((kpi) => (
                        <Grid size={{ xs: 4 }} key={kpi.label}>
                          <Box sx={{ p: 1.75, borderRadius: 2.5, background: kpi.bg, color: 'white' }}>
                            <Typography variant="caption" sx={{ opacity: 0.9 }}>{kpi.label}</Typography>
                            <Typography variant="h6" fontWeight={800}>{kpi.value}</Typography>
                          </Box>
                        </Grid>
                      ))}
                    </Grid>

                    <Box sx={{ p: 2, borderRadius: 3, bgcolor: '#f8fafc', border: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <LocationOnIcon color="primary" fontSize="small" />
                          <Typography variant="body2" fontWeight={700}>
                            Nearest Office Auto-Assigned
                          </Typography>
                        </Stack>
                        <Chip size="small" label="1.4 km away" color="primary" variant="outlined" />
                      </Stack>
                      <Typography variant="caption" color="text.secondary" display="block" mb={1}>
                        Customer inquiry matched to Branch #1 (Capacity 68% · Open Now). Only selected branch notified.
                      </Typography>
                      <LinearProgress variant="determinate" value={68} sx={{ height: 6, borderRadius: 99 }} />
                    </Box>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#ecfdf5' }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <HandshakeIcon color="secondary" fontSize="small" />
                        <Typography variant="body2" fontWeight={600} color="secondary.dark">
                          AI Property Match Score: 92%
                        </Typography>
                      </Stack>
                      <Typography variant="caption" fontWeight={700} color="secondary.dark">
                        Ready for Site Visit →
                      </Typography>
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Core Features Section */}
      <Container maxWidth="lg" id="features" sx={{ py: 8 }}>
        <Stack spacing={1} textAlign="center" mb={5}>
          <Typography variant="overline" color="primary.main" fontWeight={800}>
            Complete 26-Module Architecture
          </Typography>
          <Typography variant="h4" fontWeight={800}>
            Built for Modern Real Estate Teams
          </Typography>
          <Typography variant="body1" color="text.secondary" maxWidth={620} mx="auto">
            Every workflow from lead capture and geo-routing to bookings, GST invoices, commissions, and customer self-service works seamlessly together.
          </Typography>
        </Stack>

        <Grid container spacing={3}>
          {CORE_FEATURES.map((feat) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={feat.title}>
              <Card variant="outlined" sx={{ height: '100%', transition: 'transform 0.15s ease', '&:hover': { transform: 'translateY(-3px)', borderColor: 'primary.main' } }}>
                <CardContent sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2.5,
                      bgcolor: '#f1f5f9',
                      display: 'grid',
                      placeItems: 'center',
                      mb: 2,
                    }}
                  >
                    {feat.icon}
                  </Box>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {feat.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" lineHeight={1.6}>
                    {feat.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Smart Routing & Roles Strip */}
      <Box id="routing" sx={{ py: 7, bgcolor: 'white', borderTop: '1px solid', borderBottom: '1px solid', borderColor: 'divider' }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 6 }}>
              <Typography variant="overline" color="secondary.main" fontWeight={800}>
                Signature Differentiator
              </Typography>
              <Typography variant="h4" fontWeight={800} gutterBottom>
                Smart Multi-Branch Lead Routing
              </Typography>
              <Typography variant="body1" color="text.secondary" mb={2.5}>
                Never miss a hot buyer or spam unrelated offices. EstateFlow resolves real customer GPS or PIN code coordinates, checks same-company active branches, working hours, holidays, and capacity—automatically falling back to the next-nearest office when needed.
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {ROLE_PILLS.map((role) => (
                  <Chip key={role} label={role} variant="outlined" color="primary" />
                ))}
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={2}>
                {[
                  ['01', 'Customer Inquiry + Real Location', 'Uses GPS when permission is granted, or geocodes PIN code / city automatically.'],
                  ['02', 'Eligibility & Distance Evaluation', 'Scores same-company branches by Haversine distance, working hours & open lead capacity.'],
                  ['03', 'Selected Branch Alert & Audit Log', 'Assigns lowest-workload executive & notifies only that branch via Socket.IO.'],
                ].map(([num, title, desc]) => (
                  <Card key={num} variant="outlined" sx={{ bgcolor: '#f8fafc' }}>
                    <CardContent sx={{ py: 2 }}>
                      <Stack direction="row" spacing={2} alignItems="flex-start">
                        <Typography variant="h6" fontWeight={800} color="primary.main">{num}</Typography>
                        <Box>
                          <Typography variant="subtitle1" fontWeight={700}>{title}</Typography>
                          <Typography variant="body2" color="text.secondary">{desc}</Typography>
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Pricing Section */}
      <Container maxWidth="lg" id="pricing" sx={{ py: 8 }}>
        <Stack spacing={1.5} textAlign="center" mb={4}>
          <Typography variant="overline" color="primary.main" fontWeight={800}>
            SaaS Subscriptions
          </Typography>
          <Typography variant="h4" fontWeight={800}>
            Plans Built for Every Stage of Growth
          </Typography>
          <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
            <Typography variant="body2" fontWeight={!yearly ? 700 : 400}>Monthly</Typography>
            <Switch checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
            <Typography variant="body2" fontWeight={yearly ? 700 : 400}>Yearly (Save ~17%)</Typography>
          </Stack>
        </Stack>

        <Grid container spacing={2.5}>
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
                    borderColor: highlight ? 'primary.main' : 'divider',
                    boxShadow: highlight ? '0 12px 28px rgba(37, 99, 235, 0.14)' : undefined,
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.5, p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="h6" fontWeight={700}>{plan.name}</Typography>
                      {highlight && <Chip size="small" color="primary" label="Popular" />}
                    </Stack>
                    <Typography variant="h4" fontWeight={800} color="primary.main">
                      ₹{Number(price || 0).toLocaleString('en-IN')}
                      <Typography component="span" variant="caption" color="text.secondary">
                        /{yearly ? 'yr' : 'mo'}
                      </Typography>
                    </Typography>
                    <Typography variant="body2" color="text.secondary">{plan.description}</Typography>
                    <Divider />
                    <Stack spacing={0.75} sx={{ flexGrow: 1 }}>
                      {(plan.features || []).map((f) => (
                        <Stack key={f} direction="row" spacing={0.75} alignItems="center">
                          <CheckCircleIcon color="secondary" sx={{ fontSize: 16 }} />
                          <Typography variant="caption">{f}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                    <Button
                      component={RouterLink}
                      to="/register-company"
                      variant={highlight ? 'contained' : 'outlined'}
                      fullWidth
                    >
                      Get Started
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            )
          })}
        </Grid>
      </Container>

      {/* Bottom CTA & Footer */}
      <Box sx={{ bgcolor: '#0f172a', color: 'white', py: 6 }}>
        <Container maxWidth="lg">
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={3}>
            <Box>
              <Typography variant="h5" fontWeight={800} gutterBottom>
                Ready to launch your Real Estate CRM workspace?
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.72)' }}>
                Register your company in 60 seconds or sign in to your existing branch dashboard.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5}>
              <Button component={RouterLink} to="/login" variant="outlined" sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.35)' }}>
                Sign In
              </Button>
              <Button component={RouterLink} to="/register-company" variant="contained">
                Register Company
              </Button>
            </Stack>
          </Stack>
          <Divider sx={{ my: 4, borderColor: 'rgba(255,255,255,0.12)' }} />
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }}>
              © {new Date().getFullYear()} EstateFlow CRM · Multi-Company Real Estate SaaS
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
