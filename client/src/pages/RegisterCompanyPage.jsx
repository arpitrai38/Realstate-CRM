import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Container,
  Divider,
  FormControlLabel,
  Grid,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { authApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const INITIAL_FORM = {
  companyName: '',
  companyEmail: '',
  companyPhone: '',
  gstNumber: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  verificationDocType: 'GST',
  verificationDocNumber: '',
  adminName: '',
  adminEmail: '',
  adminPhone: '',
  password: '',
}

const DOC_TYPES = [
  { value: 'GST', label: 'GST Certificate (GSTIN)' },
  { value: 'RERA', label: 'RERA Registration Number' },
  { value: 'PAN', label: 'Company PAN Card' },
  { value: 'Registration', label: 'Certificate of Incorporation / Trade License' },
]

export default function RegisterCompanyPage() {
  const navigate = useNavigate()
  const { activateSession } = useAuth()
  const [mode, setMode] = useState('register') // 'register' | 'verify_pending'
  const [form, setForm] = useState(INITIAL_FORM)
  const [docFile, setDocFile] = useState(null)
  const [sameAsCompanyEmail, setSameAsCompanyEmail] = useState(true)

  // Pending-company self-verification fallback
  const [pendingForm, setPendingForm] = useState({
    email: '',
    password: '',
    verificationDocType: 'GST',
    verificationDocNumber: '',
  })
  const [pendingDocFile, setPendingDocFile] = useState(null)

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
      if (field === 'gstNumber' && prev.verificationDocType === 'GST') {
        next.verificationDocNumber = val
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
      const formData = new FormData()
      const payload = {
        ...form,
        adminEmail: sameAsCompanyEmail ? form.companyEmail : form.adminEmail,
      }
      Object.entries(payload).forEach(([key, val]) => {
        if (val !== undefined && val !== null) formData.append(key, String(val))
      })
      if (docFile) {
        formData.append('verificationDocument', docFile)
      }

      const res = await authApi.registerCompany(formData)
      setSuccess(res.message)

      if (res.accessToken && res.user) {
        activateSession(res)
        setTimeout(() => navigate('/'), 900)
      } else {
        setForm(INITIAL_FORM)
        setDocFile(null)
      }
    } catch (err) {
      setError(err.message || 'Company registration failed')
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyPending = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      const formData = new FormData()
      Object.entries(pendingForm).forEach(([k, v]) => formData.append(k, String(v || '')))
      if (pendingDocFile) formData.append('verificationDocument', pendingDocFile)

      const res = await authApi.verifyPendingCompany(formData)
      setSuccess(res.message)
      setPendingForm({ email: '', password: '', verificationDocType: 'GST', verificationDocNumber: '' })
      setPendingDocFile(null)
    } catch (err) {
      setError(err.message || 'Document verification failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 3, sm: 5 }, px: { xs: 1.5, sm: 2 }, bgcolor: 'background.default' }}>
      <Container maxWidth="md">
        <Card variant="outlined">
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            <Stack spacing={3}>
              <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
                <Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                    <VerifiedUserIcon color="primary" fontSize="small" />
                    <Chip size="small" color="success" label="Instant Self-Service Verification" />
                  </Stack>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    {mode === 'register'
                      ? 'Register & Verify Real Estate Company'
                      : 'Verify Existing Pending Company'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {mode === 'register'
                      ? 'Verify your GST, RERA, PAN, or incorporation document to activate your CRM immediately—no Super Admin approval wait.'
                      : 'Submit your business verification document to unlock your pending company workspace instantly.'}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    setError('')
                    setSuccess('')
                    setMode((m) => (m === 'register' ? 'verify_pending' : 'register'))
                  }}
                >
                  {mode === 'register' ? 'Already Registered? Verify Docs' : 'New Company Registration'}
                </Button>
              </Stack>

              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert severity="success">{success}</Alert>}

              {mode === 'register' ? (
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
                      <TextField label="GST Number (Optional if verifying via RERA/PAN)" fullWidth value={form.gstNumber} onChange={handleChange('gstNumber')} />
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
                      <Box
                        sx={{
                          p: 2.25,
                          borderRadius: 3,
                          bgcolor: '#f8fafc',
                          border: '1px solid',
                          borderColor: 'primary.light',
                        }}
                      >
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                          <CheckCircleIcon color="secondary" fontSize="small" />
                          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                            Business Document Verification (Required for Instant Access)
                          </Typography>
                        </Stack>
                        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
                          <Grid size={{ xs: 12, sm: 4 }}>
                            <TextField
                              select
                              size="small"
                              fullWidth
                              label="Document Type"
                              value={form.verificationDocType}
                              onChange={handleChange('verificationDocType')}
                            >
                              {DOC_TYPES.map((d) => (
                                <MenuItem key={d.value} value={d.value}>
                                  {d.label}
                                </MenuItem>
                              ))}
                            </TextField>
                          </Grid>
                          <Grid size={{ xs: 12, sm: 4 }}>
                            <TextField
                              size="small"
                              fullWidth
                              label="Document / Reg. Number"
                              placeholder="e.g. 27ABCDE1234F1Z5"
                              value={form.verificationDocNumber}
                              onChange={handleChange('verificationDocNumber')}
                            />
                          </Grid>
                          <Grid size={{ xs: 12, sm: 4 }}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                              <Button
                                component="label"
                                variant="outlined"
                                size="small"
                                startIcon={<CloudUploadIcon />}
                              >
                                {docFile ? 'Change File' : 'Upload PDF / Image'}
                                <input
                                  type="file"
                                  hidden
                                  accept=".pdf,image/*"
                                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                                />
                              </Button>
                              {docFile && (
                                <Chip
                                  size="small"
                                  color="success"
                                  label={docFile.name}
                                  onDelete={() => setDocFile(null)}
                                />
                              )}
                            </Stack>
                          </Grid>
                        </Grid>
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12 }}>
                      <Divider sx={{ my: 0.5 }} />
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', pt: 1 }} useFlexGap>
                        <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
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
                      <Stack direction={{ xs: 'column-reverse', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5 }}>
                        <Stack direction="row" spacing={2} sx={{ justifyContent: { xs: 'space-between', sm: 'flex-start' } }}>
                          <Link component={RouterLink} to="/home" variant="body2">
                            ← Home
                          </Link>
                          <Link component={RouterLink} to="/login" variant="body2">
                            Back to Sign In
                          </Link>
                        </Stack>
                        <Button type="submit" variant="contained" size="large" disabled={submitting}>
                          {submitting ? 'Verifying & Activating...' : 'Verify Documents & Start CRM'}
                        </Button>
                      </Stack>
                    </Grid>
                  </Grid>
                </Box>
              ) : (
                <Box component="form" onSubmit={handleVerifyPending}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Admin Login Email"
                        type="email"
                        required
                        fullWidth
                        value={pendingForm.email}
                        onChange={(e) => setPendingForm((p) => ({ ...p, email: e.target.value }))}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Password"
                        type="password"
                        required
                        fullWidth
                        value={pendingForm.password}
                        onChange={(e) => setPendingForm((p) => ({ ...p, password: e.target.value }))}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <TextField
                        select
                        label="Document Type"
                        fullWidth
                        value={pendingForm.verificationDocType}
                        onChange={(e) => setPendingForm((p) => ({ ...p, verificationDocType: e.target.value }))}
                      >
                        {DOC_TYPES.map((d) => (
                          <MenuItem key={d.value} value={d.value}>
                            {d.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <TextField
                        label="Document Number"
                        fullWidth
                        placeholder="e.g. 27ABCDE1234F1Z5"
                        value={pendingForm.verificationDocNumber}
                        onChange={(e) => setPendingForm((p) => ({ ...p, verificationDocNumber: e.target.value }))}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }} sx={{ display: 'flex', alignItems: 'center' }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                        <Button component="label" variant="outlined" startIcon={<CloudUploadIcon />}>
                          Upload Document
                          <input
                            type="file"
                            hidden
                            accept=".pdf,image/*"
                            onChange={(e) => setPendingDocFile(e.target.files?.[0] || null)}
                          />
                        </Button>
                        {pendingDocFile && (
                          <Chip
                            size="small"
                            color="success"
                            label={pendingDocFile.name}
                            onDelete={() => setPendingDocFile(null)}
                          />
                        )}
                      </Stack>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <Stack direction={{ xs: 'column-reverse', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5 }}>
                        <Link component={RouterLink} to="/login" variant="body2">
                          Back to Sign In
                        </Link>
                        <Button type="submit" variant="contained" size="large" disabled={submitting}>
                          {submitting ? 'Verifying...' : 'Verify & Unlock Workspace'}
                        </Button>
                      </Stack>
                    </Grid>
                  </Grid>
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  )
}
