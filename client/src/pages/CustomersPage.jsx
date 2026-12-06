import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { customersApi, resolveAssetUrl } from '../api/client.js'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import { useAuth } from '../context/useAuth.js'

const EMPTY_CUSTOMER = {
  name: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  budget: '',
  preferredPropertyType: '',
  preferredLocation: '',
  panNumber: '',
  aadhaarLast4: '',
  kycStatus: 'pending',
  notes: '',
}

export default function CustomersPage() {
  const { hasPermission } = useAuth()
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_CUSTOMER)
  const [details, setDetails] = useState(null)
  const [commNote, setCommNote] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadCustomers = useCallback(async () => {
    try {
      const list = await customersApi.list(search ? { search } : {})
      setCustomers(list)
    } catch (err) {
      setError(err.message)
    }
  }, [search])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadCustomers])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_CUSTOMER)
    setOpenForm(true)
  }

  const openEdit = (c) => {
    setEditingId(c._id)
    setForm({
      name: c.name || '',
      phone: c.phone || '',
      email: c.email || '',
      city: c.city || '',
      address: c.address || '',
      budget: c.budget || '',
      preferredPropertyType: c.preferredPropertyType || '',
      preferredLocation: c.preferredLocation || '',
      panNumber: c.kyc?.panNumber || '',
      aadhaarLast4: c.kyc?.aadhaarLast4 || '',
      kycStatus: c.kyc?.kycStatus || 'pending',
      notes: c.notes || '',
    })
    setOpenForm(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const payload = {
      name: form.name,
      phone: form.phone,
      email: form.email,
      city: form.city,
      address: form.address,
      budget: Number(form.budget) || 0,
      preferredPropertyType: form.preferredPropertyType,
      preferredLocation: form.preferredLocation,
      kyc: {
        panNumber: form.panNumber,
        aadhaarLast4: form.aadhaarLast4,
        kycStatus: form.kycStatus,
      },
      notes: form.notes,
    }

    try {
      if (editingId) {
        await customersApi.update(editingId, payload)
        setSuccess('Customer updated.')
      } else {
        await customersApi.create(payload)
        setSuccess('Customer added.')
      }
      setOpenForm(false)
      await loadCustomers()
    } catch (err) {
      setError(err.message)
    }
  }

  const openDetails = async (id) => {
    try {
      const res = await customersApi.getDetails(id)
      setDetails(res)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Customer Management
          </Typography>
        </Box>
        {hasPermission('customers', 'create') && (
          <Button variant="contained" onClick={openCreate}>
            + Add Customer
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 1.75, sm: 2 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
            <ExecutiveSearchField
              aria-label="Search customers by name, phone, email, or code"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              sx={{ maxWidth: { sm: 420 } }}
            />
            <Chip
              size="small"
              variant="outlined"
              label={`${customers.length} Customers`}
              sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' }, fontWeight: 700 }}
            />
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Customer</TableCell>
                <TableCell>Code</TableCell>
                <TableCell>Preferences</TableCell>
                <TableCell>Budget</TableCell>
                <TableCell>KYC</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {customers.map((c) => (
                <TableRow key={c._id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.name}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {c.phone} {c.email ? `· ${c.email}` : ''}
                    </Typography>
                  </TableCell>
                  <TableCell>{c.customerCode}</TableCell>
                  <TableCell>{c.preferredPropertyType || '—'} · {c.preferredLocation || c.city || '—'}</TableCell>
                  <TableCell>₹{Number(c.budget || 0).toLocaleString('en-IN')}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={c.kyc?.kycStatus || 'pending'}
                      color={c.kyc?.kycStatus === 'verified' ? 'success' : 'warning'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                      <Button size="small" onClick={() => openDetails(c._id)}>360° View</Button>
                      {hasPermission('customers', 'edit') && (
                        <Button size="small" onClick={() => openEdit(c)}>Edit</Button>
                      )}
                      {hasPermission('customers', 'delete') && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await customersApi.remove(c._id)
                              setSuccess('Customer removed.')
                              await loadCustomers()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Delete
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {customers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No customers found. Convert a lead or add a customer directly.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Customer' : 'Add Customer'}</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Name" required fullWidth value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Phone" required fullWidth value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Email" type="email" fullWidth value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Budget (INR)" type="number" fullWidth value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Preferred Property Type" fullWidth value={form.preferredPropertyType} onChange={(e) => setForm((p) => ({ ...p, preferredPropertyType: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Preferred Location" fullWidth value={form.preferredLocation} onChange={(e) => setForm((p) => ({ ...p, preferredLocation: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="PAN Number" fullWidth value={form.panNumber} onChange={(e) => setForm((p) => ({ ...p, panNumber: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Aadhaar Last 4" fullWidth value={form.aadhaarLast4} onChange={(e) => setForm((p) => ({ ...p, aadhaarLast4: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField select label="KYC Status" fullWidth value={form.kycStatus} onChange={(e) => setForm((p) => ({ ...p, kycStatus: e.target.value }))}>
                  {['pending', 'verified', 'rejected'].map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button type="submit" variant="contained">{editingId ? 'Save Changes' : 'Create Customer'}</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(details)} onClose={() => setDetails(null)} fullWidth maxWidth="sm">
        <DialogTitle>{details?.customer?.name} ({details?.customer?.customerCode})</DialogTitle>
        <DialogContent dividers>
          {details && (
            <Stack spacing={2}>
              <Typography variant="body2">
                Phone: {details.customer.phone} · Budget: ₹{Number(details.customer.budget || 0).toLocaleString('en-IN')}
              </Typography>
              <Divider />
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  KYC Documents ({details.customer.kyc?.documents?.length || 0})
                </Typography>
                {hasPermission('customers', 'edit') && (
                  <Button component="label" size="small" variant="outlined">
                    Upload KYC Doc
                    <input
                      type="file"
                      hidden
                      accept=".pdf,image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0]
                        e.target.value = ''
                        if (!f) return
                        try {
                          await customersApi.uploadDocument(details.customer._id, f, {
                            title: f.name,
                            category: 'KYC',
                          })
                          setSuccess('Customer KYC document uploaded.')
                          await openDetails(details.customer._id)
                        } catch (err) {
                          setError(err.message)
                        }
                      }}
                    />
                  </Button>
                )}
              </Stack>
              {(details.customer.kyc?.documents || []).length > 0 && (
                <Stack spacing={0.5}>
                  {details.customer.kyc.documents.map((doc, idx) => (
                    <Stack key={idx} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption">{doc.title} ({doc.category})</Typography>
                      <Button size="small" href={resolveAssetUrl(doc.fileUrl)} target="_blank">View</Button>
                    </Stack>
                  ))}
                </Stack>
              )}
              <Divider />
              <Stack direction="row" spacing={1}>
                <TextField
                  size="small"
                  fullWidth
                  label="Add communication note..."
                  value={commNote}
                  onChange={(e) => setCommNote(e.target.value)}
                />
                <Button
                  variant="outlined"
                  onClick={async () => {
                    if (!commNote.trim()) return
                    try {
                      await customersApi.addCommunication(details.customer._id, {
                        channel: 'Note',
                        summary: commNote,
                      })
                      setCommNote('')
                      await openDetails(details.customer._id)
                    } catch (err) {
                      setError(err.message)
                    }
                  }}
                >
                  Log
                </Button>
              </Stack>
              <Stack spacing={1}>
                {(details.customer.communicationHistory || []).map((entry, idx) => (
                  <Box key={idx} sx={{ p: 1, borderRadius: 2, bgcolor: 'background.default' }}>
                    <Typography variant="body2">{entry.summary}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {entry.channel} · {new Date(entry.loggedAt).toLocaleString()}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetails(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
