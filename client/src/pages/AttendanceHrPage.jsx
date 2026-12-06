import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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
import { hrApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const LEAVE_COLORS = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
}

export default function AttendanceHrPage() {
  const { hasPermission } = useAuth()
  const [attendance, setAttendance] = useState([])
  const [leaves, setLeaves] = useState([])
  const [leaveForm, setLeaveForm] = useState({
    leaveType: 'casual',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = useCallback(async () => {
    try {
      const [attList, leaveList] = await Promise.all([
        hrApi.listAttendance(),
        hrApi.listLeaves(),
      ])
      setAttendance(attList)
      setLeaves(leaveList)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadData])

  const handleCheckIn = async () => {
    setError('')
    setSuccess('')
    try {
      await hrApi.checkIn()
      setSuccess('Checked in for today.')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleCheckOut = async () => {
    setError('')
    setSuccess('')
    try {
      await hrApi.checkOut()
      setSuccess('Checked out for today.')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleApplyLeave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    try {
      await hrApi.applyLeave(leaveForm)
      setLeaveForm((p) => ({ ...p, reason: '' }))
      setSuccess('Leave application submitted.')
      await loadData()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Employee Attendance & Leaves
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          <Button variant="contained" color="success" onClick={handleCheckIn}>
            Check In
          </Button>
          <Button variant="outlined" color="warning" onClick={handleCheckOut}>
            Check Out
          </Button>
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                Attendance Log
              </Typography>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Date</TableCell>
                      <TableCell>Employee</TableCell>
                      <TableCell>Check In</TableCell>
                      <TableCell>Check Out</TableCell>
                      <TableCell>Hours</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {attendance.map((rec) => (
                      <TableRow key={rec._id}>
                        <TableCell>{rec.date}</TableCell>
                        <TableCell>{rec.userId?.name || 'Me'}</TableCell>
                        <TableCell>
                          {rec.checkInAt ? new Date(rec.checkInAt).toLocaleTimeString() : '—'}
                        </TableCell>
                        <TableCell>
                          {rec.checkOutAt ? new Date(rec.checkOutAt).toLocaleTimeString() : '—'}
                        </TableCell>
                        <TableCell>
                          {rec.workMinutes ? `${(rec.workMinutes / 60).toFixed(1)}h` : '—'}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={rec.status} />
                        </TableCell>
                      </TableRow>
                    ))}
                    {attendance.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                            No attendance records yet.
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2.5}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Apply for Leave
                </Typography>
                <Box component="form" onSubmit={handleApplyLeave}>
                  <Stack spacing={2}>
                    <TextField
                      select
                      size="small"
                      label="Leave Type"
                      value={leaveForm.leaveType}
                      onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))}
                    >
                      {['casual', 'sick', 'earned', 'unpaid'].map((t) => (
                        <MenuItem key={t} value={t}>
                          {t}
                        </MenuItem>
                      ))}
                    </TextField>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                      <TextField
                        type="date"
                        size="small"
                        label="Start Date"
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                        value={leaveForm.startDate}
                        onChange={(e) => setLeaveForm((p) => ({ ...p, startDate: e.target.value }))}
                      />
                      <TextField
                        type="date"
                        size="small"
                        label="End Date"
                        InputLabelProps={{ shrink: true }}
                        fullWidth
                        value={leaveForm.endDate}
                        onChange={(e) => setLeaveForm((p) => ({ ...p, endDate: e.target.value }))}
                      />
                    </Stack>
                    <TextField
                      label="Reason"
                      required
                      multiline
                      rows={2}
                      value={leaveForm.reason}
                      onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
                    />
                    <Button type="submit" variant="contained">
                      Submit Leave Request
                    </Button>
                  </Stack>
                </Box>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>
                  Leave Requests
                </Typography>
                <Stack spacing={1.5}>
                  {leaves.map((lv) => (
                    <Box key={lv._id} sx={{ pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {lv.userId?.name || 'Employee'} · {lv.leaveType}
                        </Typography>
                        <Chip size="small" label={lv.status} color={LEAVE_COLORS[lv.status] || 'default'} />
                      </Stack>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        {lv.startDate} to {lv.endDate} · {lv.reason}
                      </Typography>
                      {lv.status === 'pending' && hasPermission('employees', 'approve') && (
                        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                          <Button
                            size="small"
                            color="success"
                            variant="outlined"
                            onClick={async () => {
                              try {
                                await hrApi.reviewLeave(lv._id, { status: 'approved' })
                                setSuccess('Leave request approved.')
                                await loadData()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            onClick={async () => {
                              try {
                                await hrApi.reviewLeave(lv._id, { status: 'rejected' })
                                setSuccess('Leave request rejected.')
                                await loadData()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            Reject
                          </Button>
                        </Stack>
                      )}
                    </Box>
                  ))}
                  {leaves.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No leave requests found.
                    </Typography>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  )
}
