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
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material'
import { customersApi, employeesApi, leadsApi, tasksApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const PRIORITY_COLOR = {
  Urgent: 'error',
  High: 'warning',
  Medium: 'primary',
  Low: 'default',
}

const EMPTY_TASK = {
  title: '',
  description: '',
  taskType: 'Follow-up',
  priority: 'Medium',
  dueDate: new Date().toISOString().slice(0, 16),
  repeatRule: 'none',
  assignedTo: '',
  leadId: '',
  customerId: '',
}

export default function TasksPage() {
  const { hasPermission } = useAuth()
  const [tasks, setTasks] = useState([])
  const [summary, setSummary] = useState({ daily: 0, upcoming: 0, overdue: 0, completed: 0 })
  const [bucket, setBucket] = useState('all')
  const [employees, setEmployees] = useState([])
  const [leads, setLeads] = useState([])
  const [customers, setCustomers] = useState([])
  const [openForm, setOpenForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_TASK)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [taskList, sum, empList, leadList, custList] = await Promise.all([
        tasksApi.list(bucket !== 'all' ? { bucket } : {}),
        tasksApi.getSummary(),
        employeesApi.list().catch(() => []),
        leadsApi.list().catch(() => []),
        customersApi.list().catch(() => []),
      ])
      setTasks(taskList)
      setSummary(sum)
      setEmployees(empList)
      setLeads(leadList)
      setCustomers(custList)
    } catch (err) {
      setError(err.message)
    }
  }, [bucket])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAll()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  const openCreateTask = () => {
    setEditingId(null)
    setForm({ ...EMPTY_TASK, dueDate: new Date().toISOString().slice(0, 16) })
    setOpenForm(true)
  }

  const openEditTask = (task) => {
    setEditingId(task._id)
    setForm({
      title: task.title || '',
      description: task.description || '',
      taskType: task.taskType || 'Follow-up',
      priority: task.priority || 'Medium',
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '',
      repeatRule: task.repeatRule || 'none',
      assignedTo: task.assignedTo?._id || task.assignedTo || '',
      leadId: task.leadId?._id || task.leadId || '',
      customerId: task.customerId?._id || task.customerId || '',
    })
    setOpenForm(true)
  }

  const handleSaveTask = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      const payload = {
        ...form,
        assignedTo: form.assignedTo || undefined,
        leadId: form.leadId || null,
        customerId: form.customerId || null,
      }
      if (editingId) {
        await tasksApi.update(editingId, payload)
        setSuccess('Task updated.')
      } else {
        await tasksApi.create(payload)
        setSuccess('Task scheduled.')
      }
      setOpenForm(false)
      setEditingId(null)
      setForm(EMPTY_TASK)
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleComplete = async (id) => {
    setError('')
    try {
      await tasksApi.complete(id)
      setSuccess('Task marked complete.')
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteTask = async (id) => {
    setError('')
    try {
      await tasksApi.remove(id)
      setSuccess('Task deleted.')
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
            Follow-ups & Task Management
          </Typography>
        </Box>
        {hasPermission('tasks', 'create') && (
          <Button variant="contained" onClick={openCreateTask}>
            + Schedule Task
          </Button>
        )}
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {[
          { label: "Today's Follow-ups", value: summary.daily, key: 'daily' },
          { label: 'Upcoming', value: summary.upcoming, key: 'upcoming' },
          { label: 'Overdue', value: summary.overdue, key: 'overdue' },
          { label: 'Completed', value: summary.completed, key: 'completed' },
        ].map((card) => (
          <Grid size={{ xs: 6, md: 3 }} key={card.key}>
            <Card
              variant="outlined"
              onClick={() => setBucket(card.key)}
              sx={{
                cursor: 'pointer',
                borderColor: bucket === card.key ? 'primary.main' : 'divider',
              }}
            >
              <CardContent>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {card.label}
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>
                  {card.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Tabs value={bucket} onChange={(_, v) => setBucket(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
        <Tab label="All Tasks" value="all" />
        <Tab label="Daily" value="daily" />
        <Tab label="Upcoming" value="upcoming" />
        <Tab label="Overdue" value="overdue" />
        <Tab label="Completed" value="completed" />
      </Tabs>

      <Stack spacing={1.5}>
        {tasks.map((task) => (
          <Card key={task._id} variant="outlined">
            <CardContent>
              <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
                <Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{task.title}</Typography>
                    <Chip size="small" label={task.taskType} variant="outlined" />
                    <Chip size="small" label={task.priority} color={PRIORITY_COLOR[task.priority] || 'default'} />
                    {task.repeatRule !== 'none' && <Chip size="small" label={`Repeats: ${task.repeatRule}`} />}
                  </Stack>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                    Due: {new Date(task.dueDate).toLocaleString()} · Assigned to: {task.assignedTo?.name || 'Me'}
                    {task.leadId ? ` · Lead: ${task.leadId.name}` : ''}
                    {task.customerId ? ` · Customer: ${task.customerId.name}` : ''}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                  <Chip size="small" label={task.status} color={task.status === 'Completed' ? 'success' : 'default'} />
                  {task.status !== 'Completed' && hasPermission('tasks', 'edit') && (
                    <>
                      <Button size="small" onClick={() => openEditTask(task)}>
                        Edit
                      </Button>
                      <Button size="small" variant="contained" color="success" onClick={() => handleComplete(task._id)}>
                        Complete
                      </Button>
                    </>
                  )}
                  {hasPermission('tasks', 'delete') && (
                    <Button size="small" color="error" onClick={() => handleDeleteTask(task._id)}>
                      Delete
                    </Button>
                  )}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ))}
        {tasks.length === 0 && (
          <Alert severity="info">No tasks in this bucket.</Alert>
        )}
      </Stack>

      <Dialog open={openForm} onClose={() => setOpenForm(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingId ? 'Edit Task' : 'Schedule Follow-up / Task'}</DialogTitle>
        <Box component="form" onSubmit={handleSaveTask}>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12 }}>
                <TextField label="Task Title" required fullWidth value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Task Type" fullWidth value={form.taskType} onChange={(e) => setForm((p) => ({ ...p, taskType: e.target.value }))}>
                  {['Phone Call', 'Meeting', 'Follow-up', 'Site Visit Prep', 'Document Collection', 'Other'].map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Priority" fullWidth value={form.priority} onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}>
                  {['Low', 'Medium', 'High', 'Urgent'].map((p) => (
                    <MenuItem key={p} value={p}>{p}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  type="datetime-local"
                  label="Due Date & Time"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  required
                  value={form.dueDate}
                  onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField select label="Repeat" fullWidth value={form.repeatRule} onChange={(e) => setForm((p) => ({ ...p, repeatRule: e.target.value }))}>
                  {['none', 'daily', 'weekly', 'monthly'].map((r) => (
                    <MenuItem key={r} value={r}>{r}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField select label="Assign To" fullWidth value={form.assignedTo} onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}>
                  <MenuItem value="">Me</MenuItem>
                  {employees.map((e) => (
                    <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField select label="Link Lead" fullWidth value={form.leadId} onChange={(e) => setForm((p) => ({ ...p, leadId: e.target.value }))}>
                  <MenuItem value="">None</MenuItem>
                  {leads.map((l) => (
                    <MenuItem key={l._id} value={l._id}>{l.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField select label="Link Customer" fullWidth value={form.customerId} onChange={(e) => setForm((p) => ({ ...p, customerId: e.target.value }))}>
                  <MenuItem value="">None</MenuItem>
                  {customers.map((c) => (
                    <MenuItem key={c._id} value={c._id}>{c.name}</MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenForm(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Save Task</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  )
}
