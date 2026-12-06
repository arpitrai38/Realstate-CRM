import { useEffect, useState } from 'react'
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
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import ApartmentIcon from '@mui/icons-material/Apartment'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import FavoriteIcon from '@mui/icons-material/Favorite'
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import { Link as RouterLink } from 'react-router-dom'
import { authApi } from '../api/client.js'
import PasswordStrengthField from '../components/PasswordStrengthField.jsx'
import { getPasswordPolicyError } from '../utils/passwordPolicy.js'

export default function RegisterCustomerPage() {
  const [companies, setCompanies] = useState([])
  const [form, setForm] = useState({
    companyId: '',
    name: '',
    email: '',
    phone: '',
    city: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    authApi
      .listPublicCompanies()
      .then((list) => {
        setCompanies(list)
        if (list.length > 0) setForm((p) => ({ ...p, companyId: list[0]._id }))
      })
      .catch(() => {})
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const pwError = getPasswordPolicyError(form.password, 'Password')
    if (pwError) {
      setError(pwError)
      return
    }
    setSubmitting(true)
    try {
      const res = await authApi.registerCustomer(form)
      setSuccess(res.message)
      setForm((p) => ({ ...p, name: '', email: '', phone: '', city: '', password: '' }))
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Grid container sx={{ minHeight: '100vh', bgcolor: '#f5f7fb' }}>
      {/* Left Luxury Architectural Panel */}
      <Grid
        size={{ xs: 12, md: 5 }}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 5,
          color: 'white',
          bgcolor: '#0f172a',
          backgroundImage: 'url(/images/hero-villa.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(155deg, rgba(15, 23, 42, 0.94) 0%, rgba(15, 23, 42, 0.85) 56%, rgba(234, 88, 12, 0.34) 100%)',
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
              EstateFlow Portal
            </Typography>
            <Typography variant="caption" sx={{ color: '#fdba74', fontWeight: 600 }}>
              Dream · Buy · Grow
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={3} sx={{ position: 'relative', zIndex: 1 }}>
          <Chip
            label="Buyer & Tenant Self-Service"
            sx={{
              alignSelf: 'flex-start',
              bgcolor: 'rgba(249, 115, 22, 0.18)',
              color: '#fed7aa',
              border: '1px solid rgba(251, 146, 60, 0.35)',
              fontWeight: 700,
            }}
          />
          <Typography variant="h3" sx={{ fontWeight: 800, lineHeight: 1.15 }}>
            Find & Reserve{' '}
            <Box component="span" sx={{ color: '#fb923c' }}>
              Verified Homes
            </Box>{' '}
            With Confidence.
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.82)' }}>
            Connect directly with verified real estate agencies to explore inventory, schedule visits, and monitor payments in real time.
          </Typography>

          <Stack spacing={1.25}>
            {[
              { icon: <VerifiedUserIcon fontSize="small" sx={{ color: '#34d399' }} />, text: 'Browse RERA & Ownership Verified Properties' },
              { icon: <FavoriteIcon fontSize="small" sx={{ color: '#fb923c' }} />, text: 'Shortlist Favourites & Send Direct Inquiries' },
              { icon: <EventAvailableIcon fontSize="small" sx={{ color: '#fb923c' }} />, text: 'Schedule Guided Property Site Visits' },
              { icon: <ReceiptLongIcon fontSize="small" sx={{ color: '#34d399' }} />, text: 'Track Bookings, Payment Receipts & Support Tickets' },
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
          EstateFlow Customer Portal · Powered by Verified Agencies
        </Typography>
      </Grid>

      {/* Right Registration Form */}
      <Grid
        size={{ xs: 12, md: 7 }}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: { xs: 2, sm: 4 } }}
      >
        <Card
          variant="outlined"
          sx={{
            width: '100%',
            maxWidth: 540,
            borderRadius: 4,
            borderColor: '#edf0f5',
            boxShadow: '0 14px 40px rgba(15, 23, 42, 0.06)',
          }}
        >
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Button
                  component={RouterLink}
                  to="/home"
                  size="small"
                  sx={{
                    px: 1.75,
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
                      width: 28,
                      height: 28,
                      borderRadius: 1.75,
                      display: 'grid',
                      placeItems: 'center',
                      background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
                      color: 'white',
                    }}
                  >
                    <ApartmentIcon sx={{ fontSize: 15 }} />
                  </Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                    EstateFlow Portal
                  </Typography>
                </Stack>
                <Chip
                  size="small"
                  icon={<CheckCircleIcon sx={{ fontSize: 15, color: '#059669 !important' }} />}
                  label="Free Customer Account"
                  sx={{ bgcolor: '#ecfdf5', color: '#047857', fontWeight: 700 }}
                />
              </Stack>

              <Box>
                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  Customer Portal Sign Up
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Select your real estate agency to start browsing properties and booking visits.
                </Typography>
              </Box>

              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}

              <Box component="form" autoComplete="off" onSubmit={handleSubmit}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      select
                      label="Real Estate Agency"
                      required
                      fullWidth
                      value={form.companyId}
                      onChange={(e) => setForm((p) => ({ ...p, companyId: e.target.value }))}
                    >
                      {companies.map((c) => (
                        <MenuItem key={c._id} value={c._id}>
                          {c.name} {c.city ? `(${c.city})` : ''}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Full Name"
                      required
                      fullWidth
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Phone Number"
                      required
                      fullWidth
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Email Address"
                      type="email"
                      autoComplete="off"
                      required
                      fullWidth
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Preferred City"
                      fullWidth
                      value={form.city}
                      onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <PasswordStrengthField
                      label="Password"
                      autoComplete="new-password"
                      required
                      fullWidth
                      value={form.password}
                      onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      fullWidth
                      disabled={submitting}
                      sx={{
                        py: 1.3,
                        borderRadius: 2.5,
                        background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                        boxShadow: '0 8px 20px rgba(249, 115, 22, 0.28)',
                      }}
                    >
                      {submitting ? 'Creating Account...' : 'Create Customer Account'}
                    </Button>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  Already registered on the portal?
                </Typography>
                <Link
                  component={RouterLink}
                  to="/login"
                  variant="body2"
                  underline="hover"
                  sx={{ fontWeight: 700, color: '#ea580c' }}
                >
                  Sign In Now
                </Link>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}
