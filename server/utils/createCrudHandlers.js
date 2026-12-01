/**
 * Builds tenant-scoped REST CRUD handlers for a Mongoose model.
 * Uses req.tenantFilter and req.tenantCompanyId set by authMiddleware.
 */
export function createCrudHandlers(Model, { resourceName, populate = null } = {}) {
  const applyPopulate = (query) => (populate ? query.populate(populate) : query)

  const getAll = async (req, res, next) => {
    try {
      const filter = { ...(req.tenantFilter || {}) }
      const items = await applyPopulate(Model.find(filter).sort({ createdAt: -1 }))
      res.json(items)
    } catch (err) {
      next(err)
    }
  }

  const getById = async (req, res, next) => {
    try {
      const filter = { _id: req.params.id, ...(req.tenantFilter || {}) }
      const item = await applyPopulate(Model.findOne(filter))
      if (!item) {
        res.status(404)
        throw new Error(`${resourceName} not found`)
      }
      res.json(item)
    } catch (err) {
      next(err)
    }
  }

  const create = async (req, res, next) => {
    try {
      const payload = { ...req.body }
      if (req.tenantCompanyId) {
        payload.companyId = req.tenantCompanyId
      }
      if (req.tenantBranchId) {
        payload.branchId = req.tenantBranchId
      }

      const created = await Model.create(payload)
      const item = populate ? await applyPopulate(Model.findById(created._id)) : created
      res.status(201).json(item)
    } catch (err) {
      next(err)
    }
  }

  const update = async (req, res, next) => {
    try {
      const payload = { ...req.body }
      delete payload.companyId

      const filter = { _id: req.params.id, ...(req.tenantFilter || {}) }
      const item = await applyPopulate(
        Model.findOneAndUpdate(filter, payload, {
          new: true,
          runValidators: true,
        }),
      )
      if (!item) {
        res.status(404)
        throw new Error(`${resourceName} not found`)
      }
      res.json(item)
    } catch (err) {
      next(err)
    }
  }

  const remove = async (req, res, next) => {
    try {
      const filter = { _id: req.params.id, ...(req.tenantFilter || {}) }
      const item = await Model.findOneAndDelete(filter)
      if (!item) {
        res.status(404)
        throw new Error(`${resourceName} not found`)
      }
      res.json({ message: `${resourceName} deleted`, id: item._id })
    } catch (err) {
      next(err)
    }
  }

  return { getAll, getById, create, update, remove }
}
