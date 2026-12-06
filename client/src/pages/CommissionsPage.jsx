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
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { bookingsApi, commissionsApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const COMM_COLOR = {
  'Pending Approval': 'warning',
  Approved: 'primary',
  Paid: 'success',
  Rejected: 'error',
}

export default function CommissionsPage() {
  const { hasPermission } = useAuth()
  const [summary, setSummary] = useState({
    pendingAmount: 0,
    approvedUnpaidAmount: 0,
    paidAmount: 0,
    totalSales: 0,
    forecastNextMonth: 0,
    leaderboard: [],
  })
  const [commissions, setCommissions] = useState([])
  const [bookings, setBookings] = useState([])
  const [openCalc, setOpenCalc] = useState(false)
  const [form, setForm] = useState({
    bookingId: '',
    ruleType: 'percentage',
    ratePercent: 2,
    fixedAmount: 0,
    incentiveAmount: 0,
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [sum, list, bookList] = await Promise.all([
        commissionsApi.getSummary(),
        commissionsApi.list(),
        bookingsApi.list().catch(() => []),
      ])
      setSummary(sum)
      setCommissions(list)
      setBookings(bookList)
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

  const handleCalculate = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await commissionsApi.calculate({
        ...form,
        ratePercent: Number(form.ratePercent) || 0,
        fixedAmount: Number(form.fixedAmount) || 0,
        incentiveAmount: Number(form.incentiveAmount) || 0,
      })
      setOpenCalc(false)
      setSuccess('Commission calculated and queued for approval.')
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
            Sales & Commission Management
          </Typography>
        </Box>
        {hasPermission('commissions', 'create') && (
          <Button variant="contained" onClick={() => setOpenCalc(true)}>
            + Calculate Commission
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Total Sales Value', value: `₹${Number(summary.totalSales).toLocaleString('en-IN')}` },
          { label: 'Pending / Approved Payouts', value: `₹${Number(summary.pendingAmount + summary.approvedUnpaidAmount).toLocaleString('en-IN')}` },
          { label: 'Paid Commissions', value: `₹${Number(summary.paidAmount).toLocaleString('en-IN')}` },
          { label: 'Next Month Forecast', value: `₹${Number(summary.forecastNextMonth).toLocaleString('en-IN')}` },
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

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card variant="outlined">
            <CardContent sx={{ p: 0, overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Booking / Property</TableCell>
                    <TableCell>Executive</TableCell>
                    <TableCell>Rule</TableCell>
                    <TableCell>Total Payout</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {commissions.map((c) => (
                    <TableRow key={c._id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{c.bookingId?.bookingCode}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>{c.propertyId?.title}</Typography>
                      </TableCell>
                      <TableCell>{c.salesExecutiveId?.name}</TableCell>
                      <TableCell>
                        {c.ruleType === 'fixed' ? 'Fixed' : `${c.ratePercent}%`}
                        {c.incentiveAmount > 0 ? ` + ₹${c.incentiveAmount} bonus` : ''}
                      </TableCell>
                      <TableCell>₹{Number(c.totalPayout).toLocaleString('en-IN')}</TableCell>
                      <TableCell>
                        <Chip size="small" label={c.status} color={COMM_COLOR[c.status] || 'default'} />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                          {c.status === 'Pending Approval' && hasPermission('commissions', 'approve') && (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={async () => {
                                try {
                                  await commissionsApi.approve(c._id)
                                  setSuccess('Commission approved.')
                                  await loadAll()
                                } catch (err) {
                                  setError(err.message)
                                }
                              }}
                            >
                              Approve
                            </Button>
                          )}
                          {c.status === 'Approved' && hasPermission('commissions', 'approve') && (
                            <Button
                              size="small"
                              color="success"
                              variant="contained"
                              onClick={async () => {
                                try {
                                  await commissionsApi.markPaid(c._id)
                                  setSuccess('Commission marked paid.')
                                  await loadAll()
                                } catch (err) {
                                  setError(err.message)
                                }
                              }}
                            >
                              Mark Paid
                            </Button>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                  {commissions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>No commissions calculated yet.</Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                Sales Performance Ranking
              </Typography>
              <Stack spacing={1.25}>
                {summary.leaderboard.map((emp, idx) => (
                  <Stack
                    key={emp._id}
                    direction="row"
                    sx={{ justifyContent: 'space-between', alignItems: 'center', py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}
                  >
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        #{idx + 1} {emp.userId?.name || emp.employeeCode}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        Target: ₹{Number(emp.monthlyTarget || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                      ₹{Number(emp.achievedSales || 0).toLocaleString('en-IN')}
                    </Typography>
                  </Stack>
                ))}
                {summary.leaderboard.length === 0 && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>No employee sales data yet.</Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={openCalc} onClose={() => setOpenCalc(false)} fullWidth maxWidth="xs">
        <DialogTitle>Calculate Booking Commission</DialogTitle>
        <Box component="form" onSubmit={handleCalculate}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField select required label="Booking" value={form.bookingId} onChange={(e) => setForm((p) => ({ ...p, bookingId: e.target.value }))}>
                {bookings.map((b) => (
                  <MenuItem key={b._id} value={b._id}>{b.bookingCode} (₹{Number(b.finalPayableAmount).toLocaleString('en-IN')})</MenuItem>
                ))}
              </TextField>
              <TextField select label="Rule Type" value={form.ruleType} onChange={(e) => setForm((p) => ({ ...p, ruleType: e.target.value }))}>
                <MenuItem value="percentage">Percentage (%)</MenuItem>
                <MenuItem value="fixed">Fixed Amount</MenuItem>
              </TextField>
              {form.ruleType === 'percentage' ? (
                <TextField label="Commission Rate (%)" type="number" inputProps={{ step: '0.1' }} value={form.ratePercent} onChange={(e) => setForm((p) => ({ ...p, ratePercent: e.target.value }))} />
              ) : (
                <TextField label="Fixed Amount (INR)" type="number" value={form.fixedAmount} onChange={(e) => setForm((p) => ({ ...p, fixedAmount: e.target.value }))} />
              )}
              <TextField label="Incentive Bonus (INR)" type="number" value={form.incentiveAmount} onChange={(e) => setForm((p) => ({ ...p, incentiveAmount: e.target.value }))} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenCalc(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Calculate</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
