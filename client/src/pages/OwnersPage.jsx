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
import { ownersApi, resolveAssetUrl } from '../api/client.js'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import { useAuth } from '../context/useAuth.js'

const EMPTY_OWNER = {
  name: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  ownershipType: 'Individual',
  panNumber: '',
  aadhaarLast4: '',
  kycStatus: 'pending',
  bankName: '',
  upiId: '',
  notes: '',
}

export default function OwnersPage() {
  const { hasPermission } = useAuth()
  const [owners, setOwners] = useState([])
  const [search, setSearch] = useState('')
  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_OWNER)
  const [details, setDetails] = useState(null)
  const [commNote, setCommNote] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadOwners = useCallback(async () => {
    try {
      const list = await ownersApi.list(search ? { search } : {})
      setOwners(list)
    } catch (err) {
      setError(err.message)
    }
  }, [search])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOwners()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadOwners])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_OWNER)
    setOpenForm(true)
  }

  const openEdit = (owner) => {
    setEditingId(owner._id)
    setForm({
      name: owner.name || '',
      phone: owner.phone || '',
      email: owner.email || '',
      city: owner.city || '',
      address: owner.address || '',
      ownershipType: owner.ownershipType || 'Individual',
      panNumber: owner.kyc?.panNumber || '',
      aadhaarLast4: owner.kyc?.aadhaarLast4 || '',
      kycStatus: owner.kyc?.kycStatus || 'pending',
      bankName: owner.paymentDetails?.bankName || '',
      upiId: owner.paymentDetails?.upiId || '',
      notes: owner.notes || '',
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
      ownershipType: form.ownershipType,
      kyc: {
        panNumber: form.panNumber,
        aadhaarLast4: form.aadhaarLast4,
        kycStatus: form.kycStatus,
      },
      paymentDetails: {
        bankName: form.bankName,
        upiId: form.upiId,
      },
      notes: form.notes,
    }

    try {
      if (editingId) {
        await ownersApi.update(editingId, payload)
        setSuccess('Owner updated.')
      } else {
        await ownersApi.create(payload)
        setSuccess('Property owner added.')
      }
      setOpenForm(false)
      await loadOwners()
    } catch (err) {
      setError(err.message)
    }
  }

  const openOwnerDetails = async (id) => {
    try {
      const res = await ownersApi.getDetails(id)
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
            Property Owners & KYC
          </Typography>
        </Box>
        {hasPermission('owners', 'create') && (
          <Button variant="contained" onClick={openCreate}>
            + Add Owner
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Card variant="outlined">
        <CardContent sx={{ p: { xs: 1.75, sm: 2 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
            <ExecutiveSearchField
              aria-label="Search owners by name, phone, email, or city"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              sx={{ maxWidth: { sm: 420 } }}
            />
            <Chip
              size="small"
              variant="outlined"
              label={`${owners.length} Owners`}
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
                <TableCell>Owner</TableCell>
                <TableCell>Ownership</TableCell>
                <TableCell>City</TableCell>
                <TableCell>Properties</TableCell>
                <TableCell>KYC Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {owners.map((owner) => (
                <TableRow key={owner._id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{owner.name}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {owner.phone} {owner.email ? `· ${owner.email}` : ''}
                    </Typography>
                  </TableCell>
                  <TableCell>{owner.ownershipType}</TableCell>
                  <TableCell>{owner.city || '—'}</TableCell>
                  <TableCell>{owner.propertiesCount || 0}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={owner.kyc?.kycStatus || 'pending'}
                      color={owner.kyc?.kycStatus === 'verified' ? 'success' : 'warning'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                      <Button size="small" onClick={() => openOwnerDetails(owner._id)}>
                        Portfolio
                      </Button>
                      {hasPermission('owners', 'edit') && (
                        <Button size="small" onClick={() => openEdit(owner)}>
                          Edit
                        </Button>
                      )}
                      {hasPermission('owners', 'delete') && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await ownersApi.remove(owner._id)
                              setSuccess('Owner deleted.')
                              await loadOwners()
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
              {owners.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No property owners added yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Property Owner' : 'Add Property Owner'}</DialogTitle>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Owner Name" required fullWidth value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Phone" required fullWidth value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Email" type="email" fullWidth value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="City" fullWidth value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Ownership Type" fullWidth value={form.ownershipType} onChange={(e) => setForm((p) => ({ ...p, ownershipType: e.target.value }))}>
                  {['Individual', 'Joint', 'Builder', 'Company'].map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="KYC Status" fullWidth value={form.kycStatus} onChange={(e) => setForm((p) => ({ ...p, kycStatus: e.target.value }))}>
                  {['pending', 'verified', 'rejected'].map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="PAN Number" fullWidth value={form.panNumber} onChange={(e) => setForm((p) => ({ ...p, panNumber: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Aadhaar Last 4 Digits" fullWidth value={form.aadhaarLast4} onChange={(e) => setForm((p) => ({ ...p, aadhaarLast4: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Bank Name" fullWidth value={form.bankName} onChange={(e) => setForm((p) => ({ ...p, bankName: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="UPI ID" fullWidth value={form.upiId} onChange={(e) => setForm((p) => ({ ...p, upiId: e.target.value }))} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingId ? 'Save Changes' : 'Create Owner'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(details)} onClose={() => setDetails(null)} fullWidth maxWidth="sm">
        <DialogTitle>{details?.owner?.name} — Portfolio & History</DialogTitle>
        <DialogContent dividers>
          {details && (
            <Stack spacing={2}>
              <Typography variant="body2">
                Properties: {details.stats.totalProperties} · Available: {details.stats.availableProperties} · Inquiries: {details.stats.inquiriesCount}
              </Typography>

              <Divider />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Linked Properties</Typography>
              {details.properties.map((p) => (
                <Stack key={p._id} direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography variant="body2">{p.title} ({p.propertyCode})</Typography>
                  <Chip size="small" label={p.status} />
                </Stack>
              ))}
              {details.properties.length === 0 && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>No properties linked yet.</Typography>
              )}

              <Divider />
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  Owner Documents ({details.owner.documents?.length || 0})
                </Typography>
                {hasPermission('owners', 'edit') && (
                  <Button component="label" size="small" variant="outlined">
                    Upload Doc
                    <input
                      type="file"
                      hidden
                      accept=".pdf,image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0]
                        e.target.value = ''
                        if (!f) return
                        try {
                          await ownersApi.uploadDocument(details.owner._id, f, {
                            title: f.name,
                            category: 'KYC',
                          })
                          setSuccess('Owner document uploaded.')
                          await openOwnerDetails(details.owner._id)
                        } catch (err) {
                          setError(err.message)
                        }
                      }}
                    />
                  </Button>
                )}
              </Stack>
              {(details.owner.documents || []).length > 0 && (
                <Stack spacing={0.5}>
                  {details.owner.documents.map((doc, idx) => (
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
                      await ownersApi.addCommunication(details.owner._id, {
                        channel: 'Note',
                        summary: commNote,
                      })
                      setCommNote('')
                      await openOwnerDetails(details.owner._id)
                    } catch (err) {
                      setError(err.message)
                    }
                  }}
                >
                  Log
                </Button>
              </Stack>

              <Stack spacing={1}>
                {(details.owner.communicationHistory || []).map((entry, idx) => (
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
