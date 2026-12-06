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
  Grid,
  MenuItem,
  Rating,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { customersApi, employeesApi, leadsApi, propertiesApi, siteVisitsApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const VISIT_COLOR = {
  Scheduled: 'info',
  Confirmed: 'primary',
  Rescheduled: 'warning',
  'Checked In': 'secondary',
  Completed: 'success',
  Cancelled: 'error',
}

const EMPTY_VISIT = {
  leadId: '',
  customerId: '',
  propertyId: '',
  salesExecutiveId: '',
  scheduledAt: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
  visitNotes: '',
}

export default function SiteVisitsPage() {
  const { hasPermission } = useAuth()
  const [visits, setVisits] = useState([])
  const [summary, setSummary] = useState({ total: 0, scheduled: 0, confirmed: 0, completed: 0 })
  const [leads, setLeads] = useState([])
  const [customers, setCustomers] = useState([])
  const [properties, setProperties] = useState([])
  const [employees, setEmployees] = useState([])
  const [openSchedule, setOpenSchedule] = useState(false)
  const [form, setForm] = useState(EMPTY_VISIT)
  const [checkOutDialog, setCheckOutDialog] = useState({
    open: false,
    visit: null,
    interestRating: 4,
    customerFeedback: '',
    visitNotes: '',
    nextFollowUpDate: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [visitList, sum, leadList, custList, propList, empList] = await Promise.all([
        siteVisitsApi.list(),
        siteVisitsApi.getSummary(),
        leadsApi.list().catch(() => []),
        customersApi.list().catch(() => []),
        propertiesApi.list().catch(() => []),
        employeesApi.list().catch(() => []),
      ])
      setVisits(visitList)
      setSummary(sum)
      setLeads(leadList)
      setCustomers(custList)
      setProperties(propList)
      setEmployees(empList)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  const handleSchedule = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await siteVisitsApi.schedule({
        ...form,
        leadId: form.leadId || null,
        customerId: form.customerId || null,
        salesExecutiveId: form.salesExecutiveId || undefined,
      })
      setOpenSchedule(false)
      setForm(EMPTY_VISIT)
      setSuccess('Site visit scheduled.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckIn = async (visitId) => {
    setError('')
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            await siteVisitsApi.checkIn(visitId, {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
            })
            setSuccess('Checked in to site visit.')
            await loadAll()
          },
          async () => {
            await siteVisitsApi.checkIn(visitId)
            setSuccess('Checked in to site visit.')
            await loadAll()
          },
          { timeout: 4000 },
        )
      } else {
        await siteVisitsApi.checkIn(visitId)
        setSuccess('Checked in to site visit.')
        await loadAll()
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckOut = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await siteVisitsApi.checkOut(checkOutDialog.visit._id, {
        interestRating: checkOutDialog.interestRating,
        customerFeedback: checkOutDialog.customerFeedback,
        visitNotes: checkOutDialog.visitNotes,
        nextFollowUpDate: checkOutDialog.nextFollowUpDate || null,
      })
      setCheckOutDialog({
        open: false,
        visit: null,
        interestRating: 4,
        customerFeedback: '',
        visitNotes: '',
        nextFollowUpDate: '',
      })
      setSuccess('Site visit completed with feedback.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Site Visit Management
          </Typography>
        </Box>
        {hasPermission('site_visits', 'create') && (
          <Button variant="contained" onClick={() => setOpenSchedule(true)}>
            + Schedule Site Visit
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Total Visits', value: summary.total },
          { label: 'Scheduled / Rescheduled', value: summary.scheduled },
          { label: 'Confirmed / Active', value: summary.confirmed },
          { label: 'Completed', value: summary.completed },
        ].map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {kpi.label}
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>
                  {kpi.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Visit ID</TableCell>
                <TableCell>Prospect / Customer</TableCell>
                <TableCell>Property</TableCell>
                <TableCell>Scheduled</TableCell>
                <TableCell>Executive</TableCell>
                <TableCell>Status / Rating</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visits.map((v) => {
                const mapQuery =
                  v.propertyId?.latitude != null && v.propertyId?.longitude != null
                    ? `${v.propertyId.latitude},${v.propertyId.longitude}`
                    : `${v.propertyId?.location || ''} ${v.propertyId?.city || ''}`

                return (
                  <TableRow key={v._id} hover>
                    <TableCell>{v.visitCode}</TableCell>
                    <TableCell>
                      {v.customerId?.name || v.leadId?.name || '—'}
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        {v.customerId?.phone || v.leadId?.phone || ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {v.propertyId?.title}
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        {v.propertyId?.location}
                      </Typography>
                    </TableCell>
                    <TableCell>{new Date(v.scheduledAt).toLocaleString()}</TableCell>
                    <TableCell>{v.salesExecutiveId?.name || '—'}</TableCell>
                    <TableCell>
                      <Stack spacing={0.5} sx={{ alignItems: 'flex-start' }}>
                        <Chip size="small" label={v.status} color={VISIT_COLOR[v.status] || 'default'} />
                        {v.interestRating > 0 && <Rating size="small" value={v.interestRating} readOnly />}
                      </Stack>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                        <Button
                          size="small"
                          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`}
                          target="_blank"
                        >
                          Navigate
                        </Button>
                        {['Scheduled', 'Rescheduled'].includes(v.status) && (
                          <Button
                            size="small"
                            onClick={async () => {
                              try {
                                await siteVisitsApi.updateStatus(v._id, { status: 'Confirmed' })
                                setSuccess('Site visit confirmed.')
                                await loadAll()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            Confirm
                          </Button>
                        )}
                        {['Scheduled', 'Confirmed', 'Rescheduled'].includes(v.status) && (
                          <Button size="small" variant="outlined" onClick={() => handleCheckIn(v._id)}>
                            Check In
                          </Button>
                        )}
                        {['Scheduled', 'Confirmed', 'Rescheduled', 'Checked In'].includes(v.status) && (
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            onClick={() =>
                              setCheckOutDialog({
                                open: true,
                                visit: v,
                                interestRating: 4,
                                customerFeedback: '',
                                visitNotes: v.visitNotes || '',
                                nextFollowUpDate: '',
                              })
                            }
                          >
                            Check Out
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                )
              })}
              {visits.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>No site visits scheduled yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openSchedule} onClose={() => setOpenSchedule(false)} fullWidth maxWidth="sm">
        <DialogTitle>Schedule Site Visit</DialogTitle>
        <Box component="form" onSubmit={handleSchedule}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Lead" fullWidth value={form.leadId} onChange={(e) => setForm((p) => ({ ...p, leadId: e.target.value }))}>
                  <MenuItem value="">None</MenuItem>
                  {leads.map((l) => (
                    <MenuItem key={l._id} value={l._id}>{l.name} ({l.leadCode})</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Or Customer" fullWidth value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}>
                  <MenuItem value="">None</MenuItem>
                  {customers.map((c) => (
                    <MenuItem key={c._id} value={c._id}>{c.name} ({c.customerCode})</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField select required label="Property" fullWidth value={form.propertyId} onChange={(e) => setForm((p) => ({ ...p, propertyId: e.target.value }))}>
                  {properties.map((p) => (
                    <MenuItem key={p._id} value={p._id}>{p.title} ({p.propertyCode})</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Sales Executive" fullWidth value={form.salesExecutiveId} onChange={(e) => setForm((p) => ({ ...p, salesExecutiveId: e.target.value }))}>
                  <MenuItem value="">Me</MenuItem>
                  {employees.map((e) => (
                    <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="datetime-local"
                  label="Visit Date & Time"
                  InputLabelProps={{ shrink: true }}
                  required
                  fullWidth
                  value={form.scheduledAt}
                  onChange={(e) => setForm((p) => ({ ...p, scheduledAt: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField label="Visit Notes" multiline rows={2} fullWidth value={form.visitNotes} onChange={(e) => setForm((p) => ({ ...p, visitNotes: e.target.value }))} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenSchedule(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Schedule Visit</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={checkOutDialog.open} onClose={() => setCheckOutDialog((p) => ({ ...p, open: false }))} fullWidth maxWidth="xs">
        <DialogTitle>Check Out & Feedback</DialogTitle>
        <Box component="form" onSubmit={handleCheckOut}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <Box>
                <Typography variant="body2" gutterBottom>Property Interest Rating</Typography>
                <Rating
                  value={checkOutDialog.interestRating}
                  onChange={(_, val) => setCheckOutDialog((p) => ({ ...p, interestRating: val || 0 }))}
                />
              </Box>
              <TextField
                label="Customer Feedback"
                multiline
                rows={2}
                fullWidth
                value={checkOutDialog.customerFeedback}
                onChange={(e) => setCheckOutDialog((p) => ({ ...p, customerFeedback: e.target.value }))}
              />
              <TextField
                type="datetime-local"
                label="Schedule Next Follow-up (optional)"
                InputLabelProps={{ shrink: true }}
                fullWidth
                value={checkOutDialog.nextFollowUpDate}
                onChange={(e) => setCheckOutDialog((p) => ({ ...p, nextFollowUpDate: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCheckOutDialog((p) => ({ ...p, open: false }))}>Cancel</Button>
            <Button type="submit" variant="contained" color="success">Complete Visit</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
