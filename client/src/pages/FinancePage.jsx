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
  Slider,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import { bookingsApi, customersApi, financeApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const PAYMENT_STATUS_COLOR = {
  Pending: 'warning',
  Verified: 'success',
  Rejected: 'error',
  Refunded: 'default',
}

export default function FinancePage() {
  const { hasPermission } = useAuth()
  const [tab, setTab] = useState(0)
  const [summary, setSummary] = useState({
    verifiedRevenue: 0,
    pendingPayments: 0,
    totalExpenses: 0,
    netRevenue: 0,
    outstandingBalance: 0,
  })
  const [payments, setPayments] = useState([])
  const [expenses, setExpenses] = useState([])
  const [bookings, setBookings] = useState([])
  const [customers, setCustomers] = useState([])

  const [openPay, setOpenPay] = useState(false)
  const [payForm, setPayForm] = useState({
    bookingId: '',
    paymentType: 'Installment',
    paymentMethod: 'UPI',
    amount: '',
    gstRate: 5,
    referenceNumber: '',
    notes: '',
  })

  const [openExp, setOpenExp] = useState(false)
  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Operations',
    amount: '',
    paymentMethod: 'Bank Transfer',
  })

  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [ledger, setLedger] = useState(null)
  const [invoiceData, setInvoiceData] = useState(null)

  // EMI Calculator state
  const [emiLoan, setEmiLoan] = useState(5000000)
  const [emiRate, setEmiRate] = useState(8.5)
  const [emiYears, setEmiYears] = useState(20)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [sum, payList, expList, bookList, custList] = await Promise.all([
        financeApi.getSummary(),
        financeApi.listPayments(),
        financeApi.listExpenses(),
        bookingsApi.list().catch(() => []),
        customersApi.list().catch(() => []),
      ])
      setSummary(sum)
      setPayments(payList)
      setExpenses(expList)
      setBookings(bookList)
      setCustomers(custList)
      if (custList.length > 0) {
        setSelectedCustomerId((prev) => prev || custList[0]._id)
      }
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

  useEffect(() => {
    if (!selectedCustomerId || tab !== 1) return
    financeApi
      .getLedger(selectedCustomerId)
      .then((res) => setLedger(res))
      .catch(() => {})
  }, [selectedCustomerId, tab])

  const handleRecordPayment = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await financeApi.recordPayment({
        ...payForm,
        amount: Number(payForm.amount),
        gstRate: Number(payForm.gstRate),
      })
      setOpenPay(false)
      setSuccess('Payment recorded.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleAddExpense = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await financeApi.createExpense({
        ...expForm,
        amount: Number(expForm.amount),
      })
      setOpenExp(false)
      setExpForm({ title: '', category: 'Operations', amount: '', paymentMethod: 'Bank Transfer' })
      setSuccess('Expense added.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  // EMI calculation
  const monthlyRate = emiRate / 12 / 100
  const months = emiYears * 12
  const monthlyEmi =
    monthlyRate > 0
      ? Math.round(
          (emiLoan * monthlyRate * (1 + monthlyRate) ** months) /
            ((1 + monthlyRate) ** months - 1),
        )
      : Math.round(emiLoan / Math.max(1, months))
  const totalPayableEmi = monthlyEmi * months
  const totalInterestEmi = Math.max(0, totalPayableEmi - emiLoan)

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Payments, GST Invoices & Finance
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          {hasPermission('payments', 'create') && (
            <>
              <Button variant="outlined" onClick={() => setOpenExp(true)}>
                + Expense
              </Button>
              <Button variant="contained" onClick={() => setOpenPay(true)}>
                + Record Payment
              </Button>
            </>
          )}
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Verified Revenue (incl. GST)', value: `₹${Number(summary.verifiedRevenue).toLocaleString('en-IN')}` },
          { label: 'Pending Verification', value: `₹${Number(summary.pendingPayments).toLocaleString('en-IN')}` },
          { label: 'Outstanding Balance', value: `₹${Number(summary.outstandingBalance).toLocaleString('en-IN')}` },
          { label: 'Net Revenue', value: `₹${Number(summary.netRevenue).toLocaleString('en-IN')}` },
        ].map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 1.75, sm: 2.1 } }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block' }}>
                  {kpi.label}
                </Typography>
                <Typography sx={{ mt: 0.5, fontSize: { xs: '1.15rem', sm: '1.35rem' }, fontWeight: 800, lineHeight: 1.2 }}>
                  {kpi.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
        <Tab label="Payments & GST Invoices" />
        <Tab label="Customer Ledger" />
        <Tab label="Expenses" />
        <Tab label="EMI Calculator" />
      </Tabs>

      {tab === 0 && (
        <Card variant="outlined">
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Code / Invoice</TableCell>
                  <TableCell>Customer & Booking</TableCell>
                  <TableCell>Type / Method</TableCell>
                  <TableCell>Amount + GST</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p._id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{p.paymentCode}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{p.invoiceNumber || 'Pending Invoice'}</Typography>
                    </TableCell>
                    <TableCell>
                      {p.customerId?.name || '—'}
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        {p.bookingId?.bookingCode || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>{p.paymentType} · {p.paymentMethod}</TableCell>
                    <TableCell>
                      ₹{Number(p.totalWithGst).toLocaleString('en-IN')}
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        Base ₹{Number(p.amount).toLocaleString('en-IN')} + {p.gstRate}% GST
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={p.status} color={PAYMENT_STATUS_COLOR[p.status] || 'default'} />
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                        <Button
                          size="small"
                          onClick={async () => {
                            try {
                              const inv = await financeApi.getInvoice(p._id)
                              setInvoiceData(inv)
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Invoice
                        </Button>
                        {p.status === 'Pending' && hasPermission('payments', 'approve') && (
                          <>
                            <Button
                              size="small"
                              color="success"
                              variant="contained"
                              onClick={async () => {
                                try {
                                  await financeApi.verifyPayment(p._id, 'Verified')
                                  setSuccess('Payment verified & GST invoice issued.')
                                  await loadAll()
                                } catch (err) {
                                  setError(err.message)
                                }
                              }}
                            >
                              Verify
                            </Button>
                            <Button
                              size="small"
                              color="error"
                              onClick={async () => {
                                try {
                                  await financeApi.verifyPayment(p._id, 'Rejected')
                                  setSuccess('Payment marked Rejected.')
                                  await loadAll()
                                } catch (err) {
                                  setError(err.message)
                                }
                              }}
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
                {payments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>No payments recorded yet.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === 1 && (
        <Stack spacing={2}>
          <TextField
            select
            size="small"
            label="Select Customer"
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            sx={{ maxWidth: 340 }}
          >
            {customers.map((c) => (
              <MenuItem key={c._id} value={c._id}>{c.name} ({c.customerCode})</MenuItem>
            ))}
          </TextField>

          {ledger && (
            <Card variant="outlined">
              <CardContent>
                <Stack spacing={2}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>Contract Value</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        ₹{Number(ledger.summary.totalContractValue).toLocaleString('en-IN')}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>Verified Paid</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: 'success.main' }}>
                        ₹{Number(ledger.summary.totalVerifiedPaid).toLocaleString('en-IN')}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>Outstanding Balance</Typography>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: 'error.main' }}>
                        ₹{Number(ledger.summary.outstandingBalance).toLocaleString('en-IN')}
                      </Typography>
                    </Grid>
                  </Grid>
                  <Divider />
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Payment</TableCell>
                          <TableCell>Booking</TableCell>
                          <TableCell>Method</TableCell>
                          <TableCell>Amount</TableCell>
                          <TableCell>Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {ledger.payments.map((p) => (
                          <TableRow key={p._id}>
                            <TableCell>{p.paymentCode} ({p.paymentType})</TableCell>
                            <TableCell>{p.bookingId?.bookingCode}</TableCell>
                            <TableCell>{p.paymentMethod}</TableCell>
                            <TableCell>₹{Number(p.totalWithGst).toLocaleString('en-IN')}</TableCell>
                            <TableCell><Chip size="small" label={p.status} /></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          )}
        </Stack>
      )}

      {tab === 2 && (
        <Card variant="outlined">
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                  <TableRow>
                    <TableCell>Title</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Method</TableCell>
                    <TableCell>Amount</TableCell>
                    <TableCell>Date</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {expenses.map((exp) => (
                    <TableRow key={exp._id}>
                      <TableCell>{exp.title}</TableCell>
                      <TableCell>{exp.category}</TableCell>
                      <TableCell>{exp.paymentMethod}</TableCell>
                      <TableCell>₹{Number(exp.amount).toLocaleString('en-IN')}</TableCell>
                      <TableCell>{new Date(exp.expenseDate).toLocaleDateString()}</TableCell>
                      <TableCell align="right">
                        {hasPermission('payments', 'delete') && (
                          <Button
                            size="small"
                            color="error"
                            onClick={async () => {
                              try {
                                await financeApi.deleteExpense(exp._id)
                                setSuccess('Expense deleted.')
                                await loadAll()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            Delete
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {expenses.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" sx={{ color: 'text.secondary' }}>No expenses recorded yet.</Typography>
                      </TableCell>
                    </TableRow>
                  )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === 3 && (
        <Card variant="outlined">
          <CardContent>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Stack spacing={3}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Loan Amount: ₹{emiLoan.toLocaleString('en-IN')}
                    </Typography>
                    <Slider min={500000} max={50000000} step={100000} value={emiLoan} onChange={(_, v) => setEmiLoan(v)} />
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Interest Rate: {emiRate}% p.a.
                    </Typography>
                    <Slider min={5} max={16} step={0.1} value={emiRate} onChange={(_, v) => setEmiRate(v)} />
                  </Box>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Loan Tenure: {emiYears} Years
                    </Typography>
                    <Slider min={1} max={30} step={1} value={emiYears} onChange={(_, v) => setEmiYears(v)} />
                  </Box>
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Stack spacing={2} sx={{ p: 3, borderRadius: 3, bgcolor: 'background.default' }}>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>Estimated Monthly EMI</Typography>
                  <Typography variant="h4" sx={{ color: 'primary.main', fontWeight: 800 }}>
                    ₹{monthlyEmi.toLocaleString('en-IN')} / mo
                  </Typography>
                  <Divider />
                  <Typography variant="body2">Principal: ₹{emiLoan.toLocaleString('en-IN')}</Typography>
                  <Typography variant="body2">Total Interest: ₹{totalInterestEmi.toLocaleString('en-IN')}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Total Payable ({months} months): ₹{totalPayableEmi.toLocaleString('en-IN')}
                  </Typography>
                </Stack>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      <Dialog open={openPay} onClose={() => setOpenPay(false)} fullWidth maxWidth="xs">
        <DialogTitle>Record Payment</DialogTitle>
        <Box component="form" onSubmit={handleRecordPayment}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField select required label="Booking" value={payForm.bookingId} onChange={(e) => setPayForm((p) => ({ ...p, bookingId: e.target.value }))}>
                {bookings.map((b) => (
                  <MenuItem key={b._id} value={b._id}>{b.bookingCode} — {b.customerId?.name}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Payment Type" value={payForm.paymentType} onChange={(e) => setPayForm((p) => ({ ...p, paymentType: e.target.value }))}>
                {['Token', 'Advance', 'Partial', 'Installment', 'Final'].map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Method" value={payForm.paymentMethod} onChange={(e) => setPayForm((p) => ({ ...p, paymentMethod: e.target.value }))}>
                {['UPI', 'Bank Transfer', 'Cheque', 'Cash'].map((m) => (
                  <MenuItem key={m} value={m}>{m}</MenuItem>
                ))}
              </TextField>
              <TextField label="Base Amount (INR)" type="number" required value={payForm.amount} onChange={(e) => setPayForm((p) => ({ ...p, amount: e.target.value }))} />
              <TextField label="GST Rate (%)" type="number" value={payForm.gstRate} onChange={(e) => setPayForm((p) => ({ ...p, gstRate: e.target.value }))} />
              <TextField label="Reference / UTR / Cheque No." value={payForm.referenceNumber} onChange={(e) => setPayForm((p) => ({ ...p, referenceNumber: e.target.value }))} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenPay(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Save Payment</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={openExp} onClose={() => setOpenExp(false)} fullWidth maxWidth="xs">
        <DialogTitle>Add Expense</DialogTitle>
        <Box component="form" onSubmit={handleAddExpense}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField label="Title" required value={expForm.title} onChange={(e) => setExpForm((p) => ({ ...p, title: e.target.value }))} />
              <TextField select label="Category" value={expForm.category} onChange={(e) => setExpForm((p) => ({ ...p, category: e.target.value }))}>
                {['Marketing', 'Operations', 'Office Rent', 'Salary', 'Commission', 'Maintenance', 'Other'].map((c) => (
                  <MenuItem key={c} value={c}>{c}</MenuItem>
                ))}
              </TextField>
              <TextField label="Amount (INR)" type="number" required value={expForm.amount} onChange={(e) => setExpForm((p) => ({ ...p, amount: e.target.value }))} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenExp(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Save Expense</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(invoiceData)} onClose={() => setInvoiceData(null)} fullWidth maxWidth="sm">
        <DialogTitle>Tax Invoice & Payment Receipt</DialogTitle>
        <DialogContent dividers>
          {invoiceData && (
            <Stack spacing={1.25}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{invoiceData.company?.name}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                GSTIN: {invoiceData.company?.gstNumber || 'N/A'} · Invoice: {invoiceData.invoiceNumber}
              </Typography>
              <Divider />
              <Typography variant="body2">Customer: {invoiceData.payment.customerId?.name}</Typography>
              <Typography variant="body2">Property: {invoiceData.payment.propertyId?.title}</Typography>
              <Typography variant="body2">Base Amount: ₹{Number(invoiceData.payment.amount).toLocaleString('en-IN')}</Typography>
              <Typography variant="body2">CGST + SGST ({invoiceData.payment.gstRate}%): ₹{Number(invoiceData.payment.gstAmount).toLocaleString('en-IN')}</Typography>
              <Typography variant="h6" sx={{ color: 'primary.main' }}>
                Total: ₹{Number(invoiceData.payment.totalWithGst).toLocaleString('en-IN')}
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => window.print()}>Print</Button>
          <Button onClick={() => setInvoiceData(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
