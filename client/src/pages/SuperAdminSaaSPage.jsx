import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Switch,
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
import { subscriptionsApi, superAdminApi } from '../api/client.js'

export default function SuperAdminSaaSPage() {
  const [tab, setTab] = useState(0)
  const [plans, setPlans] = useState([])
  const [coupons, setCoupons] = useState([])
  const [transactions, setTransactions] = useState([])
  const [tickets, setTickets] = useState([])
  const [settings, setSettings] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])

  const [couponForm, setCouponForm] = useState({ code: '', discountPercent: 20, maxUses: 50 })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [planList, couponList, txnList, ticketList, globSettings, logs] = await Promise.all([
        subscriptionsApi.listPlans(),
        subscriptionsApi.listCoupons(),
        superAdminApi.listTransactions(),
        superAdminApi.listTickets(),
        superAdminApi.getSettings(),
        superAdminApi.listAuditLogs(),
      ])
      setPlans(planList)
      setCoupons(couponList)
      setTransactions(txnList)
      setTickets(ticketList)
      setSettings(globSettings)
      setAuditLogs(logs)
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

  const handleCreateCoupon = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await subscriptionsApi.createCoupon({
        ...couponForm,
        discountPercent: Number(couponForm.discountPercent),
        maxUses: Number(couponForm.maxUses),
      })
      setCouponForm({ code: '', discountPercent: 20, maxUses: 50 })
      setSuccess('Discount coupon created.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    setError('')
    await superAdminApi.updateSettings(settings)
    setSuccess('Global platform settings saved.')
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          Super Admin SaaS Control Center
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Manage subscription plans, coupons, platform transactions, support tickets, global settings, and audit logs.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)}>
        <Tab label="Plans & Coupons" />
        <Tab label="Transactions" />
        <Tab label={`Support Tickets (${tickets.length})`} />
        <Tab label="Global Settings & Audit Logs" />
      </Tabs>

      {tab === 0 && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>Active SaaS Plans</Typography>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Code</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell>Monthly / Yearly</TableCell>
                      <TableCell>Limits (B/E/P/L)</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {plans.map((p) => (
                      <TableRow key={p._id}>
                        <TableCell>{p.code}</TableCell>
                        <TableCell>{p.name}</TableCell>
                        <TableCell>₹{p.monthlyPrice} / ₹{p.yearlyPrice}</TableCell>
                        <TableCell>
                          {p.limits?.maxBranches}/{p.limits?.maxEmployees}/{p.limits?.maxProperties}/{p.limits?.maxLeads}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>Coupons</Typography>
                <Box component="form" onSubmit={handleCreateCoupon} mb={2}>
                  <Stack spacing={1.5}>
                    <TextField size="small" label="Code (e.g. LAUNCH20)" required value={couponForm.code} onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value }))} />
                    <Stack direction="row" spacing={1.5}>
                      <TextField size="small" label="Discount %" type="number" required value={couponForm.discountPercent} onChange={(e) => setCouponForm((p) => ({ ...p, discountPercent: e.target.value }))} />
                      <TextField size="small" label="Max Uses" type="number" value={couponForm.maxUses} onChange={(e) => setCouponForm((p) => ({ ...p, maxUses: e.target.value }))} />
                    </Stack>
                    <Button type="submit" variant="contained">Create Coupon</Button>
                  </Stack>
                </Box>
                <Stack spacing={1}>
                  {coupons.map((c) => (
                    <Stack key={c._id} direction="row" justifyContent="space-between">
                      <Typography variant="body2" fontWeight={600}>{c.code} ({c.discountPercent}% off)</Typography>
                      <Typography variant="caption" color="text.secondary">{c.usedCount}/{c.maxUses} used</Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {tab === 1 && (
        <Card variant="outlined">
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Invoice</TableCell>
                  <TableCell>Company</TableCell>
                  <TableCell>Plan</TableCell>
                  <TableCell>Final Amount</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {transactions.map((t) => (
                  <TableRow key={t._id}>
                    <TableCell>{t.invoiceNumber}</TableCell>
                    <TableCell>{t.companyId?.name || '—'}</TableCell>
                    <TableCell>{t.planCode} ({t.billingCycle})</TableCell>
                    <TableCell>₹{Number(t.finalAmount).toLocaleString('en-IN')}</TableCell>
                    <TableCell><Chip size="small" label={t.status} color="success" /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === 2 && (
        <Card variant="outlined">
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Ticket</TableCell>
                  <TableCell>Company / User</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tickets.map((t) => (
                  <TableRow key={t._id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>{t.ticketCode}: {t.subject}</Typography>
                      <Typography variant="caption" color="text.secondary">{t.description}</Typography>
                    </TableCell>
                    <TableCell>{t.companyId?.name || 'Platform'} · {t.raisedBy?.name}</TableCell>
                    <TableCell>{t.category}</TableCell>
                    <TableCell><Chip size="small" label={t.status} /></TableCell>
                    <TableCell align="right">
                      {t.status !== 'Resolved' && (
                        <Button
                          size="small"
                          color="success"
                          variant="outlined"
                          onClick={async () => {
                            await superAdminApi.updateTicket(t._id, { status: 'Resolved', resolutionNote: 'Resolved by Super Admin' })
                            await loadAll()
                          }}
                        >
                          Resolve
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === 3 && settings && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>Global Platform Settings</Typography>
                <Box component="form" onSubmit={handleSaveSettings}>
                  <Stack spacing={2}>
                    <TextField label="Platform Name" value={settings.platformName} onChange={(e) => setSettings((p) => ({ ...p, platformName: e.target.value }))} />
                    <TextField label="Support Email" value={settings.supportEmail} onChange={(e) => setSettings((p) => ({ ...p, supportEmail: e.target.value }))} />
                    <TextField label="Default Trial Days" type="number" value={settings.defaultTrialDays} onChange={(e) => setSettings((p) => ({ ...p, defaultTrialDays: Number(e.target.value) }))} />
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2">Allow Public Company Signup</Typography>
                      <Switch checked={settings.allowPublicCompanySignup} onChange={(e) => setSettings((p) => ({ ...p, allowPublicCompanySignup: e.target.checked }))} />
                    </Stack>
                    <Button type="submit" variant="contained">Save Settings</Button>
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" fontWeight={600} gutterBottom>Admin Activity Logs</Typography>
                <Stack spacing={1} sx={{ maxHeight: 380, overflowY: 'auto' }}>
                  {auditLogs.map((log) => (
                    <Stack key={log._id} direction="row" justifyContent="space-between" sx={{ py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="body2">{log.action} ({log.module})</Typography>
                      <Typography variant="caption" color="text.secondary">{new Date(log.createdAt).toLocaleString()}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Stack>
  )
}
