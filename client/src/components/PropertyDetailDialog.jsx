import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import VerifiedIcon from '@mui/icons-material/Verified'
import { propertiesApi, resolveAssetUrl } from '../api/client.js'
import { useAuth } from '../context/useAuth.js'

export default function PropertyDetailDialog({ property, open, onClose, onUpdated }) {
  const { hasPermission } = useAuth()
  const [tab, setTab] = useState(0)
  const [actionError, setActionError] = useState('')

  if (!property) return null

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return
    setActionError('')
    try {
      await propertiesApi.uploadImages(property._id, files)
      await onUpdated(property._id)
    } catch (err) {
      setActionError(err.message)
    }
  }

  const handleFloorPlan = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setActionError('')
    try {
      await propertiesApi.uploadFloorPlan(property._id, file)
      await onUpdated(property._id)
    } catch (err) {
      setActionError(err.message)
    }
  }

  const handleDocUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setActionError('')
    try {
      await propertiesApi.uploadDocument(property._id, file, {
        title: file.name,
        category: 'Ownership',
      })
      await onUpdated(property._id)
    } catch (err) {
      setActionError(err.message)
    }
  }

  const handleVerify = async (status) => {
    setActionError('')
    try {
      await propertiesApi.verify(property._id, status)
      await onUpdated(property._id)
    } catch (err) {
      setActionError(err.message)
    }
  }

  const mapQuery =
    property.latitude != null && property.longitude != null
      ? `${property.latitude},${property.longitude}`
      : encodeURIComponent(`${property.location} ${property.city}`)

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {property.title}
              </Typography>
              {property.verificationStatus === 'verified' && (
                <VerifiedIcon color="primary" fontSize="small" />
              )}
            </Stack>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {property.propertyCode} · {property.location} {property.city ? `, ${property.city}` : ''}
            </Typography>
          </Box>
          <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 700 }}>
            ₹{Number(property.price || 0).toLocaleString('en-IN')}
          </Typography>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        {actionError && <Alert severity="error" sx={{ mb: 2 }}>{actionError}</Alert>}
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{ mb: 2 }}>
          <Tab label="Overview & Media" />
          <Tab label="Listing Specs" />
          <Tab label="Price History" />
          <Tab label="Docs & Verification" />
        </Tabs>

        {tab === 0 && (
          <Stack spacing={2.5}>
            <Grid container spacing={1.5}>
              {(property.images || []).map((img, idx) => (
                <Grid size={{ xs: 6, sm: 4 }} key={idx}>
                  <Box
                    component="img"
                    src={resolveAssetUrl(img)}
                    alt={`${property.title} ${idx + 1}`}
                    sx={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 2 }}
                  />
                </Grid>
              ))}
              {(!property.images || property.images.length === 0) && (
                <Grid size={{ xs: 12 }}>
                  <Box sx={{ p: 3, textAlign: 'center', bgcolor: 'background.default', borderRadius: 2 }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No property photos uploaded yet.
                    </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>

            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {property.description || 'No property description provided.'}
            </Typography>

            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }} useFlexGap>
              {(property.amenities || []).map((am) => (
                <Chip key={am} size="small" label={am} variant="outlined" />
              ))}
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
              <Button
                size="small"
                variant="outlined"
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
              >
                Open in Google Maps
              </Button>
              {property.videoUrl && (
                <Button size="small" variant="outlined" href={property.videoUrl} target="_blank">
                  Watch Video
                </Button>
              )}
              {property.tour360Url && (
                <Button size="small" variant="outlined" href={property.tour360Url} target="_blank">
                  360° Virtual Tour
                </Button>
              )}
              {property.floorPlanUrl && (
                <Button size="small" variant="outlined" href={resolveAssetUrl(property.floorPlanUrl)} target="_blank">
                  View Floor Plan
                </Button>
              )}
            </Stack>

            {hasPermission('properties', 'edit') && (
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
                <Button component="label" size="small" variant="contained">
                  Add Photos
                  <input type="file" hidden multiple accept="image/*" onChange={handleImageUpload} />
                </Button>
                <Button component="label" size="small" variant="outlined">
                  Upload Floor Plan
                  <input type="file" hidden accept="image/*,.pdf" onChange={handleFloorPlan} />
                </Button>
              </Stack>
            )}
          </Stack>
        )}

        {tab === 1 && (
          <Grid container spacing={2}>
            {[
              ['Unique ID', property.propertyCode],
              ['Category', property.category],
              ['Property Type', property.propertyType],
              ['Transaction', property.transactionType],
              ['Status', property.status],
              ['Configuration', `${property.bhk} BHK · ${property.bathrooms} Bath · ${property.balconies} Balcony`],
              ['Carpet Area', `${property.carpetArea || 0} sq.ft`],
              ['Built-up Area', `${property.builtUpArea || 0} sq.ft`],
              ['Super Built-up', `${property.superBuiltUpArea || property.areaSqFt || 0} sq.ft`],
              ['Floor Info', property.floorNumber || 'N/A'],
              ['Facing', property.facing || 'N/A'],
              ['Furnishing', property.furnishingStatus],
              ['Negotiable', property.negotiable ? 'Yes' : 'Fixed Price'],
              ['Maintenance', `₹${property.maintenanceCharges || 0}/mo`],
              ['Owner', property.ownerId?.name || 'Unlinked'],
              ['Branch', property.branchId?.name || 'Company Pool'],
            ].map(([label, value]) => (
              <Grid size={{ xs: 6, sm: 4 }} key={label}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                  {label}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {value}
                </Typography>
              </Grid>
            ))}
          </Grid>
        )}

        {tab === 2 && (
          <Stack spacing={1.5}>
            {(property.priceHistory || []).map((entry, idx) => (
              <Box key={idx} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    ₹{Number(entry.price).toLocaleString('en-IN')}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {new Date(entry.changedAt).toLocaleString()}
                  </Typography>
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {entry.note}
                </Typography>
              </Box>
            ))}
          </Stack>
        )}

        {tab === 3 && (
          <Stack spacing={2}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Verification Status:
                </Typography>
                <Chip
                  size="small"
                  label={property.verificationStatus}
                  color={property.verificationStatus === 'verified' ? 'success' : 'warning'}
                />
              </Stack>
              {hasPermission('properties', 'approve') && (
                <Stack direction="row" spacing={1}>
                  <Button size="small" color="success" variant="outlined" onClick={() => handleVerify('verified')}>
                    Verify
                  </Button>
                  <Button size="small" color="error" variant="outlined" onClick={() => handleVerify('rejected')}>
                    Reject
                  </Button>
                </Stack>
              )}
            </Stack>

            <Divider />

            {hasPermission('properties', 'edit') && (
              <Button component="label" size="small" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
                Upload Property Document
                <input type="file" hidden accept=".pdf,image/*" onChange={handleDocUpload} />
              </Button>
            )}

            <Stack spacing={1}>
              {(property.documents || []).map((doc) => (
                <Stack key={doc._id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="body2">{doc.title} ({doc.category})</Typography>
                  <Button size="small" href={resolveAssetUrl(doc.fileUrl)} target="_blank">View</Button>
                </Stack>
              ))}
              {(!property.documents || property.documents.length === 0) && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  No property documents uploaded yet.
                </Typography>
              )}
            </Stack>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}
