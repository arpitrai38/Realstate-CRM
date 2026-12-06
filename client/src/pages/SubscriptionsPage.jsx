import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { subscriptionsApi } from '../api/client.js'

export default function SubscriptionsPage() {
  const [data, setData] = useState(null)
  const [yearly, setYearly] = useState(false)
  const [couponCode, setCouponCode] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadSubscription = useCallback(async () => {
    try {
      const res = await subscriptionsApi.getMySubscription()
      setData(res)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSubscription()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadSubscription])

  const handleCheckout = async (planCode) => {
    setError('')
    setSuccess('')
    try {
      const res = await subscriptionsApi.checkout({
        planCode,
        billingCycle: yearly ? 'yearly' : 'monthly',
        couponCode,
      })
      setSuccess(res.message)
      setCouponCode('')
      await loadSubscription()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCancelSubscription = async () => {
    setError('')
    setSuccess('')
    try {
      const res = await subscriptionsApi.cancel()
      setSuccess(res.message || 'Subscription cancelled.')
      await loadSubscription()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Subscription & SaaS Billing
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      {data?.company && (
        <Alert
          severity={data.company.expiringSoon ? 'warning' : 'info'}
          action={
            data.company.subscriptionStatus === 'active' &&
            data.company.subscriptionPlan !== 'free_trial' && (
              <Button color="error" size="small" onClick={handleCancelSubscription}>
                Cancel Subscription
              </Button>
            )
          }
        >
          Current Plan: <strong>{data.company.subscriptionPlan.toUpperCase()}</strong> ({data.company.subscriptionStatus}) ·{' '}
          {data.company.daysRemaining} day(s) remaining · Limits:{' '}
          {data.company.usageLimits?.maxBranches} branches, {data.company.usageLimits?.maxEmployees} employees,{' '}
          {data.company.usageLimits?.maxProperties} properties, {data.company.usageLimits?.maxLeads} leads.
        </Alert>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: !yearly ? 700 : 400 }}>Monthly</Typography>
          <Switch checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
          <Typography variant="body2" sx={{ fontWeight: yearly ? 700 : 400 }}>Yearly (Save ~17%)</Typography>
        </Stack>
        <TextField
          size="small"
          label="Coupon Code (optional)"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value)}
          sx={{ maxWidth: 240 }}
        />
      </Stack>

      <Grid container spacing={2.5}>
        {(data?.availablePlans || []).map((plan) => {
          const isCurrent = data?.company?.subscriptionPlan === plan.code
          const price = yearly ? plan.yearlyPrice : plan.monthlyPrice
          return (
            <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={plan._id}>
              <Card
                variant="outlined"
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  borderColor: isCurrent ? 'primary.main' : 'divider',
                }}
              >
                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>{plan.name}</Typography>
                    {isCurrent && <Chip size="small" color="primary" label="Current" />}
                  </Stack>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: 'primary.main' }}>
                    ₹{Number(price).toLocaleString('en-IN')}
                    <Typography component="span" variant="caption" sx={{ color: 'text.secondary' }}>
                      /{yearly ? 'yr' : 'mo'}
                    </Typography>
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>{plan.description}</Typography>
                  <Divider />
                  <Stack spacing={0.5} sx={{ flexGrow: 1 }}>
                    {(plan.features || []).map((f) => (
                      <Typography key={f} variant="caption" sx={{ color: 'text.secondary' }}>• {f}</Typography>
                    ))}
                  </Stack>
                  <Button
                    variant={isCurrent ? 'outlined' : 'contained'}
                    onClick={() => handleCheckout(plan.code)}
                  >
                    {isCurrent ? 'Renew Plan' : 'Select Plan'}
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          )
        })}
      </Grid>

      <Card variant="outlined">
        <CardContent sx={{ p: 0, overflowX: 'auto' }}>
          <Box sx={{ p: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>Subscription Payment History</Typography>
          </Box>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Invoice</TableCell>
                <TableCell>Plan / Cycle</TableCell>
                <TableCell>Final Amount</TableCell>
                <TableCell>Expires At</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(data?.transactions || []).map((t) => (
                <TableRow key={t._id}>
                  <TableCell>{t.invoiceNumber}</TableCell>
                  <TableCell>{t.planCode} ({t.billingCycle})</TableCell>
                  <TableCell>₹{Number(t.finalAmount).toLocaleString('en-IN')}</TableCell>
                  <TableCell>{new Date(t.expiresAt).toLocaleDateString()}</TableCell>
                  <TableCell><Chip size="small" label={t.status} color="success" /></TableCell>
                </TableRow>
              ))}
              {(!data?.transactions || data.transactions.length === 0) && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>No subscription transactions yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  )
}
