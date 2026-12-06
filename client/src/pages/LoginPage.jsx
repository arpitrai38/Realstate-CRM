import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import ApartmentIcon from '@mui/icons-material/Apartment'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LocationOnIcon from '@mui/icons-material/LocationOn'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Failed to sign in')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Grid container sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Grid
        size={{ xs: 12, md: 6 }}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: 'white',
          bgcolor: '#0f172a',
          backgroundImage: 'url(/images/promo-tower.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(155deg, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.84) 55%, rgba(234, 88, 12, 0.34) 100%)',
          }}
        />
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', position: 'relative', zIndex: 1 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 3,
              background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
              boxShadow: '0 8px 20px rgba(249, 115, 22, 0.35)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <ApartmentIcon />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
              EstateFlow CRM
            </Typography>
            <Typography variant="caption" sx={{ color: '#fdba74', fontWeight: 600 }}>
              Dream · Buy · Grow
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={3} sx={{ maxWidth: 480, position: 'relative', zIndex: 1 }}>
          <Chip
            label="Multi-Tenant Real Estate SaaS"
            sx={{
              alignSelf: 'flex-start',
              bgcolor: 'rgba(249, 115, 22, 0.18)',
              color: '#fed7aa',
              border: '1px solid rgba(251, 146, 60, 0.35)',
              fontWeight: 700,
            }}
          />
          <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.15 }}>
            Properties,{' '}
            <Box component="span" sx={{ color: '#fb923c' }}>
              Smart Geo-Routing
            </Box>{' '}
            & Deals in One Place.
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.82)' }}>
            Manage multi-branch offices, nearest-office lead assignment, site visits, GST invoicing, and AI-powered sales insights.
          </Typography>
          <Stack spacing={1.5}>
            {[
              { icon: <LocationOnIcon fontSize="small" sx={{ color: '#fb923c' }} />, text: 'Real GPS & PIN-based Nearest Branch Lead Routing' },
              { icon: <SmartToyIcon fontSize="small" sx={{ color: '#fb923c' }} />, text: 'AI Lead Scoring, Property Matching & NL Search' },
              { icon: <VerifiedUserIcon fontSize="small" sx={{ color: '#34d399' }} />, text: '7 Role Dashboards, Bookings, GST Ledger & Customer Portal' },
            ].map((item) => (
              <Stack
                key={item.text}
                direction="row"
                spacing={1.25}
                sx={{
                  alignItems: 'center',
                  px: 1.5,
                  py: 1,
                  borderRadius: 2,
                  bgcolor: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                {item.icon}
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.text}</Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>

        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.68)', position: 'relative', zIndex: 1 }}>
          EstateFlow CRM · Multi-Branch Real Estate Platform
        </Typography>
      </Grid>

      <Grid
        size={{ xs: 12, md: 6 }}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, sm: 4 }, position: 'relative' }}
      >
        <Card variant="outlined" sx={{ width: '100%', maxWidth: 440, borderRadius: 3.5, borderColor: '#edf0f5', boxShadow: '0 14px 40px rgba(15, 23, 42, 0.06)' }}>
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Button
                  component={RouterLink}
                  to="/home"
                  size="small"
                  startIcon={<ArrowBackIcon fontSize="small" />}
                  sx={{
                    px: 1.5,
                    borderRadius: 99,
                    bgcolor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#0f172a',
                    fontWeight: 600,
                    '&:hover': { bgcolor: '#fff7ed', borderColor: '#fdba74', color: '#ea580c' },
                  }}
                >
                  Home
                </Button>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', display: { xs: 'flex', md: 'none' } }}>
                  <Box
                    sx={{
                      width: 30,
                      height: 30,
                      borderRadius: 2,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
                      color: 'white',
                    }}
                  >
                    <ApartmentIcon sx={{ fontSize: 16 }} />
                  </Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                    EstateFlow
                  </Typography>
                </Stack>
              </Stack>

              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  Sign in to EstateFlow
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Enter your Admin, Staff, or Customer Portal credentials
                </Typography>
              </Box>

              {error && <Alert severity="error">{error}</Alert>}

              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={2}>
                  <TextField
                    label="Admin / User Email Address"
                    type="email"
                    required
                    fullWidth
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <TextField
                    label="Password"
                    type="password"
                    required
                    fullWidth
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: -0.75 }}>
                    <Link
                      component={RouterLink}
                      to="/forgot-password"
                      variant="body2"
                      underline="hover"
                      sx={{ fontWeight: 600, color: '#ea580c' }}
                    >
                      Forgot password?
                    </Link>
                  </Stack>
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    disabled={submitting}
                    sx={{
                      py: 1.3,
                      borderRadius: 2.5,
                      background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                      boxShadow: '0 6px 18px rgba(249, 115, 22, 0.28)',
                    }}
                  >
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </Button>
                </Stack>
              </Box>

              <Divider>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  New to EstateFlow?
                </Typography>
              </Divider>

              <Grid container spacing={1.25}>
                <Grid size={{ xs: 6 }}>
                  <Button
                    component={RouterLink}
                    to="/register-company"
                    variant="outlined"
                    size="small"
                    fullWidth
                    sx={{ borderRadius: 2, borderColor: '#cbd5e1', color: '#0f172a', py: 0.9, fontWeight: 600 }}
                  >
                    Register Company
                  </Button>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <Button
                    component={RouterLink}
                    to="/register-customer"
                    variant="outlined"
                    size="small"
                    fullWidth
                    sx={{ borderRadius: 2, borderColor: '#cbd5e1', color: '#0f172a', py: 0.9, fontWeight: 600 }}
                  >
                    Customer Sign Up
                  </Button>
                </Grid>
              </Grid>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}
