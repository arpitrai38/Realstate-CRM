import Attendance from '../models/Attendance.js'
import LeaveRequest from '../models/LeaveRequest.js'
import { logAudit } from '../utils/auditLogger.js'

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10)
}

export async function checkIn(req, res, next) {
  try {
    if (!req.tenantCompanyId) {
      res.status(400)
      throw new Error('Company context is required for attendance')
    }

    const today = getTodayDateString()
    let record = await Attendance.findOne({ userId: req.user._id, date: today })
    if (record?.checkInAt) {
      res.status(400)
      throw new Error('Already checked in for today')
    }

    record = await Attendance.findOneAndUpdate(
      { userId: req.user._id, date: today },
      {
        companyId: req.tenantCompanyId,
        branchId: req.user.branchId || null,
        userId: req.user._id,
        date: today,
        checkInAt: new Date(),
        status: 'present',
        notes: req.body?.notes || '',
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )

    res.status(201).json(record)
  } catch (err) {
    next(err)
  }
}

export async function checkOut(req, res, next) {
  try {
    const today = getTodayDateString()
    const record = await Attendance.findOne({ userId: req.user._id, date: today })
    if (!record || !record.checkInAt) {
      res.status(400)
      throw new Error('Please check in before checking out')
    }
    if (record.checkOutAt) {
      res.status(400)
      throw new Error('Already checked out for today')
    }

    const now = new Date()
    const workMinutes = Math.max(0, Math.round((now - record.checkInAt) / 60000))
    record.checkOutAt = now
    record.workMinutes = workMinutes
    if (workMinutes < 240) {
      record.status = 'half_day'
    }
    await record.save()

    res.json(record)
  } catch (err) {
    next(err)
  }
}

export async function listAttendance(req, res, next) {
  try {
    const filter = {}
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const canManage = Boolean(req.permissions?.modules?.employees?.edit)
    if (!canManage) {
      filter.userId = req.user._id
    } else if (req.permissions?.branchLevelOnly && req.user.branchId) {
      filter.branchId = req.user.branchId
    } else if (req.query.userId) {
      filter.userId = req.query.userId
    }

    if (req.query.month) {
      filter.date = { $regex: `^${req.query.month}` }
    } else if (req.query.date) {
      filter.date = req.query.date
    }

    const records = await Attendance.find(filter)
      .populate('userId', 'name email role')
      .sort({ date: -1 })
      .limit(100)

    res.json(records)
  } catch (err) {
    next(err)
  }
}

export async function applyLeave(req, res, next) {
  try {
    if (!req.tenantCompanyId) {
      res.status(400)
      throw new Error('Company context is required')
    }

    const { leaveType = 'casual', startDate, endDate, reason } = req.body
    if (!startDate || !endDate || !reason) {
      res.status(400)
      throw new Error('Start date, end date, and reason are required')
    }

    const leave = await LeaveRequest.create({
      companyId: req.tenantCompanyId,
      branchId: req.user.branchId || null,
      userId: req.user._id,
      leaveType,
      startDate,
      endDate,
      reason: reason.trim(),
    })

    const populated = await LeaveRequest.findById(leave._id).populate('userId', 'name email role')
    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function listLeaves(req, res, next) {
  try {
    const filter = {}
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const canApprove = Boolean(req.permissions?.modules?.employees?.approve)
    if (!canApprove) {
      filter.userId = req.user._id
    } else if (req.permissions?.branchLevelOnly && req.user.branchId) {
      filter.branchId = req.user.branchId
    }

    if (req.query.status) {
      filter.status = req.query.status
    }

    const leaves = await LeaveRequest.find(filter)
      .populate('userId', 'name email role')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 })

    res.json(leaves)
  } catch (err) {
    next(err)
  }
}

export async function reviewLeave(req, res, next) {
  try {
    const { status, reviewNote = '' } = req.body
    if (!['approved', 'rejected'].includes(status)) {
      res.status(400)
      throw new Error('Status must be approved or rejected')
    }

    const filter = { _id: req.params.id }
    if (req.tenantCompanyId) filter.companyId = req.tenantCompanyId

    const leave = await LeaveRequest.findOne(filter)
    if (!leave) {
      res.status(404)
      throw new Error('Leave request not found')
    }

    leave.status = status
    leave.reviewNote = reviewNote
    leave.reviewedBy = req.user._id
    leave.reviewedAt = new Date()
    await leave.save()

    await logAudit({
      companyId: leave.companyId,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: `LEAVE_${status.toUpperCase()}`,
      module: 'employees',
      targetId: leave._id,
      ipAddress: req.ip,
    })

    const populated = await LeaveRequest.findById(leave._id)
      .populate('userId', 'name email role')
      .populate('reviewedBy', 'name email')

    res.json(populated)
  } catch (err) {
    next(err)
  }
}
