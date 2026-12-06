import { useState } from 'react'
import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import { EMPTY_PROPERTY_FORM } from '../utils/propertyForm.js'

const CATEGORIES = ['Residential', 'Commercial', 'Industrial']
const SUB_TYPES = [
  'Flat / Apartment',
  'Villa / House',
  'Plot / Land',
  'Shop / Office',
  'Warehouse',
]
const TRANSACTIONS = ['Sell', 'Buy', 'Rent']
const STATUSES = ['Available', 'Reserved', 'Sold', 'Rented']
const FACINGS = ['', 'North', 'South', 'East', 'West', 'North-East', 'North-West', 'South-East', 'South-West']
const FURNISHING = ['Unfurnished', 'Semi-Furnished', 'Fully Furnished']

export default function PropertyFormDialog({
  open,
  onClose,
  onSave,
  initialForm,
  editingId,
  owners,
  branches,
}) {
  const [form, setForm] = useState(initialForm || EMPTY_PROPERTY_FORM)
  const [files, setFiles] = useState([])
  const [saving, setSaving] = useState(false)

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        bhk: Number(form.bhk) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        balconies: Number(form.balconies) || 0,
        carpetArea: Number(form.carpetArea) || 0,
        builtUpArea: Number(form.builtUpArea) || 0,
        superBuiltUpArea: Number(form.superBuiltUpArea) || 0,
        price: Number(form.price) || 0,
        maintenanceCharges: Number(form.maintenanceCharges) || 0,
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
        ownerId: form.ownerId || null,
        branchId: form.branchId || null,
        amenities: form.amenitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }
      delete payload.amenitiesText
      await onSave(payload, files)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{editingId ? 'Edit Property Listing' : 'Add New Property'}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 8 }}>
              <TextField label="Property Title" required fullWidth value={form.title} onChange={handleChange('title')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField select label="Transaction" fullWidth value={form.transactionType} onChange={handleChange('transactionType')}>
                {TRANSACTIONS.map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField select label="Category" fullWidth value={form.category} onChange={handleChange('category')}>
                {CATEGORIES.map((c) => (
                  <MenuItem key={c} value={c}>{c}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField select label="Property Type" fullWidth value={form.propertyType} onChange={handleChange('propertyType')}>
                {SUB_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField select label="Status" fullWidth value={form.status} onChange={handleChange('status')}>
                {STATUSES.map((s) => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField label="Price (INR)" type="number" required fullWidth value={form.price} onChange={handleChange('price')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField label="Maintenance / mo" type="number" fullWidth value={form.maintenanceCharges} onChange={handleChange('maintenanceCharges')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField select label="Furnishing" fullWidth value={form.furnishingStatus} onChange={handleChange('furnishingStatus')}>
                {FURNISHING.map((f) => (
                  <MenuItem key={f} value={f}>{f}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 4, sm: 2 }}>
              <TextField label="BHK" type="number" fullWidth value={form.bhk} onChange={handleChange('bhk')} />
            </Grid>
            <Grid size={{ xs: 4, sm: 2 }}>
              <TextField label="Bathrooms" type="number" fullWidth value={form.bathrooms} onChange={handleChange('bathrooms')} />
            </Grid>
            <Grid size={{ xs: 4, sm: 2 }}>
              <TextField label="Balconies" type="number" fullWidth value={form.balconies} onChange={handleChange('balconies')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField select label="Facing" fullWidth value={form.facing} onChange={handleChange('facing')}>
                {FACINGS.map((f) => (
                  <MenuItem key={f || 'none'} value={f}>{f || 'Not Specified'}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField label="Floor (e.g. 4 / 12)" fullWidth value={form.floorNumber} onChange={handleChange('floorNumber')} />
            </Grid>

            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField label="Carpet Area (sqft)" type="number" fullWidth value={form.carpetArea} onChange={handleChange('carpetArea')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField label="Built-up Area (sqft)" type="number" fullWidth value={form.builtUpArea} onChange={handleChange('builtUpArea')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField label="Super Built-up (sqft)" type="number" fullWidth value={form.superBuiltUpArea} onChange={handleChange('superBuiltUpArea')} />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Address / Locality" required fullWidth value={form.location} onChange={handleChange('location')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField label="City" fullWidth value={form.city} onChange={handleChange('city')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField label="PIN Code" fullWidth value={form.pinCode} onChange={handleChange('pinCode')} />
            </Grid>

            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField label="Latitude" type="number" inputProps={{ step: 'any' }} fullWidth value={form.latitude} onChange={handleChange('latitude')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField label="Longitude" type="number" inputProps={{ step: 'any' }} fullWidth value={form.longitude} onChange={handleChange('longitude')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField select label="Property Owner" fullWidth value={form.ownerId} onChange={handleChange('ownerId')}>
                <MenuItem value="">None</MenuItem>
                {owners.map((o) => (
                  <MenuItem key={o._id} value={o._id}>{o.name}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField select label="Branch" fullWidth value={form.branchId} onChange={handleChange('branchId')}>
                <MenuItem value="">Company Pool</MenuItem>
                {branches.map((b) => (
                  <MenuItem key={b._id} value={b._id}>{b.name}</MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="Video Tour URL" fullWidth value={form.videoUrl} onChange={handleChange('videoUrl')} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField label="360° Virtual Tour URL" fullWidth value={form.tour360Url} onChange={handleChange('tour360Url')} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField label="Amenities (comma-separated)" fullWidth value={form.amenitiesText} onChange={handleChange('amenitiesText')} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField label="Description" multiline rows={2} fullWidth value={form.description} onChange={handleChange('description')} />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControlLabel
                control={<Checkbox checked={form.negotiable} onChange={(e) => setForm((p) => ({ ...p, negotiable: e.target.checked }))} />}
                label="Price Negotiable"
              />
              <FormControlLabel
                control={<Checkbox checked={form.isFeatured} onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))} />}
                label="Featured Property"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Button component="label" variant="outlined" fullWidth>
                {files.length > 0 ? `${files.length} image(s) selected` : 'Select Property Images'}
                <input
                  type="file"
                  hidden
                  multiple
                  accept="image/*"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))}
                />
              </Button>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                Max 5MB per image (JPG, PNG, WEBP)
              </Typography>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Update Listing' : 'Create Listing'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}
