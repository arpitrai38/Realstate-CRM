import { useCallback, useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  LinearProgress,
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
import ApartmentIcon from '@mui/icons-material/Apartment'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import DeleteIcon from '@mui/icons-material/Delete'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import GridViewIcon from '@mui/icons-material/GridView'
import HomeWorkIcon from '@mui/icons-material/HomeWork'
import MapIcon from '@mui/icons-material/Map'
import SellIcon from '@mui/icons-material/Sell'
import StarIcon from '@mui/icons-material/Star'
import TableRowsIcon from '@mui/icons-material/TableRows'
import VerifiedIcon from '@mui/icons-material/Verified'
import VpnKeyIcon from '@mui/icons-material/VpnKey'
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined'
import { useSearchParams } from 'react-router-dom'
import { branchesApi, ownersApi, propertiesApi, resolveAssetUrl } from '../api/client.js'
import ExecutiveSearchField from '../components/ExecutiveSearchField.jsx'
import PropertyDetailDialog from '../components/PropertyDetailDialog.jsx'
import PropertyFormDialog from '../components/PropertyFormDialog.jsx'
import { EMPTY_PROPERTY_FORM, propertyToForm } from '../utils/propertyForm.js'
import { useAuth } from '../context/useAuth.js'

const STATUS_COLOR = {
  Available: 'success',
  Reserved: 'warning',
  Sold: 'default',
  Rented: 'info',
}

function formatPriceShort(value) {
  const num = Number(value) || 0
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)}Cr`
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`
  return `₹${num.toLocaleString('en-IN')}`
}

function getCompleteness(p) {
  const checks = [
    Boolean(p.title),
    Boolean(p.description),
    Boolean(p.price),
    Boolean(p.location),
    Boolean(p.superBuiltUpArea || p.carpetArea || p.areaSqFt),
    Boolean(p.images?.length),
    Boolean(p.ownerId),
    Boolean(p.latitude != null && p.longitude != null),
  ]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}

export default function PropertiesPage() {
  const { hasPermission } = useAuth()
  const [searchParams] = useSearchParams()
  const [properties, setProperties] = useState([])
  const [summary, setSummary] = useState({ total: 0, available: 0, forSell: 0, forRent: 0, soldOrRented: 0 })
  const [owners, setOwners] = useState([])
  const [branches, setBranches] = useState([])
  const [viewMode, setViewMode] = useState('grid')
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: '',
    transactionType: '',
    status: '',
    minBhk: '',
  })
  const [formState, setFormState] = useState({ open: false, editingId: null, initial: EMPTY_PROPERTY_FORM })
  const [detailProperty, setDetailProperty] = useState(null)
  const [mapActiveProperty, setMapActiveProperty] = useState(null)
  const [compareIds, setCompareIds] = useState([])
  const [compareItems, setCompareItems] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const q = searchParams.get('search')
    if (q !== null) {
      const timer = setTimeout(() => setFilters((p) => ({ ...p, search: q })), 0)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [searchParams])

  const loadAll = useCallback(async () => {
    try {
      setError('')
      const [list, sum, ownerList, branchList] = await Promise.all([
        propertiesApi.list(filters),
        propertiesApi.getSummary(),
        ownersApi.list().catch(() => []),
        branchesApi.list().catch(() => []),
      ])
      setProperties(list)
      setSummary(sum)
      setOwners(ownerList)
      setBranches(branchList)
      if (list.length > 0) {
        setMapActiveProperty((prev) => prev || list[0])
      }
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

  const handleSaveProperty = async (payload, imageFiles) => {
    setError('')
    setSuccess('')
    try {
      let saved
      if (formState.editingId) {
        saved = await propertiesApi.update(formState.editingId, payload)
        setSuccess('Property updated.')
      } else {
        saved = await propertiesApi.create(payload)
        setSuccess('Property listed successfully.')
      }
      if (imageFiles.length > 0) {
        await propertiesApi.uploadImages(saved._id, imageFiles)
      }
      setFormState({ open: false, editingId: null, initial: EMPTY_PROPERTY_FORM })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : prev.length < 3 ? [...prev, id] : prev,
    )
  }

  const openCompare = async () => {
    const items = await propertiesApi.compare(compareIds)
    setCompareItems(items)
  }

  const refreshDetail = async (id) => {
    const fresh = await propertiesApi.getById(id)
    setDetailProperty(fresh)
    await loadAll()
  }

  const kpiCards = [
    {
      label: 'Total Properties',
      value: summary.total,
      gradient: 'linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%)',
      icon: <HomeWorkIcon />,
    },
    {
      label: 'Available',
      value: summary.available,
      gradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
      icon: <CheckCircleIcon />,
    },
    {
      label: 'For Sale / Buy',
      value: summary.forSell,
      gradient: 'linear-gradient(135deg, #2563eb 0%, #0ea5e9 100%)',
      icon: <SellIcon />,
    },
    {
      label: 'For Rent',
      value: summary.forRent,
      gradient: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
      icon: <VpnKeyIcon />,
    },
  ]

  const activeMapQuery = mapActiveProperty
    ? mapActiveProperty.latitude != null && mapActiveProperty.longitude != null
      ? `${mapActiveProperty.latitude},${mapActiveProperty.longitude}`
      : `${mapActiveProperty.location} ${mapActiveProperty.city}`.trim()
    : ''

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            Manage Properties
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
          {compareIds.length >= 2 && (
            <Button variant="outlined" startIcon={<CompareArrowsIcon />} onClick={openCompare}>
              Compare ({compareIds.length})
            </Button>
          )}
          {hasPermission('properties', 'create') && (
            <Button
              variant="contained"
              onClick={() =>
                setFormState({ open: true, editingId: null, initial: EMPTY_PROPERTY_FORM })
              }
            >
              + Add Property
            </Button>
          )}
        </Stack>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Grid container spacing={2}>
        {kpiCards.map((kpi) => (
          <Grid size={{ xs: 6, md: 3 }} key={kpi.label}>
            <Box
              sx={{
                p: { xs: 1.75, sm: 2.1 },
                borderRadius: 3,
                background: kpi.gradient,
                color: 'white',
                boxShadow: '0 8px 20px rgba(37, 99, 235, 0.14)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1,
                height: '100%',
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ display: 'block', opacity: 0.9, fontWeight: 600 }}>
                  {kpi.label}
                </Typography>
                <Typography sx={{ mt: 0.5, fontSize: { xs: '1.35rem', sm: '1.55rem' }, fontWeight: 800, lineHeight: 1.2 }}>
                  {kpi.value}
                </Typography>
              </Box>
              <Box
                sx={{
                  width: { xs: 36, sm: 44 },
                  height: { xs: 36, sm: 44 },
                  flexShrink: 0,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255,255,255,0.22)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {kpi.icon}
              </Box>
            </Box>
          </Grid>
        ))}
      </Grid>

      <Card variant="outlined">
        <CardContent>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ alignItems: { lg: 'center' } }}>
            <ExecutiveSearchField
              aria-label="Search property title, ID, locality, or city"
              value={filters.search}
              onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              onClear={() => setFilters((p) => ({ ...p, search: '' }))}
              sx={{ flexGrow: 1, minWidth: { xs: '100%', lg: 220 } }}
            />
            <TextField
              select
              size="small"
              label="Category"
              value={filters.category}
              onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
              sx={{ minWidth: { xs: '100%', lg: 135 } }}
            >
              <MenuItem value="">All</MenuItem>
              {['Residential', 'Commercial', 'Industrial'].map((c) => (
                <MenuItem key={c} value={c}>{c}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Transaction"
              value={filters.transactionType}
              onChange={(e) => setFilters((p) => ({ ...p, transactionType: e.target.value }))}
              sx={{ minWidth: { xs: '100%', lg: 130 } }}
            >
              <MenuItem value="">All</MenuItem>
              {['Sell', 'Buy', 'Rent'].map((t) => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              size="small"
              label="Status"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
              sx={{ minWidth: { xs: '100%', lg: 130 } }}
            >
              <MenuItem value="">All Active</MenuItem>
              {['Available', 'Reserved', 'Sold', 'Rented'].map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={viewMode}
              onChange={(_, val) => val && setViewMode(val)}
              sx={{ alignSelf: { xs: 'flex-start', lg: 'auto' } }}
            >
              <ToggleButton value="grid" title="Cards Grid">
                <GridViewIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="table" title="Table View">
                <TableRowsIcon fontSize="small" />
              </ToggleButton>
              <ToggleButton value="split" title="Map Split View">
                <MapIcon fontSize="small" />
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </CardContent>
      </Card>

      {viewMode === 'grid' && (
        <Grid container spacing={2.5}>
          {properties.map((p) => (
            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={p._id}>
              <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <Box sx={{ position: 'relative', height: 170, bgcolor: '#e2e8f0' }}>
                  {p.images?.[0] ? (
                    <Box component="img" src={resolveAssetUrl(p.images[0])} alt={p.title} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', color: '#94a3b8' }}>
                      <ApartmentIcon sx={{ fontSize: 48 }} />
                    </Box>
                  )}
                  <Chip
                    size="small"
                    label={p.status}
                    color={STATUS_COLOR[p.status] || 'default'}
                    sx={{ position: 'absolute', top: 10, left: 10 }}
                  />
                  {p.isFeatured && (
                    <Chip
                      size="small"
                      icon={<StarIcon />}
                      label="Featured"
                      color="warning"
                      sx={{ position: 'absolute', top: 10, right: 10 }}
                    />
                  )}
                </Box>

                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ color: 'primary.main', fontWeight: 800 }}>
                      {formatPriceShort(p.price)}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                      {p.propertyCode}
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }} noWrap>
                      {p.title}
                    </Typography>
                    {p.verificationStatus === 'verified' && <VerifiedIcon color="primary" fontSize="small" />}
                  </Stack>

                  <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
                    {p.location}{p.city ? `, ${p.city}` : ''}
                  </Typography>

                  <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                    {p.bhk} BHK · {p.bathrooms} Bath · {p.superBuiltUpArea || p.areaSqFt || 0} sqft · {p.transactionType}
                  </Typography>

                  <Box sx={{ mt: 0.5 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.25 }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>Completeness</Typography>
                      <Typography variant="caption" sx={{ fontWeight: 700 }}>{getCompleteness(p)}%</Typography>
                    </Stack>
                    <LinearProgress variant="determinate" value={getCompleteness(p)} sx={{ height: 5, borderRadius: 99 }} />
                  </Box>

                  <Box sx={{ flexGrow: 1 }} />

                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', pt: 1 }}>
                    <Checkbox
                      size="small"
                      checked={compareIds.includes(p._id)}
                      onChange={() => toggleCompare(p._id)}
                      title="Select to compare"
                    />
                    <Stack direction="row" spacing={0.5}>
                      <IconButton size="small" onClick={() => setDetailProperty(p)} title="View details">
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                      {hasPermission('properties', 'edit') && (
                        <IconButton
                          size="small"
                          onClick={() =>
                            setFormState({ open: true, editingId: p._id, initial: propertyToForm(p) })
                          }
                          title="Edit"
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      )}
                      {hasPermission('properties', 'delete') && (
                        <IconButton
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await propertiesApi.remove(p._id, true)
                              setSuccess('Property archived.')
                              await loadAll()
                            } catch (err) {
                              setError(err.message)
                            }
                          }}
                          title="Archive"
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {viewMode === 'table' && (
        <Card variant="outlined">
          <CardContent sx={{ p: 0, overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox" />
                  <TableCell>Property</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Specs</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {properties.map((p) => (
                  <TableRow key={p._id} hover>
                    <TableCell padding="checkbox">
                      <Checkbox size="small" checked={compareIds.includes(p._id)} onChange={() => toggleCompare(p._id)} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.title}</Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{p.propertyCode}</Typography>
                    </TableCell>
                    <TableCell>{p.propertyType} ({p.transactionType})</TableCell>
                    <TableCell>{p.location}{p.city ? `, ${p.city}` : ''}</TableCell>
                    <TableCell>{p.bhk} BHK · {p.superBuiltUpArea || p.areaSqFt || 0} sqft</TableCell>
                    <TableCell>{formatPriceShort(p.price)}</TableCell>
                    <TableCell>
                      <Chip size="small" label={p.status} color={STATUS_COLOR[p.status] || 'default'} />
                    </TableCell>
                    <TableCell align="right">
                      <IconButton size="small" onClick={() => setDetailProperty(p)}>
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                      {hasPermission('properties', 'edit') && (
                        <IconButton
                          size="small"
                          onClick={() =>
                            setFormState({ open: true, editingId: p._id, initial: propertyToForm(p) })
                          }
                        >
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {viewMode === 'split' && (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack spacing={1.5} sx={{ maxHeight: 560, overflowY: 'auto', pr: 0.5 }}>
              {properties.map((p) => (
                <Card
                  key={p._id}
                  variant="outlined"
                  onClick={() => setMapActiveProperty(p)}
                  sx={{
                    cursor: 'pointer',
                    borderColor: mapActiveProperty?._id === p._id ? 'primary.main' : 'divider',
                  }}
                >
                  <CardContent sx={{ p: 2 }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                      <Box
                        sx={{
                          width: 96,
                          height: 76,
                          borderRadius: 2,
                          bgcolor: '#e2e8f0',
                          overflow: 'hidden',
                          flexShrink: 0,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {p.images?.[0] ? (
                          <Box component="img" src={resolveAssetUrl(p.images[0])} alt={p.title} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <ApartmentIcon color="action" />
                        )}
                      </Box>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main' }}>
                            {formatPriceShort(p.price)}
                          </Typography>
                          <Chip size="small" label={p.status} color={STATUS_COLOR[p.status] || 'default'} />
                        </Stack>
                        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                          {p.title}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }} noWrap>
                          {p.location} · {p.bhk} BHK · {p.superBuiltUpArea || p.areaSqFt || 0} sqft
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ height: { xs: 360, md: 560 }, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <Box sx={{ p: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                  {mapActiveProperty ? `${mapActiveProperty.title} (${formatPriceShort(mapActiveProperty.price)})` : 'Property Map Preview'}
                </Typography>
                <Stack direction="row" spacing={0.75} sx={{ overflowX: 'auto', pb: 0.5 }}>
                  {properties.slice(0, 8).map((p) => (
                    <Chip
                      key={p._id}
                      size="small"
                      clickable
                      label={formatPriceShort(p.price)}
                      color={mapActiveProperty?._id === p._id ? 'primary' : 'default'}
                      onClick={() => setMapActiveProperty(p)}
                    />
                  ))}
                </Stack>
              </Box>
              {activeMapQuery ? (
                <Box
                  component="iframe"
                  title="Property Location Map"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(activeMapQuery)}&z=14&output=embed`}
                  sx={{ border: 0, width: '100%', flexGrow: 1 }}
                  loading="lazy"
                />
              ) : (
                <Box sx={{ flexGrow: 1, display: 'grid', placeItems: 'center', p: 3, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    Select a property from the list to preview its location on Google Maps.
                  </Typography>
                </Box>
              )}
            </Card>
          </Grid>
        </Grid>
      )}

      {properties.length === 0 && (
        <Alert severity="info">No properties match the current filters. Click &quot;+ Add Property&quot; to create one.</Alert>
      )}

      {formState.open && (
        <PropertyFormDialog
          open={formState.open}
          onClose={() => setFormState({ open: false, editingId: null, initial: EMPTY_PROPERTY_FORM })}
          onSave={handleSaveProperty}
          initialForm={formState.initial}
          editingId={formState.editingId}
          owners={owners}
          branches={branches}
        />
      )}

      <PropertyDetailDialog
        property={detailProperty}
        open={Boolean(detailProperty)}
        onClose={() => setDetailProperty(null)}
        onUpdated={refreshDetail}
      />

      <Dialog open={Boolean(compareItems)} onClose={() => setCompareItems(null)} fullWidth maxWidth="md">
        <DialogTitle>Property Comparison</DialogTitle>
        <DialogContent dividers sx={{ overflowX: 'auto' }}>
          {compareItems && (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Attribute</TableCell>
                  {compareItems.map((item) => (
                    <TableCell key={item._id}>{item.title}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {[
                  ['Code', (p) => p.propertyCode],
                  ['Price', (p) => formatPriceShort(p.price)],
                  ['Category / Type', (p) => `${p.category} · ${p.propertyType}`],
                  ['Transaction', (p) => p.transactionType],
                  ['BHK / Bath', (p) => `${p.bhk} BHK · ${p.bathrooms} Bath`],
                  ['Carpet / Super Area', (p) => `${p.carpetArea || 0} / ${p.superBuiltUpArea || p.areaSqFt || 0} sqft`],
                  ['Facing / Furnishing', (p) => `${p.facing || '—'} · ${p.furnishingStatus}`],
                  ['City / Location', (p) => `${p.location} ${p.city ? `(${p.city})` : ''}`],
                  ['Status', (p) => p.status],
                ].map(([label, getter]) => (
                  <TableRow key={label}>
                    <TableCell sx={{ fontWeight: 600 }}>{label}</TableCell>
                    {compareItems.map((item) => (
                      <TableCell key={item._id}>{getter(item)}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCompareItems(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
