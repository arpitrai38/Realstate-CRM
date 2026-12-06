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
import { bookingsApi, customersApi, employeesApi, propertiesApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const STATUS_COLOR = {
  'Pending Approval': 'warning',
  Confirmed: 'primary',
  Closed: 'success',
  Cancelled: 'error',
}

const EMPTY_BOOKING = {
  customerId: '',
  propertyId: '',
  salesExecutiveId: '',
  negotiatedPrice: 0,
  discountAmount: 0,
  tokenAmount: 0,
  notes: '',
}

export default function BookingsPage() {
  const { hasPermission } = useAuth()
  const [bookings, setBookings] = useState([])
  const [summary, setSummary] = useState({ total: 0, pendingApproval: 0, confirmed: 0, closed: 0, totalDealValue: 0 })
  const [customers, setCustomers] = useState([])
  const [properties, setProperties] = useState([])
  const [employees, setEmployees] = useState([])
  const [openCreate, setOpenCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_BOOKING)
  const [negotiationDialog, setNegotiationDialog] = useState({ open: false, booking: null, offeredPrice: '', note: '' })
  const [receiptData, setReceiptData] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [list, sum, custList, propList, empList] = await Promise.all([
        bookingsApi.list(),
        bookingsApi.getSummary(),
        customersApi.list().catch(() => []),
        propertiesApi.list({ status: 'Available' }).catch(() => []),
        employeesApi.list().catch(() => []),
      ])
      setBookings(list)
      setSummary(sum)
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

  const handlePropertySelect = (propertyId) => {
    const prop = properties.find((p) => p._id === propertyId)
    setForm((p) => ({
      ...p,
      propertyId,
      negotiatedPrice: prop ? prop.price : 0,
    }))
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await bookingsApi.create({
        ...form,
        negotiatedPrice: Number(form.negotiatedPrice) || 0,
        discountAmount: Number(form.discountAmount) || 0,
        tokenAmount: Number(form.tokenAmount) || 0,
        salesExecutiveId: form.salesExecutiveId || undefined,
      })
      setOpenCreate(false)
      setForm(EMPTY_BOOKING)
      setSuccess('Booking created & property reserved.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleNegotiate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await bookingsApi.addNegotiation(negotiationDialog.booking._id, {
        offeredPrice: Number(negotiationDialog.offeredPrice),
        note: negotiationDialog.note,
      })
      setNegotiationDialog({ open: false, booking: null, offeredPrice: '', note: '' })
      setSuccess('Negotiation recorded.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const finalPayablePreview = Math.max(
    0,
    (Number(form.negotiatedPrice) || 0) - (Number(form.discountAmount) || 0),
  )

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Bookings & Deal Management
          </Typography>
        </Box>
        {hasPermission('bookings', 'create') && (
          <Button variant="contained" onClick={() => setOpenCreate(true)}>
            + Create Booking
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Total Bookings', value: summary.total },
          { label: 'Pending Approval', value: summary.pendingApproval },
          { label: 'Confirmed / Closed', value: summary.confirmed + summary.closed },
          { label: 'Active Deal Value', value: `₹${Number(summary.totalDealValue || 0).toLocaleString('en-IN')}` },
        ].map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {kpi.label}
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 800, mt: 0.5 }}>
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
                <TableCell>Booking ID</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Property</TableCell>
                <TableCell>Payable / Token</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {bookings.map((b) => (
                <TableRow key={b._id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{b.bookingCode}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>{b.receiptNumber || 'Draft'}</Typography>
                  </TableCell>
                  <TableCell>{b.customerId?.name || '—'}</TableCell>
                  <TableCell>{b.propertyId?.title || '—'}</TableCell>
                  <TableCell>
                    ₹{Number(b.finalPayableAmount || 0).toLocaleString('en-IN')}
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      Token: ₹{Number(b.tokenAmount || 0).toLocaleString('en-IN')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip size="small" label={b.status} color={STATUS_COLOR[b.status] || 'default'} />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                      <Button
                        size="small"
                        onClick={async () => {
                          try {
                            const data = await bookingsApi.getReceipt(b._id)
                            setReceiptData(data)
                          } catch (err) {
                            setError(err.message)
                          }
                        }}
                      >
                        Receipt
                      </Button>
                      {['Pending Approval', 'Confirmed'].includes(b.status) && (
                        <Button
                          size="small"
                          onClick={() =>
                            setNegotiationDialog({
                              open: true,
                              booking: b,
                              offeredPrice: b.negotiatedPrice,
                              note: '',
                            })
                          }
                        >
                          Negotiate
                        </Button>
                      )}
                      {b.status === 'Pending Approval' && hasPermission('bookings', 'approve') && (
                        <Button
                          size="small"
                          color="primary"
                          variant="outlined"
                          onClick={async () => {
                            try {
                              await bookingsApi.approve(b._id)
                              setSuccess('Booking approved.')
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Approve
                        </Button>
                      )}
                      {b.status === 'Confirmed' && hasPermission('bookings', 'approve') && (
                        <Button
                          size="small"
                          color="success"
                          variant="contained"
                          onClick={async () => {
                            try {
                              await bookingsApi.closeDeal(b._id)
                              setSuccess('Deal closed & property marked Sold/Rented.')
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Close Deal
                        </Button>
                      )}
                      {['Pending Approval', 'Confirmed'].includes(b.status) && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await bookingsApi.cancel(b._id, {
                                reason: 'Cancelled from Bookings Console',
                                refundAmount: b.tokenAmount,
                              })
                              setSuccess('Booking cancelled & property released.')
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Cancel
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))}
              {bookings.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>No bookings created yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create Property Booking</DialogTitle>
        <Box component="form" onSubmit={handleCreate}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select required label="Customer" fullWidth value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}>
                  {customers.map((c) => (
                    <MenuItem key={c._id} value={c._id}>{c.name} ({c.customerCode})</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select required label="Available Property" fullWidth value={form.propertyId} onChange={(e) => handlePropertySelect(e.target.value)}>
                  {properties.map((p) => (
                    <MenuItem key={p._id} value={p._id}>{p.title} (₹{Number(p.price).toLocaleString('en-IN')})</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Negotiated Price" type="number" required fullWidth value={form.negotiatedPrice} onChange={(e) => setForm((p) => ({ ...p, negotiatedPrice: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Discount" type="number" fullWidth value={form.discountAmount} onChange={(e) => setForm((p) => ({ ...p, discountAmount: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Token Amount" type="number" fullWidth value={form.tokenAmount} onChange={(e) => setForm((p) => ({ ...p, tokenAmount: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField select label="Sales Executive" fullWidth value={form.salesExecutiveId} onChange={(e) => setForm((p) => ({ ...p, salesExecutiveId: e.target.value }))}>
                  <MenuItem value="">Default</MenuItem>
                  {employees.map((e) => (
                    <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Alert severity="info">
                  Final Payable Deal Value: <strong>₹{finalPayablePreview.toLocaleString('en-IN')}</strong>
                </Alert>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Confirm Reservation</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={negotiationDialog.open} onClose={() => setNegotiationDialog((p) => ({ ...p, open: false }))} fullWidth maxWidth="xs">
        <DialogTitle>Update Negotiation ({negotiationDialog.booking?.bookingCode})</DialogTitle>
        <Box component="form" onSubmit={handleNegotiate}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField
                label="New Offered Price"
                type="number"
                required
                fullWidth
                value={negotiationDialog.offeredPrice}
                onChange={(e) => setNegotiationDialog((p) => ({ ...p, offeredPrice: e.target.value }))}
              />
              <TextField
                label="Negotiation Note"
                fullWidth
                value={negotiationDialog.note}
                onChange={(e) => setNegotiationDialog((p) => ({ ...p, note: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setNegotiationDialog((p) => ({ ...p, open: false }))}>Cancel</Button>
            <Button type="submit" variant="contained">Save Offer</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(receiptData)} onClose={() => setReceiptData(null)} fullWidth maxWidth="sm">
        <DialogTitle>Booking Receipt & Agreement Summary</DialogTitle>
        <DialogContent dividers>
          {receiptData && (
            <Stack spacing={1.5}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{receiptData.company?.name}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                GST: {receiptData.company?.gstNumber || 'N/A'} · Receipt: {receiptData.receiptNumber} · Agreement: {receiptData.agreementNumber}
              </Typography>
              <Divider />
              <Typography variant="body2"><strong>Customer:</strong> {receiptData.booking.customerId?.name} ({receiptData.booking.customerId?.phone})</Typography>
              <Typography variant="body2"><strong>Property:</strong> {receiptData.booking.propertyId?.title} ({receiptData.booking.propertyId?.propertyCode})</Typography>
              <Typography variant="body2"><strong>Negotiated Price:</strong> ₹{Number(receiptData.booking.negotiatedPrice).toLocaleString('en-IN')}</Typography>
              <Typography variant="body2"><strong>Discount:</strong> ₹{Number(receiptData.booking.discountAmount).toLocaleString('en-IN')}</Typography>
              <Typography variant="body2"><strong>Token Paid:</strong> ₹{Number(receiptData.booking.tokenAmount).toLocaleString('en-IN')}</Typography>
              <Typography variant="h6" sx={{ color: 'primary.main' }}>
                Final Payable: ₹{Number(receiptData.booking.finalPayableAmount).toLocaleString('en-IN')}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => window.print()}>Print</Button>
          <Button onClick={() => setReceiptData(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
