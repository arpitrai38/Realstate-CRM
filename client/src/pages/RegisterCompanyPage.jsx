import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Container,
  FormControlLabel,
  Grid,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { authApi } from '../api/client.js'

const INITIAL_FORM = {
  companyName: '',
  companyEmail: '',
  companyPhone: '',
  gstNumber: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  adminName: '',
  adminEmail: '',
  adminPhone: '',
  password: '',
}

export default function RegisterCompanyPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [sameAsCompanyEmail, setSameAsCompanyEmail] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (field) => (e) => {
    const val = e.target.value
    setForm((prev) => {
      const next = { ...prev, [field]: val }
      if (field === 'companyEmail' && sameAsCompanyEmail) {
        next.adminEmail = val
      }
      if (field === 'companyPhone' && !prev.adminPhone) {
        next.adminPhone = val
      }
      return next
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      const payload = {
        ...form,
        adminEmail: sameAsCompanyEmail ? form.companyEmail : form.adminEmail,
      }
      const res = await authApi.registerCompany(payload)
      setSuccess(res.message)
      setForm(INITIAL_FORM)
    } catch (err) {
      setError(err.message || 'Company registration failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', py: 5, px: 2, bgcolor: 'background.default' }}>
      <Container maxWidth="md">
        <Card variant="outlined">
          <CardContent sx={{ p: 4 }}>
            <Stack spacing={3}>
              <Box>
                <Typography variant="h5" fontWeight={700}>
                  Register Real Estate Company
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Create your tenant workspace. Accounts are activated after Super Admin approval.
                </Typography>
              </Box>

              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}

              <Box component="form" onSubmit={handleSubmit}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Company Name" required fullWidth value={form.companyName} onChange={handleChange('companyName')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Company Email" type="email" required fullWidth value={form.companyEmail} onChange={handleChange('companyEmail')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Company Phone" required fullWidth value={form.companyPhone} onChange={handleChange('companyPhone')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="GST Number (Optional)" fullWidth value={form.gstNumber} onChange={handleChange('gstNumber')} />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField label="Office Address" fullWidth value={form.address} onChange={handleChange('address')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField label="City" fullWidth value={form.city} onChange={handleChange('city')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField label="State" fullWidth value={form.state} onChange={handleChange('state')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField label="PIN Code" fullWidth value={form.pinCode} onChange={handleChange('pinCode')} />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap">
                      <Typography variant="subtitle2" color="text.secondary" sx={{ pt: 1 }}>
                        Primary Company Admin Account (Used for Sign In)
                      </Typography>
                      <FormControlLabel
                        control={
                          <Checkbox
                            size="small"
                            checked={sameAsCompanyEmail}
                            onChange={(e) => {
                              const checked = e.target.checked
                              setSameAsCompanyEmail(checked)
                              if (checked) {
                                setForm((p) => ({ ...p, adminEmail: p.companyEmail }))
                              }
                            }}
                          />
                        }
                        label="Use Company Email for Admin Login"
                      />
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Admin Full Name" required fullWidth value={form.adminName} onChange={handleChange('adminName')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Admin Login Email"
                      type="email"
                      required
                      fullWidth
                      disabled={sameAsCompanyEmail}
                      value={sameAsCompanyEmail ? form.companyEmail : form.adminEmail}
                      onChange={handleChange('adminEmail')}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Admin Phone" fullWidth value={form.adminPhone} onChange={handleChange('adminPhone')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField label="Password" type="password" required fullWidth value={form.password} onChange={handleChange('password')} />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Link component={RouterLink} to="/login" variant="body2">
                        Back to Sign In
                      </Link>
                      <Button type="submit" variant="contained" size="large" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Registration'}
                      </Button>
                    </Stack>
                  </Grid>
                </Grid>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
