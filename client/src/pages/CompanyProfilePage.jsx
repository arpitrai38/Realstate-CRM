import { useCallback, useEffect, useState } from 'react'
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
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { companyApi, resolveAssetUrl } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export default function CompanyProfilePage() {
  const { hasPermission } = useAuth()
  const [data, setData] = useState(null)
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    gstNumber: '',
  })
  const [docTitle, setDocTitle] = useState('')
  const [docCategory, setDocCategory] = useState('Registration')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadProfile = useCallback(async () => {
    try {
      const res = await companyApi.getProfile()
      setData(res)
      setForm({
        name: res.company.name || '',
        phone: res.company.phone || '',
        address: res.company.address || '',
        city: res.company.city || '',
        state: res.company.state || '',
        pinCode: res.company.pinCode || '',
        gstNumber: res.company.gstNumber || '',
      })
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProfile()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadProfile])

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await companyApi.updateProfile(form)
      setSuccess('Company profile updated.')
      await loadProfile()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setSuccess('')
    try {
      await companyApi.uploadLogo(file)
      setSuccess('Company logo updated.')
      await loadProfile()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    setSuccess('')
    try {
      await companyApi.uploadDocument(file, {
        title: docTitle || file.name,
        category: docCategory,
      })
      setDocTitle('')
      setSuccess('Company document uploaded.')
      await loadProfile()
    } catch (err) {
      setError(err.message)
    }
  }

  const limits = data?.company?.usageLimits || {}
  const usage = data?.usage || {}

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Company Management & Usage
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
                <Avatar
                  src={resolveAssetUrl(data?.company?.logoUrl) || undefined}
                  sx={{ width: 64, height: 64, bgcolor: 'primary.main' }}
                >
                  {data?.company?.name?.[0] || 'C'}
                </Avatar>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    {data?.company?.name || 'Company'}
                  </Typography>
                  <Button component="label" size="small" variant="outlined" sx={{ mt: 0.5 }}>
                    Upload Logo
                    <input type="file" hidden accept="image/*" onChange={handleLogoUpload} />
                  </Button>
                </Box>
              </Stack>

              <Box component="form" onSubmit={handleSave}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Company Name"
                      fullWidth
                      required
                      value={form.name}
                      onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="Phone"
                      fullWidth
                      required
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="GST Number"
                      fullWidth
                      value={form.gstNumber}
                      onChange={(e) => setForm((p) => ({ ...p, gstNumber: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="PIN Code"
                      fullWidth
                      value={form.pinCode}
                      onChange={(e) => setForm((p) => ({ ...p, pinCode: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      label="Address"
                      fullWidth
                      value={form.address}
                      onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="City"
                      fullWidth
                      value={form.city}
                      onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      label="State"
                      fullWidth
                      value={form.state}
                      onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                    />
                  </Grid>
                  {hasPermission('settings', 'edit') && (
                    <Grid size={{ xs: 12 }}>
                      <Button type="submit" variant="contained">
                        Save Company Profile
                      </Button>
                    </Grid>
                  )}
                </Grid>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2.5}>
            <Card variant="outlined">
              <CardContent>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Subscription Usage
                  </Typography>
                  <Chip size="small" color="primary" label={data?.company?.subscriptionPlan || 'free_trial'} />
                </Stack>
                <Stack spacing={1.5}>
                  {[
                    { label: 'Branches', used: usage.branches || 0, max: limits.maxBranches || 3 },
                    { label: 'Employees', used: usage.employees || 0, max: limits.maxEmployees || 15 },
                    { label: 'Properties', used: usage.properties || 0, max: limits.maxProperties || 100 },
                    { label: 'Leads', used: usage.leads || 0, max: limits.maxLeads || 500 },
                  ].map((item) => (
                    <Box key={item.label}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2">{item.label}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {item.used} / {item.max}
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(100, Math.round((item.used / Math.max(1, item.max)) * 100))}
                      />
                    </Box>
                  ))}
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Company Documents
                </Typography>
                <Stack spacing={1.5} sx={{ mb: 2 }}>
                  <TextField
                    size="small"
                    label="Document Title"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                  />
                  <Stack direction="row" spacing={1}>
                    <TextField
                      select
                      size="small"
                      label="Category"
                      value={docCategory}
                      onChange={(e) => setDocCategory(e.target.value)}
                      sx={{ flexGrow: 1 }}
                    >
                      {['Registration', 'GST', 'PAN', 'RERA', 'Agreement', 'Other'].map((cat) => (
                        <MenuItem key={cat} value={cat}>
                          {cat}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Button component="label" variant="outlined">
                      Upload
                      <input type="file" hidden accept=".pdf,image/*" onChange={handleDocUpload} />
                    </Button>
                  </Stack>
                </Stack>

                <Stack spacing={1}>
                  {(data?.company?.documents || []).map((doc) => (
                    <Stack
                      key={doc._id}
                      direction="row"
                      sx={{ justifyContent: 'space-between', alignItems: 'center', py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}
                    >
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {doc.title}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                          {doc.category}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1}>
                        <Button size="small" href={resolveAssetUrl(doc.fileUrl)} target="_blank">
                          View
                        </Button>
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await companyApi.deleteDocument(doc._id)
                              setSuccess('Document removed.')
                              await loadProfile()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Remove
                        </Button>
                      </Stack>
                    </Stack>
                  ))}
                  {(!data?.company?.documents || data.company.documents.length === 0) && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No company documents uploaded yet.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  )
}
