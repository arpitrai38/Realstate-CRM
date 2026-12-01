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
import { campaignsApi } from '../api/client.js'

export default function MarketingPage() {
  const [campaigns, setCampaigns] = useState([])
  const [summary, setSummary] = useState({
    totalCampaigns: 0,
    totalBudget: 0,
    totalLeads: 0,
    conversionRate: 0,
    roiPercent: 0,
  })
  const [openCreate, setOpenCreate] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    channel: 'WhatsApp',
    budget: 25000,
    referralRewardAmount: 0,
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [list, sum] = await Promise.all([
        campaignsApi.list(),
        campaignsApi.getSummary(),
      ])
      setCampaigns(list)
      setSummary(sum)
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

  const handleCreate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await campaignsApi.create({
        ...form,
        budget: Number(form.budget) || 0,
        referralRewardAmount: Number(form.referralRewardAmount) || 0,
      })
      setOpenCreate(false)
      setForm({ name: '', description: '', channel: 'WhatsApp', budget: 25000, referralRewardAmount: 0 })
      setSuccess('Marketing campaign launched.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700}>
            Marketing & Campaign Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage Email, SMS, WhatsApp, Social Media & Referral campaigns with ROI tracking.
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => setOpenCreate(true)}>
          + New Campaign
        </Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Total Budget', value: `₹${Number(summary.totalBudget).toLocaleString('en-IN')}` },
          { label: 'Leads Generated', value: summary.totalLeads },
          { label: 'Conversion Rate', value: `${summary.conversionRate}%` },
          { label: 'Marketing ROI', value: `${summary.roiPercent}%` },
        ].map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>{kpi.label}</Typography>
                <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5 }}>{kpi.value}</Typography>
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
                <TableCell>Campaign</TableCell>
                <TableCell>Channel</TableCell>
                <TableCell>Budget / Spent</TableCell>
                <TableCell>Leads / Conv.</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {campaigns.map((c) => (
                <TableRow key={c._id} hover>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>{c.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {c.referralCode ? `Referral: ${c.referralCode}` : c.description}
                    </Typography>
                  </TableCell>
                  <TableCell>{c.channel}</TableCell>
                  <TableCell>
                    ₹{Number(c.budget).toLocaleString('en-IN')} / ₹{Number(c.spent).toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell>{c.leadsGenerated} / {c.conversions}</TableCell>
                  <TableCell><Chip size="small" label={c.status} color={c.status === 'Active' ? 'success' : 'default'} /></TableCell>
                  <TableCell align="right">
                    <Button
                      size="small"
                      onClick={async () => {
                        await campaignsApi.recordMetrics(c._id, { leadsDelta: 1, spentDelta: 500 })
                        await loadAll()
                      }}
                    >
                      +1 Lead
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {campaigns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">No campaigns created yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} fullWidth maxWidth="xs">
        <DialogTitle>Create Marketing Campaign</DialogTitle>
        <Box component="form" onSubmit={handleCreate}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField label="Campaign Name" required value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
              <TextField select label="Channel" value={form.channel} onChange={(e) => setForm((p) => ({ ...p, channel: e.target.value }))}>
                {['Email', 'SMS', 'WhatsApp', 'Social Media', 'Property Promotion', 'Referral', 'Landing Page'].map((ch) => (
                  <MenuItem key={ch} value={ch}>{ch}</MenuItem>
                ))}
              </TextField>
              <TextField label="Budget (INR)" type="number" value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value }))} />
              {form.channel === 'Referral' && (
                <TextField label="Referral Reward (INR)" type="number" value={form.referralRewardAmount} onChange={(e) => setForm((p) => ({ ...p, referralRewardAmount: e.target.value }))} />
              )}
              <TextField label="Description" multiline rows={2} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenCreate(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Launch Campaign</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
