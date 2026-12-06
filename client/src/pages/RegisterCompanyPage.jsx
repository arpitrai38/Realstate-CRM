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
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import ApartmentIcon from '@mui/icons-material/Apartment'
import BusinessIcon from '@mui/icons-material/Business'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import PersonIcon from '@mui/icons-material/Person'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { authApi } from '../api/client.js'
import PasswordStrengthField from '../components/PasswordStrengthField.jsx'
import { useAuth } from '../context/useAuth.js'
import { DOC_META, getDocumentNumberError } from '../utils/documentValidation.js'
import { evaluatePasswordStrength, getPasswordPolicyError } from '../utils/passwordPolicy.js'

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

    const activeDocVal = form.verificationDocNumber || (form.verificationDocType === 'GST' ? form.gstNumber : '')
    if (activeDocVal.trim()) {
      const docErr = getDocumentNumberError(form.verificationDocType, activeDocVal)
      if (docErr) {
        setError(docErr)
        return
      }
    } else if (!docFile) {
      setError('Please enter a valid Business Document number or upload your verification file.')
      return
    }

    const pwError = getPasswordPolicyError(form.password, 'Admin password')
    if (pwError) {
      setError(pwError)
      return
    }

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

    const docErr = getDocumentNumberError(
      pendingForm.verificationDocType,
      pendingForm.verificationDocNumber,
    )
    if (docErr) {
      setError(docErr)
      return
    }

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

  const step1Done = Boolean(form.companyName.trim() && form.companyEmail.trim() && form.companyPhone.trim())
  const step2Done = Boolean(
    (!getDocumentNumberError(form.verificationDocType, form.verificationDocNumber)) || docFile,
  )
  const step3Done = Boolean(
    form.adminName.trim() &&
      (sameAsCompanyEmail ? form.companyEmail.trim() : form.adminEmail.trim()) &&
      evaluatePasswordStrength(form.password).isValid,
  )

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7fb', color: '#0f172a', pb: 5 }}>
      {/* Executive Sticky Top Bar */}
      <Box
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          bgcolor: 'rgba(255,255,255,0.92)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #edf0f5',
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', alignItems: 'center', py: 1.25, gap: 1.5, flexWrap: 'wrap' }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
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
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: 2,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
                    color: '#ffffff',
                    boxShadow: '0 6px 14px rgba(249, 115, 22, 0.25)',
                  }}
                >
                  <ApartmentIcon fontSize="small" />
                </Box>
                <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                    EstateFlow CRM
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#ea580c', fontWeight: 600, fontSize: '0.66rem' }}>
                    Dream · Buy · Grow
                  </Typography>
                </Box>
              </Stack>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setError('')
                  setSuccess('')
                  setMode((m) => (m === 'register' ? 'verify_pending' : 'register'))
                }}
                sx={{ borderRadius: 99, borderColor: '#cbd5e1', color: '#0f172a', fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                {mode === 'register' ? 'Verify Docs' : 'New Registration'}
              </Button>
              <Button
                component={RouterLink}
                to="/login"
                size="small"
                variant="contained"
                sx={{
                  borderRadius: 99,
                  px: 2,
                  whiteSpace: 'nowrap',
                  background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                }}
              >
                Sign In
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ pt: { xs: 2.5, md: 3.5 } }}>
        <Grid container spacing={3} sx={{ alignItems: 'stretch' }}>
          {/* Left Executive Architectural Onboarding Guide */}
          <Grid size={{ xs: 12, md: 5 }} sx={{ order: { xs: 2, md: 1 } }}>
            <Box
              sx={{
                position: 'relative',
                borderRadius: 4,
                overflow: 'hidden',
                height: '100%',
                minHeight: { xs: 'auto', lg: 640 },
                bgcolor: '#0f172a',
                backgroundImage: 'url(/images/promo-tower.jpg)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                color: '#ffffff',
                border: '1px solid #1e293b',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                p: { xs: 2.75, sm: 3.5 },
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(165deg, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.88) 58%, rgba(234, 88, 12, 0.35) 100%)',
                }}
              />

              <Stack spacing={2.5} sx={{ position: 'relative', zIndex: 1 }}>
                <Chip
                  size="small"
                  icon={<WorkspacePremiumIcon sx={{ color: '#fbbf24 !important', fontSize: 16 }} />}
                  label="14-Day Free SaaS Trial"
                  sx={{
                    alignSelf: 'flex-start',
                    bgcolor: 'rgba(251, 191, 36, 0.16)',
                    color: '#fde68a',
                    border: '1px solid rgba(251, 191, 36, 0.32)',
                    fontWeight: 700,
                  }}
                />
                <Typography variant="h4" sx={{ fontWeight: 800, fontSize: { xs: '1.5rem', sm: '1.85rem', md: '2.1rem' }, lineHeight: 1.18 }}>
                  Launch Your{' '}
                  <Box component="span" sx={{ color: '#fb923c' }}>
                    Real Estate Workspace
                  </Box>{' '}
                  in 60 Seconds.
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.78)', lineHeight: 1.6 }}>
                  Verify your GST, RERA, PAN, or company registration document for instant workspace activation—zero manual waiting.
                </Typography>

                <Stack spacing={1.25} sx={{ pt: 1 }}>
                  {[
                    { num: '01', label: 'Company & Branch Address', done: step1Done },
                    { num: '02', label: 'Business Document Verification', done: step2Done },
                    { num: '03', label: 'Primary Admin Credentials', done: step3Done },
                  ].map((s) => (
                    <Stack
                      key={s.num}
                      direction="row"
                      spacing={1.25}
                      sx={{
                        alignItems: 'center',
                        px: 1.5,
                        py: 1.1,
                        borderRadius: 2.5,
                        bgcolor: s.done ? 'rgba(16, 185, 129, 0.14)' : 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid',
                        borderColor: s.done ? 'rgba(52, 211, 153, 0.4)' : 'rgba(255, 255, 255, 0.1)',
                      }}
                    >
                      {s.done ? (
                        <CheckCircleIcon sx={{ color: '#34d399', fontSize: 20 }} />
                      ) : (
                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#fb923c' }}>
                          {s.num}
                        </Typography>
                      )}
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {s.label}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Stack>

              <Box
                sx={{
                  position: 'relative',
                  zIndex: 1,
                  mt: 3,
                  p: 2,
                  borderRadius: 2.5,
                  bgcolor: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                }}
              >
                <Typography variant="caption" sx={{ color: '#fdba74', fontWeight: 700, display: 'block', mb: 0.5 }}>
                  Included Immediately on Activation
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.78)', display: 'block', lineHeight: 1.5 }}>
                  Multi-branch CRM · Geo Lead Routing · 8-Stage Pipeline · GST Invoices & Commissions · Custom Roles · Customer Portal
                </Typography>
              </Box>
            </Box>
          </Grid>

          {/* Right Form Card */}
          <Grid size={{ xs: 12, md: 7 }} sx={{ order: { xs: 1, md: 2 } }}>
            <Card
              variant="outlined"
              sx={{
                borderRadius: 4,
                borderColor: '#edf0f5',
                boxShadow: '0 10px 32px rgba(15, 23, 42, 0.05)',
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
                <Stack spacing={2.75}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Box>
                      <Typography variant="h5" sx={{ fontWeight: 800 }}>
                        {mode === 'register'
                          ? 'Register & Verify Company'
                          : 'Verify Existing Pending Company'}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      icon={<VerifiedUserIcon sx={{ fontSize: 15, color: '#059669 !important' }} />}
                      label="Instant Self-Service Activation"
                      sx={{ bgcolor: '#ecfdf5', color: '#047857', fontWeight: 700 }}
                    />
                  </Stack>

                  {error && <Alert severity="error">{error}</Alert>}
                  {success && <Alert severity="success">{success}</Alert>}

                  {mode === 'register' ? (
                    <Box component="form" autoComplete="off" onSubmit={handleSubmit}>
                      <Stack spacing={3}>
                        {/* Section 1: Company Profile */}
                        <Box>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                            <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                              <BusinessIcon fontSize="small" />
                            </Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                              1. Company & Office Details
                            </Typography>
                          </Stack>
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
                              <TextField label="GST Number (Optional if using RERA/PAN)" fullWidth value={form.gstNumber} onChange={handleChange('gstNumber')} />
                            </Grid>
                            <Grid size={{ xs: 12 }}>
                              <TextField label="Registered Office Address" fullWidth value={form.address} onChange={handleChange('address')} />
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
                          </Grid>
                        </Box>

                        {/* Section 2: Document Verification */}
                        <Box
                          sx={{
                            p: 2.25,
                            borderRadius: 3,
                            bgcolor: '#fffaf5',
                            border: '1px solid #fed7aa',
                          }}
                        >
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                            <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                              <VerifiedUserIcon fontSize="small" />
                            </Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                              2. Business Document Verification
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
                                sx={{ bgcolor: '#ffffff' }}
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
                                placeholder={(DOC_META[form.verificationDocType] || DOC_META.GST).placeholder}
                                helperText={(DOC_META[form.verificationDocType] || DOC_META.GST).hint}
                                value={form.verificationDocNumber}
                                onChange={handleChange('verificationDocNumber')}
                                sx={{ bgcolor: '#ffffff' }}
                              />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 4 }}>
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                                <Button
                                  component="label"
                                  variant="outlined"
                                  size="small"
                                  startIcon={<CloudUploadIcon />}
                                  sx={{ bgcolor: '#ffffff', borderColor: '#fdba74', color: '#ea580c' }}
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

                        {/* Section 3: Primary Admin */}
                        <Box>
                          <Stack
                            direction="row"
                            sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1.5 }}
                            useFlexGap
                          >
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Box sx={{ width: 28, height: 28, borderRadius: 1.5, bgcolor: '#fff7ed', color: '#ea580c', display: 'grid', placeItems: 'center' }}>
                                <PersonIcon fontSize="small" />
                              </Box>
                              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                3. Primary Company Admin Account
                              </Typography>
                            </Stack>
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
                              label="Use Company Email for Login"
                            />
                          </Stack>
                          <Grid container spacing={2}>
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
                              <PasswordStrengthField
                                label="Admin Password"
                                autoComplete="new-password"
                                required
                                fullWidth
                                value={form.password}
                                onChange={handleChange('password')}
                              />
                            </Grid>
                          </Grid>
                        </Box>

                        <Divider />

                        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5 }}>
                          <Button component={RouterLink} to="/login" color="inherit" sx={{ fontWeight: 600 }}>
                            Already have an account? Sign In
                          </Button>
                          <Button
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={submitting}
                            sx={{
                              px: 3.5,
                              py: 1.25,
                              borderRadius: 2.5,
                              background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                              boxShadow: '0 8px 20px rgba(249, 115, 22, 0.28)',
                            }}
                          >
                            {submitting ? 'Verifying & Activating...' : 'Verify Documents & Start CRM'}
                          </Button>
                        </Stack>
                      </Stack>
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
                            required
                            fullWidth
                            placeholder={(DOC_META[pendingForm.verificationDocType] || DOC_META.GST).placeholder}
                            helperText={(DOC_META[pendingForm.verificationDocType] || DOC_META.GST).hint}
                            error={Boolean(
                              pendingForm.verificationDocNumber &&
                                getDocumentNumberError(
                                  pendingForm.verificationDocType,
                                  pendingForm.verificationDocNumber,
                                ),
                            )}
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
                          <Stack direction={{ xs: 'column-reverse', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, gap: 1.5, pt: 1 }}>
                            <Button component={RouterLink} to="/login" color="inherit" sx={{ fontWeight: 600 }}>
                              Back to Sign In
                            </Button>
                            <Button
                              type="submit"
                              variant="contained"
                              size="large"
                              disabled={submitting}
                              sx={{
                                px: 3.5,
                                borderRadius: 2.5,
                                background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                              }}
                            >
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
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}
