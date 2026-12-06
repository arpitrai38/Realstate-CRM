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
import { documentsApi, resolveAssetUrl } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

const DOC_STATUS_COLOR = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
}

export default function DocumentsPage() {
  const { hasPermission } = useAuth()
  const [docs, setDocs] = useState([])
  const [summary, setSummary] = useState({ total: 0, pendingVerification: 0, approved: 0, expiringSoon: 0 })
  const [templates, setTemplates] = useState([])
  const [openUpload, setOpenUpload] = useState(false)
  const [openTemplates, setOpenTemplates] = useState(false)
  const [uploadForm, setUploadForm] = useState({
    title: '',
    category: 'Agreement',
    linkedEntityType: 'Company',
    expiryDate: '',
    file: null,
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadAll = useCallback(async () => {
    try {
      const [docList, sum, tmpls] = await Promise.all([
        documentsApi.list(),
        documentsApi.getSummary(),
        documentsApi.getTemplates(),
      ])
      setDocs(docList)
      setSummary(sum)
      setTemplates(tmpls)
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

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!uploadForm.file) return
    setError('')
    setSuccess('')
    try {
      await documentsApi.upload(uploadForm.file, {
        title: uploadForm.title || uploadForm.file.name,
        category: uploadForm.category,
        linkedEntityType: uploadForm.linkedEntityType,
        expiryDate: uploadForm.expiryDate,
      })
      setOpenUpload(false)
      setUploadForm({ title: '', category: 'Agreement', linkedEntityType: 'Company', expiryDate: '', file: null })
      setSuccess('Document uploaded.')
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
            Document & Legal Vault
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          <Button variant="outlined" onClick={() => setOpenTemplates(true)}>
            Agreement Templates
          </Button>
          {hasPermission('documents', 'create') && (
            <Button variant="contained" onClick={() => setOpenUpload(true)}>
              + Upload Document
            </Button>
          )}
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}
      {summary.expiringSoon > 0 && (
        <Alert severity="warning">
          {summary.expiringSoon} legal document(s) are expiring within the next 30 days.
        </Alert>
      )}

      <Grid container spacing={2}>
        {[
          { label: 'Total Documents', value: summary.total },
          { label: 'Pending Verification', value: summary.pendingVerification },
          { label: 'Approved', value: summary.approved },
          { label: 'Expiring in 30d', value: summary.expiringSoon },
        ].map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>{kpi.label}</Typography>
                <Typography variant="h4" sx={{ fontWeight: 800, mt: 0.5 }}>{kpi.value}</Typography>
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
                <TableCell>Document</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Version</TableCell>
                <TableCell>Verification</TableCell>
                <TableCell>Signature</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {docs.map((doc) => (
                <TableRow key={doc._id} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{doc.title}</Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {doc.expiryDate ? `Expires: ${new Date(doc.expiryDate).toLocaleDateString()}` : 'No expiry'}
                    </Typography>
                  </TableCell>
                  <TableCell>{doc.category}</TableCell>
                  <TableCell>v{doc.version}</TableCell>
                  <TableCell>
                    <Chip size="small" label={doc.verificationStatus} color={DOC_STATUS_COLOR[doc.verificationStatus] || 'default'} />
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={doc.signatureStatus === 'signed' ? `Signed (${doc.signedByName})` : doc.signatureStatus}
                      color={doc.signatureStatus === 'signed' ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                      <Button size="small" href={resolveAssetUrl(doc.fileUrl)} target="_blank">Download</Button>
                      <Button component="label" size="small">
                        New Ver
                        <input
                          type="file"
                          hidden
                          accept=".pdf,image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0]
                            e.target.value = ''
                            if (!f) return
                            try {
                              await documentsApi.uploadVersion(doc._id, f, 'Updated version')
                              setSuccess('New document version uploaded.')
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        />
                      </Button>
                      {doc.verificationStatus === 'pending' && hasPermission('documents', 'approve') && (
                        <>
                          <Button
                            size="small"
                            color="success"
                            variant="outlined"
                            onClick={async () => {
                              try {
                                await documentsApi.verify(doc._id, 'approved')
                                setSuccess('Document approved.')
                                await loadAll()
                              } catch (err) {
                                setError(err.message)
                              }
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="small"
                            color="warning"
                            onClick={async () => {
                              try {
                                await documentsApi.verify(doc._id, 'rejected')
                                setSuccess('Document rejected.')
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
                      {doc.signatureStatus !== 'signed' && (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={async () => {
                            try {
                              await documentsApi.sign(doc._id)
                              setSuccess('Digital signature captured.')
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                        >
                          Sign
                        </Button>
                      )}
                      {hasPermission('documents', 'delete') && (
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await documentsApi.remove(doc._id)
                              setSuccess('Document deleted.')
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
              {docs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>No documents uploaded yet.</Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={openUpload} onClose={() => setOpenUpload(false)} fullWidth maxWidth="xs">
        <DialogTitle>Upload Legal Document</DialogTitle>
        <Box component="form" onSubmit={handleUpload}>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 0.5 }}>
              <TextField label="Title" required value={uploadForm.title} onChange={(e) => setUploadForm((p) => ({ ...p, title: e.target.value }))} />
              <TextField select label="Category" value={uploadForm.category} onChange={(e) => setUploadForm((p) => ({ ...p, category: e.target.value }))}>
                {['Property Ownership', 'Registry', 'Agreement', 'Customer KYC', 'Employee Document', 'Other'].map((c) => (
                  <MenuItem key={c} value={c}>{c}</MenuItem>
                ))}
              </TextField>
              <TextField
                type="date"
                label="Expiry Date (optional)"
                InputLabelProps={{ shrink: true }}
                value={uploadForm.expiryDate}
                onChange={(e) => setUploadForm((p) => ({ ...p, expiryDate: e.target.value }))}
              />
              <Button component="label" variant="outlined">
                {uploadForm.file ? uploadForm.file.name : 'Choose PDF or Image'}
                <input
                  type="file"
                  hidden
                  accept=".pdf,image/*"
                  onChange={(e) => setUploadForm((p) => ({ ...p, file: e.target.files?.[0] || null }))}
                />
              </Button>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpenUpload(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={!uploadForm.file}>Upload</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={openTemplates} onClose={() => setOpenTemplates(false)} fullWidth maxWidth="sm">
        <DialogTitle>Agreement & Legal Templates</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {templates.map((t) => (
              <Box key={t.id} sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default' }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{t.title}</Typography>
                  <Button
                    size="small"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${t.title}\n\n${t.body}`)
                      setSuccess(`Copied "${t.title}" template text.`)
                    }}
                  >
                    Copy
                  </Button>
                </Stack>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>{t.body}</Typography>
              </Box>
            ))}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenTemplates(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
