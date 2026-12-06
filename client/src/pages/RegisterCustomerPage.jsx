import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Container,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { authApi } from '../api/client.js'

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
    try {
      const res = await authApi.registerCustomer(form)
      setSuccess(res.message)
      setForm((p) => ({ ...p, name: '', email: '', phone: '', city: '', password: '' }))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'background.default', p: { xs: 1.5, sm: 2 } }}>
      <Container maxWidth="xs">
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={2}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                Customer Portal Sign Up
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Browse properties, save favourites, schedule site visits, and track bookings.
              </Typography>
              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}

              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={2}>
                  <TextField
                    select
                    label="Real Estate Agency"
                    required
                    value={form.companyId}
                    onChange={(e) => setForm((p) => ({ ...p, companyId: e.target.value }))}
                  >
                    {companies.map((c) => (
                      <MenuItem key={c._id} value={c._id}>
                        {c.name} {c.city ? `(${c.city})` : ''}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField label="Full Name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
                  <TextField label="Email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
                  <TextField label="Phone" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
                  <TextField label="City" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
                  <TextField label="Password" type="password" required value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
                  <Button type="submit" variant="contained" size="large">
                    Create Customer Account
                  </Button>
                </Stack>
              </Box>

              <Stack direction="row" sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }} useFlexGap>
                <Link component={RouterLink} to="/home" variant="body2">
                  ← Home
                </Link>
                <Link component={RouterLink} to="/login" variant="body2">
                  Already have an account? Sign In
                </Link>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
