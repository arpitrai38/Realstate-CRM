import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import TableRowsIcon from '@mui/icons-material/TableRows'
import ViewKanbanIcon from '@mui/icons-material/ViewKanban'
import { branchesApi, employeesApi, leadsApi, propertiesApi, routingApi } from '../api/client.js'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import { useAuth } from '../context/useAuth.js'

const PIPELINE_STAGES = [
  'New Inquiry',
  'Contacted',
  'Qualified',
  'Site Visit',
  'Negotiation',
  'Booking',
  'Closed Won',
  'Closed Lost',
]

const PRIORITY_COLOR = {
  Hot: 'error',
  Warm: 'warning',
  Cold: 'info',
}

const EMPTY_LEAD = {
  name: '',
  phone: '',
  email: '',
  source: 'Website',
  priority: 'Warm',
  budget: '',
  preferredLocation: '',
  preferredCity: '',
  preferredPinCode: '',
  propertyRequirements: '',
  interestedProperty: '',
  branchId: '',
  assignedTo: '',
  notes: '',
}

function parseCsvText(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 2) return []

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim())
    const row = {}
    headers.forEach((h, idx) => {
      if (h === 'name') row.name = cols[idx]
      else if (h === 'phone') row.phone = cols[idx]
      else if (h === 'email') row.email = cols[idx]
      else if (h === 'budget') row.budget = Number(cols[idx]) || 0
      else if (h === 'location' || h === 'preferredlocation') row.preferredLocation = cols[idx]
      else if (h === 'city' || h === 'preferredcity') row.preferredCity = cols[idx]
      else if (h === 'pincode' || h === 'preferredpincode') row.preferredPinCode = cols[idx]
      else if (h === 'priority') row.priority = cols[idx]
      else if (h === 'source') row.source = cols[idx]
    })
    return row
  })
}

export default function LeadsPage() {
  const { hasPermission } = useAuth()
  const [searchParams] = useSearchParams()
  const [leads, setLeads] = useState([])
  const [summary, setSummary] = useState({ total: 0, hot: 0, activePipeline: 0, conversionRate: 0 })
  const [properties, setProperties] = useState([])
  const [branches, setBranches] = useState([])
  const [employees, setEmployees] = useState([])
  const [viewMode, setViewMode] = useState('kanban')
  const [filters, setFilters] = useState(() => ({
    search: searchParams.get('search') || '',
    priority: '',
    source: '',
    status: '',
  }))

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) {
      const timer = setTimeout(() => setFilters((p) => ({ ...p, search: q })), 0)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [searchParams])
  const [openForm, setOpenForm] = useState(false)
  const [form, setForm] = useState(EMPTY_LEAD)
  const [openCsv, setOpenCsv] = useState(false)
  const [csvText, setCsvText] = useState('name,phone,email,budget,preferredLocation,priority\n')
  const [detailLead, setDetailLead] = useState(null)
  const [followUpNote, setFollowUpNote] = useState('')
  const [followUpChannel, setFollowUpChannel] = useState('Phone Call')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      setError('')
      const [leadList, sum, propList, branchList, empList] = await Promise.all([
        leadsApi.list(filters),
        leadsApi.getSummary(),
        propertiesApi.list().catch(() => []),
        branchesApi.list().catch(() => []),
        employeesApi.list().catch(() => []),
      ])
      setLeads(leadList)
      setSummary(sum)
      setProperties(propList)
      setBranches(branchList)
      setEmployees(empList)
    } catch (err) {
      setError(err.message)
    }
  }, [filters])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  const handleCreateLead = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await leadsApi.create({
        ...form,
        budget: Number(form.budget) || 0,
        interestedProperty: form.interestedProperty || null,
        branchId: form.branchId || null,
        assignedTo: form.assignedTo || null,
      })
      setOpenForm(false)
      setForm(EMPTY_LEAD)
      setSuccess('Lead added to pipeline.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleStageChange = async (leadId, status) => {
    try {
      await leadsApi.updateStage(leadId, { status })
      if (detailLead?._id === leadId) {
        const fresh = await leadsApi.getById(leadId)
        setDetailLead(fresh)
      }
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCsvImport = async () => {
    setError('')
    setSuccess('')
    try {
      const parsed = parseCsvText(csvText)
      const res = await leadsApi.importCsv(parsed)
      setOpenCsv(false)
      setSuccess(`Imported ${res.createdCount} leads (${res.skippedCount} duplicate(s) skipped).`)
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const openDetails = async (id) => {
    const fresh = await leadsApi.getById(id)
    setDetailLead(fresh)
  }

  const handleAddFollowUp = async () => {
    if (!followUpNote.trim() || !detailLead) return
    await leadsApi.addFollowUp(detailLead._id, {
      channel: followUpChannel,
      note: followUpNote,
    })
    setFollowUpNote('')
    await openDetails(detailLead._id)
  }

  const handleConvert = async (id) => {
    try {
      const res = await leadsApi.convert(id)
      setSuccess(`Lead converted to Customer (${res.customer?.customerCode || 'Created'}).`)
      await openDetails(id)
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
            Leads & Sales Pipeline
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          {hasPermission('leads', 'create') && (
            <>
              <Button variant="outlined" onClick={() => setOpenCsv(true)}>
                Import CSV
              </Button>
              <Button variant="contained" onClick={() => setOpenForm(true)}>
                + Add Lead
              </Button>
            </>
          )}
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: 'Total Leads', value: summary.total, bg: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)' },
          { label: 'Hot Priority', value: summary.hot, bg: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)' },
          { label: 'Active Pipeline', value: summary.activePipeline, bg: 'linear-gradient(135deg, #059669 0%, #10b981 100%)' },
          { label: 'Conversion Rate', value: `${summary.conversionRate}%`, bg: 'linear-gradient(135deg, #7c3aed 0%, #8b5cf6 100%)' },
        ].map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Box sx={{ p: { xs: 1.75, sm: 2.1 }, borderRadius: 3, background: kpi.bg, color: 'white', height: '100%' }}>
              <Typography variant="caption" sx={{ display: 'block', opacity: 0.9, fontWeight: 600 }}>
                {kpi.label}
              </Typography>
              <Typography sx={{ mt: 0.5, fontSize: { xs: '1.35rem', sm: '1.55rem' }, fontWeight: 800, lineHeight: 1.2 }}>
                {kpi.value}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>

      <Card variant="outlined">
        <CardContent>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'center' } }}>
            <ExecutiveSearchField
              aria-label="Search lead name, phone, code, or location"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              onClear={() => setFilters((p) => ({ ...p, search: '' }))}
              sx={{ flexGrow: 1 }}
            />
            <TextField
              select
              size="small"
              label="Priority"
              value={filters.priority}
              onChange={(e) => setFilters((p) => ({ ...p, priority: e.target.value }))}
              sx={{ minWidth: { xs: '100%', md: 130 } }}
            >
              <MenuItem value="">All</MenuItem>
              {['Hot', 'Warm', 'Cold'].map((p) => (
                <MenuItem key={p} value={p}>{p}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Source"
              value={filters.source}
              onChange={(e) => setFilters((p) => ({ ...p, source: e.target.value }))}
              sx={{ minWidth: { xs: '100%', md: 150 } }}
            >
              <MenuItem value="">All Sources</MenuItem>
              {['Website', 'Customer Portal', 'CSV Import', 'Referral', 'Advertisement', 'Social Media', 'Walk-in'].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={viewMode}
              onChange={(_, val) => val && setViewMode(val)}
              sx={{ alignSelf: { xs: 'flex-start', md: 'auto' } }}
            >
              <ToggleButton value="kanban" title="Kanban Pipeline">
                <ViewKanbanIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="table" title="Table View">
                <TableRowsIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </CardContent>
      </Card>

      {viewMode === 'kanban' ? (
        <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1.5 }}>
          {PIPELINE_STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.status === stage)
            return (
              <Box
                key={stage}
                sx={{
                  minWidth: { xs: 250, sm: 270 },
                  maxWidth: { xs: 265, sm: 275 },
                  flexShrink: 0,
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 3,
                  p: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.25,
                }}
              >
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', px: 0.5 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    {stage}
                  </Typography>
                  <Chip size="small" label={stageLeads.length} />
                </Stack>
                <Divider />
                <Stack spacing={1.25} sx={{ maxHeight: 520, overflowY: 'auto' }}>
                  {stageLeads.map((lead) => (
                    <Card
                      key={lead._id}
                      variant="outlined"
                      sx={{ cursor: 'pointer', '&:hover': { borderColor: 'primary.main' } }}
                      onClick={() => openDetails(lead._id)}
                    >
                      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                            {lead.leadCode} · Score {lead.score}
                          </Typography>
                          <Chip
                            size="small"
                            label={lead.priority}
                            color={PRIORITY_COLOR[lead.priority] || 'default'}
                          />
                        </Stack>
                        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                          {lead.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                          {lead.phone} · {lead.preferredLocation || lead.preferredCity || 'Any location'}
                        </Typography>
                        {lead.budget > 0 && (
                          <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700, display: 'block', mt: 0.5 }}>
                            Budget: ₹{Number(lead.budget).toLocaleString('en-IN')}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                  {stageLeads.length === 0 && (
                    <Typography variant="caption" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
                      No leads in {stage}
                    </Typography>
                  )}
                </Stack>
              </Box>
            )
          })}
        </Box>
      ) : (
        <Card variant="outlined">
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Lead</TableCell>
                  <TableCell>Source</TableCell>
                  <TableCell>Priority / Score</TableCell>
                  <TableCell>Budget</TableCell>
                  <TableCell>Stage</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {leads.map((lead) => (
                  <TableRow key={lead._id} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{lead.name}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        {lead.leadCode} · {lead.phone}
                      </Typography>
                    </TableCell>
                    <TableCell>{lead.source}</TableCell>
                    <TableCell>
                      <Chip size="small" label={`${lead.priority} (${lead.score})`} color={PRIORITY_COLOR[lead.priority] || 'default'} />
                    </TableCell>
                    <TableCell>₹{Number(lead.budget || 0).toLocaleString('en-IN')}</TableCell>
                    <TableCell>
                      <TextField
                        select
                        size="small"
                        value={lead.status}
                        onChange={(e) => handleStageChange(lead._id, e.target.value)}
                        sx={{ minWidth: { xs: 130, sm: 145 } }}
                      >
                        {PIPELINE_STAGES.map((s) => (
                          <MenuItem key={s} value={s}>{s}</MenuItem>
                        ))}
                      </TextField>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'flex-end' }}>
                        <Button size="small" onClick={() => openDetails(lead._id)}>
                          Timeline
                        </Button>
                        {hasPermission('leads', 'delete') && (
                          <Button
                            size="small"
                            color="error"
                            onClick={async () => {
                              try {
                                await leadsApi.remove(lead._id)
                                setSuccess('Lead deleted.')
                                await loadAll()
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
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add New Lead</DialogTitle>
        <Box component="form" onSubmit={handleCreateLead}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Full Name" required fullWidth value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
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
                <TextField select label="Source" fullWidth value={form.source} onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}>
                  {['Website', 'Customer Portal', 'Referral', 'Advertisement', 'Social Media', 'Walk-in', 'Other'].map((s) => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Priority" fullWidth value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}>
                  {['Hot', 'Warm', 'Cold'].map((p) => (
                    <MenuItem key={p} value={p}>{p}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Preferred Locality" fullWidth value={form.preferredLocation} onChange={(e) => setForm((p) => ({ ...p, preferredLocation: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="Preferred City" fullWidth value={form.preferredCity} onChange={(e) => setForm((p) => ({ ...p, preferredCity: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField label="PIN Code" fullWidth value={form.preferredPinCode} onChange={(e) => setForm((p) => ({ ...p, preferredPinCode: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Interested Property" fullWidth value={form.interestedProperty} onChange={(e) => setForm((p) => ({ ...p, interestedProperty: e.target.value }))}>
                  <MenuItem value="">None</MenuItem>
                  {properties.map((p) => (
                    <MenuItem key={p._id} value={p._id}>{p.title} ({p.propertyCode})</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Assign Branch" fullWidth value={form.branchId} onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))}>
                  <MenuItem value="">Unassigned</MenuItem>
                  {branches.map((b) => (
                    <MenuItem key={b._id} value={b._id}>{b.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField select label="Assign Executive" fullWidth value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}>
                  <MenuItem value="">Self / Default</MenuItem>
                  {employees.map((emp) => (
                    <MenuItem key={emp.id} value={emp.id}>{emp.name} ({emp.role})</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Create Lead</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={openCsv} onClose={() => setOpenCsv(false)} fullWidth maxWidth="sm">
        <DialogTitle>Bulk CSV Lead Import</DialogTitle>
        <DialogContent>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
            Paste CSV with header row: name,phone,email,budget,preferredLocation,priority
          </Typography>
          <TextField
            multiline
            rows={6}
            fullWidth
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenCsv(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCsvImport}>Import Leads</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(detailLead)} onClose={() => setDetailLead(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>{detailLead?.name}</Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {detailLead?.leadCode} · {detailLead?.phone} · Score {detailLead?.score}/100
              </Typography>
            </Box>
            {detailLead && (
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }} useFlexGap>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={async () => {
                    try {
                      const res = await routingApi.autoRouteLead(detailLead._id, {
                        ignoreWorkingHours: true,
                      })
                      setSuccess(`Routed to ${res.selectedBranch.name}`)
                      await openDetails(detailLead._id)
                      await loadAll()
                    } catch (err) {
                      setError(err.message)
                    }
                  }}
                >
                  Smart Route
                </Button>
                {!detailLead.convertedCustomerId && (
                  <Button size="small" variant="contained" color="secondary" onClick={() => handleConvert(detailLead._id)}>
                    Convert to Customer
                  </Button>
                )}
                {hasPermission('leads', 'delete') && (
                  <Button
                    size="small"
                    color="error"
                    onClick={async () => {
                      try {
                        await leadsApi.remove(detailLead._id)
                        setDetailLead(null)
                        setSuccess('Lead deleted.')
                        await loadAll()
                      } catch (err) {
                        setError(err.message)
                      }
                    }}
                  >
                    Delete
                  </Button>
                )}
              </Stack>
            )}
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          {detailLead && (
            <Stack spacing={2}>
              <TextField
                select
                size="small"
                label="Pipeline Stage"
                value={detailLead.status}
                onChange={(e) => handleStageChange(detailLead._id, e.target.value)}
              >
                {PIPELINE_STAGES.map((s) => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </TextField>

              <Divider />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Log Follow-up</Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <TextField
                  select
                  size="small"
                  value={followUpChannel}
                  onChange={(e) => setFollowUpChannel(e.target.value)}
                  sx={{ minWidth: { xs: '100%', sm: 130 } }}
                >
                  {['Phone Call', 'Meeting', 'WhatsApp', 'Email', 'Note'].map((c) => (
                    <MenuItem key={c} value={c}>{c}</MenuItem>
                  ))}
                </TextField>
                <TextField
                  size="small"
                  fullWidth
                  label="Follow-up note..."
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                />
                <Button variant="outlined" onClick={handleAddFollowUp}>Save</Button>
              </Stack>

              <Divider />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Activity Timeline</Typography>
              <Stack spacing={1}>
                {(detailLead.activityTimeline || []).map((entry, idx) => (
                  <Box key={idx} sx={{ p: 1, borderRadius: 2, bgcolor: 'background.default' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{entry.action}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {entry.description} · {new Date(entry.createdAt).toLocaleString()}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailLead(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
