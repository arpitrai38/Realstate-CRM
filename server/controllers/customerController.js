import Customer from '../models/Customer.js'
import FollowUpTask from '../models/FollowUpTask.js'
import { logAudit } from '../utils/auditLogger.js'

export async function listCustomers(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    if (req.query.kycStatus) {
      filter['kyc.kycStatus'] = req.query.kycStatus
    }
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { phone: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { customerCode: { $regex: req.query.search, $options: 'i' } },
      ]
    }

    const customers = await Customer.find(filter)
      .populate('assignedAgentId', 'name email role')
      .populate('branchId', 'name city')
      .sort({ createdAt: -1 })

    res.json(customers)
  } catch (err) {
    next(err)
  }
}

export async function getCustomerDetails(req, res, next) {
  try {
    const customer = await Customer.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
      .populate('assignedAgentId', 'name email phone role')
      .populate('branchId', 'name city')
      .populate('leadId', 'leadCode source status priority')
      .populate('communicationHistory.loggedBy', 'name role')

    if (!customer) {
      res.status(404)
      throw new Error('Customer not found')
    }

    const tasks = await FollowUpTask.find({
      companyId: customer.companyId,
      customerId: customer._id,
    }).sort({ dueDate: 1 })

    res.json({
      customer,
      tasks,
    })
  } catch (err) {
    next(err)
  }
}

export async function createCustomer(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const customer = await Customer.create({
      ...req.body,
      companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
      assignedAgentId: req.body.assignedAgentId || req.user._id,
      customerCode:
        req.body.customerCode?.trim().toUpperCase() || `CUST-${Date.now().toString().slice(-5)}`,
    })

    await logAudit({
      companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CUSTOMER_CREATED',
      module: 'customers',
      targetId: customer._id,
      details: { customerCode: customer.customerCode, name: customer.name },
      ipAddress: req.ip,
    })

    res.status(201).json(customer)
  } catch (err) {
    next(err)
  }
}

export async function updateCustomer(req, res, next) {
  try {
    const payload = { ...req.body }
    delete payload.companyId

    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      payload,
      { new: true, runValidators: true },
    )
    if (!customer) {
      res.status(404)
      throw new Error('Customer not found')
    }
    res.json(customer)
  } catch (err) {
    next(err)
  }
}

export async function uploadCustomerDocument(req, res, next) {
  try {
    if (!req.file) {
      res.status(400)
      throw new Error('Document file is required')
    }

    const customer = await Customer.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!customer) {
      res.status(404)
      throw new Error('Customer not found')
    }

    customer.documents.push({
      title: (req.body.title || req.file.originalname).trim(),
      category: req.body.category || 'KYC',
      fileUrl: `/uploads/customer-docs/${req.file.filename}`,
    })
    await customer.save()

    res.status(201).json(customer.documents)
  } catch (err) {
    next(err)
  }
}

export async function addCustomerCommunication(req, res, next) {
  try {
    const { channel = 'Note', summary } = req.body
    if (!summary) {
      res.status(400)
      throw new Error('Communication summary is required')
    }

    const customer = await Customer.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!customer) {
      res.status(404)
      throw new Error('Customer not found')
    }

    customer.communicationHistory.unshift({
      channel,
      summary: summary.trim(),
      loggedBy: req.user._id,
    })
    await customer.save()

    res.status(201).json(customer.communicationHistory)
  } catch (err) {
    next(err)
  }
}

export async function deleteCustomer(req, res, next) {
  try {
    const customer = await Customer.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!customer) {
      res.status(404)
      throw new Error('Customer not found')
    }
    res.json({ message: 'Customer deleted', id: customer._id })
  } catch (err) {
    next(err)
  }
}
