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

const EMPTY_PLAN = {
  code: '',
  name: '',
  description: '',
  monthlyPrice: 0,
  yearlyPrice: 0,
  trialDays: 14,
  maxBranches: 5,
  maxEmployees: 25,
  maxProperties: 250,
  maxLeads: 1000,
  featuresText: '',
}

export default function SuperAdminSaaSPage() {
  const [tab, setTab] = useState(0)
  const [plans, setPlans] = useState([])
  const [coupons, setCoupons] = useState([])
  const [transactions, setTransactions] = useState([])
  const [tickets, setTickets] = useState([])
  const [settings, setSettings] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])

  const [couponForm, setCouponForm] = useState({ code: '', discountPercent: 20, maxUses: 50 })
  const [planDialog, setPlanDialog] = useState({ open: false, form: EMPTY_PLAN })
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
    setSuccess('')
    try {
      await superAdminApi.updateSettings(settings)
      setSuccess('Global platform settings saved.')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSavePlan = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const f = planDialog.form
      await subscriptionsApi.savePlan({
        code: f.code,
        name: f.name,
        description: f.description,
        monthlyPrice: Number(f.monthlyPrice) || 0,
        yearlyPrice: Number(f.yearlyPrice) || 0,
        trialDays: Number(f.trialDays) || 0,
        limits: {
          maxBranches: Number(f.maxBranches) || 1,
          maxEmployees: Number(f.maxEmployees) || 5,
          maxProperties: Number(f.maxProperties) || 50,
          maxLeads: Number(f.maxLeads) || 100,
        },
        features: f.featuresText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      })
      setPlanDialog({ open: false, form: EMPTY_PLAN })
      setSuccess(`Subscription plan "${f.name}" saved.`)
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Super Admin SaaS Control Center
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
        <Tab label="Plans & Coupons" />
        <Tab label="Transactions" />
        <Tab label={`Support Tickets (${tickets.length})`} />
        <Tab label="Global Settings & Audit Logs" />
      </Tabs>

      {tab === 0 && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', mb: 1.5, gap: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>Active SaaS Plans</Typography>
                  <Button
                    size="small"
                    variant="contained"
                    onClick={() => setPlanDialog({ open: true, form: EMPTY_PLAN })}
                  >
                    + Add Plan
                  </Button>
                </Stack>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Code</TableCell>
                        <TableCell>Name</TableCell>
                        <TableCell>Monthly / Yearly</TableCell>
                        <TableCell>Limits (B/E/P/L)</TableCell>
                        <TableCell align="right">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {plans.map((p) => (
                        <TableRow key={p._id}>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>{p.code}</TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>{p.name}</TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>₹{p.monthlyPrice} / ₹{p.yearlyPrice}</TableCell>
                          <TableCell sx={{ whiteSpace: 'nowrap' }}>
                            {p.limits?.maxBranches}/{p.limits?.maxEmployees}/{p.limits?.maxProperties}/{p.limits?.maxLeads}
                          </TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              onClick={() =>
                                setPlanDialog({
                                  open: true,
                                  form: {
                                    code: p.code || '',
                                    name: p.name || '',
                                    description: p.description || '',
                                    monthlyPrice: p.monthlyPrice ?? 0,
                                    yearlyPrice: p.yearlyPrice ?? 0,
                                    trialDays: p.trialDays ?? 0,
                                    maxBranches: p.limits?.maxBranches ?? 5,
                                    maxEmployees: p.limits?.maxEmployees ?? 25,
                                    maxProperties: p.limits?.maxProperties ?? 250,
                                    maxLeads: p.limits?.maxLeads ?? 1000,
                                    featuresText: (p.features || []).join('\n'),
                                  },
                                })
                              }
                            >
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>Coupons</Typography>
                <Box component="form" onSubmit={handleCreateCoupon} sx={{ mb: 2 }}>
                  <Stack spacing={1.5}>
                    <TextField size="small" label="Code (e.g. LAUNCH20)" required value={couponForm.code} onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value }))} />
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                      <TextField size="small" fullWidth label="Discount %" type="number" required value={couponForm.discountPercent} onChange={(e) => setCouponForm((p) => ({ ...p, discountPercent: e.target.value }))} />
                      <TextField size="small" fullWidth label="Max Uses" type="number" value={couponForm.maxUses} onChange={(e) => setCouponForm((p) => ({ ...p, maxUses: e.target.value }))} />
                    </Stack>
                    <Button type="submit" variant="contained">Create Coupon</Button>
                  </Stack>
                </Box>
                <Stack spacing={1}>
                  {coupons.map((c) => (
                    <Stack key={c._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{c.code} ({c.discountPercent}% off)</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{c.usedCount}/{c.maxUses} used</Typography>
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
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{t.ticketCode}: {t.subject}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{t.description}</Typography>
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
                            try {
                              await superAdminApi.updateTicket(t._id, { status: 'Resolved', resolutionNote: 'Resolved by Super Admin' })
                              setSuccess(`Ticket ${t.ticketCode} marked Resolved.`)
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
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

      <Dialog open={planDialog.open} onClose={() => setPlanDialog({ open: false, form: EMPTY_PLAN })} fullWidth maxWidth="sm">
        <DialogTitle>{planDialog.form.code ? `Save Plan: ${planDialog.form.code}` : 'Add Subscription Plan'}</DialogTitle>
        <Box component="form" onSubmit={handleSavePlan}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Plan Code" required fullWidth placeholder="e.g. starter" value={planDialog.form.code} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, code: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Plan Name" required fullWidth value={planDialog.form.name} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, name: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Monthly Price (INR)" type="number" fullWidth value={planDialog.form.monthlyPrice} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, monthlyPrice: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Yearly Price (INR)" type="number" fullWidth value={planDialog.form.yearlyPrice} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, yearlyPrice: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Trial Days" type="number" fullWidth value={planDialog.form.trialDays} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, trialDays: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Max Branches" type="number" fullWidth value={planDialog.form.maxBranches} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, maxBranches: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Max Employees" type="number" fullWidth value={planDialog.form.maxEmployees} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, maxEmployees: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Max Properties" type="number" fullWidth value={planDialog.form.maxProperties} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, maxProperties: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Max Leads" type="number" fullWidth value={planDialog.form.maxLeads} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, maxLeads: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField label="Description" fullWidth value={planDialog.form.description} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, description: e.target.value } }))} />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField label="Features (one per line)" multiline rows={3} fullWidth value={planDialog.form.featuresText} onChange={(e) => setPlanDialog((p) => ({ ...p, form: { ...p.form, featuresText: e.target.value } }))} />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPlanDialog({ open: false, form: EMPTY_PLAN })}>Cancel</Button>
            <Button type="submit" variant="contained">Save Plan</Button>
          </DialogActions>
        </Box>
      </Dialog>

      {tab === 3 && settings && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>Global Platform Settings</Typography>
                <Box component="form" onSubmit={handleSaveSettings}>
                  <Stack spacing={2}>
                    <TextField label="Platform Name" value={settings.platformName} onChange={(e) => setSettings((p) => ({ ...p, platformName: e.target.value }))} />
                    <TextField label="Support Email" value={settings.supportEmail} onChange={(e) => setSettings((p) => ({ ...p, supportEmail: e.target.value }))} />
                    <TextField label="Default Trial Days" type="number" value={settings.defaultTrialDays} onChange={(e) => setSettings((p) => ({ ...p, defaultTrialDays: Number(e.target.value) }))} />
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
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
            <Card variant="outlined" sx={{ height: '100%' }}>
              <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>Admin Activity Logs</Typography>
                <Stack spacing={1} sx={{ maxHeight: 380, overflowY: 'auto', pr: 0.5 }}>
                  {auditLogs.map((log) => (
                    <Stack key={log._id} direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 0.75, py: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{log.action} ({log.module})</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>{new Date(log.createdAt).toLocaleString()}</Typography>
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
