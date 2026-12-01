import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import ApartmentIcon from '@mui/icons-material/Apartment'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import LocationOnIcon from '@mui/icons-material/LocationOn'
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
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: 'white',
          background: 'linear-gradient(145deg, #1e3a8a 0%, #2563eb 52%, #059669 100%)',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 3,
              bgcolor: 'rgba(255,255,255,0.18)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <ApartmentIcon />
          </Box>
          <Typography variant="h5" fontWeight={800}>
            EstateFlow CRM
          </Typography>
        </Stack>

        <Stack spacing={3} maxWidth={480}>
          <Chip
            label="Multi-Tenant Real Estate SaaS"
            sx={{ alignSelf: 'flex-start', bgcolor: 'rgba(255,255,255,0.16)', color: 'white' }}
          />
          <Typography variant="h3" fontWeight={800} lineHeight={1.15}>
            Properties, Smart Geo-Routing & Deals in One Place.
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9 }}>
            Manage multi-branch offices, nearest-office lead assignment, site visits, GST invoicing, and AI-powered sales insights.
          </Typography>
          <Stack spacing={1.5}>
            {[
              { icon: <LocationOnIcon fontSize="small" />, text: 'Real GPS & PIN-based Nearest Branch Lead Routing' },
              { icon: <AutoAwesomeIcon fontSize="small" />, text: 'AI Lead Scoring, Property Matching & NL Search' },
              { icon: <VerifiedUserIcon fontSize="small" />, text: '7 Role Dashboards, Bookings, GST Ledger & Customer Portal' },
            ].map((item) => (
              <Stack key={item.text} direction="row" spacing={1.25} alignItems="center">
                {item.icon}
                <Typography variant="body2" fontWeight={600}>{item.text}</Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>

        <Typography variant="caption" sx={{ opacity: 0.75 }}>
          EstateFlow CRM · MERN SaaS Architecture
        </Typography>
      </Grid>

      <Grid
        size={{ xs: 12, md: 6 }}
        sx={{ display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 } }}
      >
        <Card variant="outlined" sx={{ width: '100%', maxWidth: 420 }}>
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={2.5}>
              <Box>
                <Typography variant="h5" fontWeight={800}>
                  Sign in to EstateFlow
                </Typography>
                <Typography variant="body2" color="text.secondary">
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
                  <Button type="submit" variant="contained" size="large" disabled={submitting}>
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </Button>
                </Stack>
              </Box>

              <Stack direction="row" justifyContent="space-between" flexWrap="wrap" gap={1}>
                <Link component={RouterLink} to="/home" variant="body2">
                  ← Home
                </Link>
                <Link component={RouterLink} to="/forgot-password" variant="body2">
                  Forgot password?
                </Link>
                <Link component={RouterLink} to="/register-company" variant="body2">
                  Register company
                </Link>
                <Link component={RouterLink} to="/register-customer" variant="body2">
                  Customer sign up
                </Link>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}
