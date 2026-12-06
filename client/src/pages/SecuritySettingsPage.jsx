import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import DownloadIcon from '@mui/icons-material/Download'
import { authApi, companyApi, notificationsApi } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const PREF_LABELS = [
  ['inApp', 'In-App Notifications'],
  ['email', 'Email Alerts'],
  ['sms', 'SMS Alerts'],
  ['whatsapp', 'WhatsApp Alerts'],
  ['newLeadAlert', 'New Lead Alerts'],
  ['leadAssignmentAlert', 'Lead Assignment Alerts'],
  ['followUpReminder', 'Follow-up Reminders'],
  ['siteVisitReminder', 'Site Visit Reminders'],
  ['paymentReminder', 'Payment Reminders'],
]

export default function SecuritySettingsPage() {
  const { user, hasPermission } = useAuth()
  const [sessions, setSessions] = useState({ twoFactorEnabled: false, activeSessionsCount: 0, loginHistory: [] })
  const [prefs, setPrefs] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadSessions = useCallback(async () => {
    try {
      const [sessRes, prefRes] = await Promise.all([
        authApi.getSessions(),
        notificationsApi.getPreferences().catch(() => null),
      ])
      setSessions(sessRes)
      if (prefRes) setPrefs(prefRes)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSessions()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadSessions])

  const handleToggle2FA = async (e) => {
    const enabled = e.target.checked
    setError('')
    setSuccess('')
    try {
      const res = await authApi.toggleTwoFactor(enabled)
      setSessions((p) => ({ ...p, twoFactorEnabled: res.twoFactorEnabled }))
      setSuccess(`Two-factor authentication ${res.twoFactorEnabled ? 'enabled' : 'disabled'}.`)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleTogglePref = async (key, checked) => {
    setError('')
    setSuccess('')
    try {
      const updated = await notificationsApi.updatePreferences({ [key]: checked })
      setPrefs(updated)
      setSuccess('Notification preference saved.')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDownloadBackup = async () => {
    setError('')
    try {
      const backup = await companyApi.downloadBackup()
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `estateflow-company-backup-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setSuccess('Database backup downloaded.')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          Security, Sessions & Database Backup
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={2.5}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Account Security</Typography>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>Two-Factor Authentication (2FA)</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>Extra verification layer on sign in</Typography>
                  </Box>
                  <Switch checked={sessions.twoFactorEnabled} onChange={handleToggle2FA} />
                </Stack>
                <Typography variant="body2">
                  Active Refresh Token Sessions: <strong>{sessions.activeSessionsCount}</strong>
                </Typography>

                {user?.role !== 'super_admin' && hasPermission('settings', 'export') && (
                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={handleDownloadBackup}
                  >
                    Download Tenant JSON Backup
                  </Button>
                )}

                {prefs && (
                  <>
                    <Divider />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Notification Preferences
                    </Typography>
                    <Stack spacing={1}>
                      {PREF_LABELS.map(([key, label]) => (
                        <Stack
                          key={key}
                          direction="row"
                          sx={{ justifyContent: 'space-between', alignItems: 'center' }}
                        >
                          <Typography variant="body2">{label}</Typography>
                          <Switch
                            size="small"
                            checked={Boolean(prefs[key])}
                            onChange={(e) => handleTogglePref(key, e.target.checked)}
                          />
                        </Stack>
                      ))}
                    </Stack>
                  </>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600 }} gutterBottom>Recent Login History</Typography>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Timestamp</TableCell>
                      <TableCell>IP Address</TableCell>
                      <TableCell>Device / Agent</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sessions.loginHistory.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell>{new Date(item.loggedInAt).toLocaleString()}</TableCell>
                        <TableCell>{item.ipAddress || '—'}</TableCell>
                        <TableCell sx={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.userAgent || '—'}
                        </TableCell>
                      </TableRow>
                    ))}
                    {sessions.loginHistory.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} align="center" sx={{ py: 3 }}>
                          <Typography variant="body2" sx={{ color: 'text.secondary' }}>No login history recorded.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  )
}
