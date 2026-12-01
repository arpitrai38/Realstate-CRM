import FollowUpTask from '../models/FollowUpTask.js'

function getDayBounds() {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const endOfToday = new Date(startOfToday)
  endOfToday.setHours(23, 59, 59, 999)
  return { startOfToday, endOfToday }
}

function getNextDueDate(currentDueDate, repeatRule) {
  const next = new Date(currentDueDate)
  if (repeatRule === 'daily') next.setDate(next.getDate() + 1)
  else if (repeatRule === 'weekly') next.setDate(next.getDate() + 7)
  else if (repeatRule === 'monthly') next.setMonth(next.getMonth() + 1)
  return next
}

export async function getTaskSummary(req, res, next) {
  try {
    const scope = { ...(req.tenantFilter || {}) }
    const { startOfToday, endOfToday } = getDayBounds()
    const openStatuses = ['Pending', 'In Progress']

    const [daily, upcoming, overdue, completed] = await Promise.all([
      FollowUpTask.countDocuments({
        ...scope,
        status: { $in: openStatuses },
        dueDate: { $gte: startOfToday, $lte: endOfToday },
      }),
      FollowUpTask.countDocuments({
        ...scope,
        status: { $in: openStatuses },
        dueDate: { $gt: endOfToday },
      }),
      FollowUpTask.countDocuments({
        ...scope,
        status: { $in: openStatuses },
        dueDate: { $lt: startOfToday },
      }),
      FollowUpTask.countDocuments({
        ...scope,
        status: 'Completed',
      }),
    ])

    res.json({ daily, upcoming, overdue, completed })
  } catch (err) {
    next(err)
  }
}

export async function listTasks(req, res, next) {
  try {
    const filter = { ...(req.tenantFilter || {}) }
    const { bucket, status, priority, assignedTo, leadId, customerId } = req.query
    const { startOfToday, endOfToday } = getDayBounds()

    if (status) filter.status = status
    if (priority) filter.priority = priority
    if (assignedTo) filter.assignedTo = assignedTo
    if (leadId) filter.leadId = leadId
    if (customerId) filter.customerId = customerId

    if (bucket === 'daily') {
      filter.status = { $in: ['Pending', 'In Progress'] }
      filter.dueDate = { $gte: startOfToday, $lte: endOfToday }
    } else if (bucket === 'upcoming') {
      filter.status = { $in: ['Pending', 'In Progress'] }
      filter.dueDate = { $gt: endOfToday }
    } else if (bucket === 'overdue') {
      filter.status = { $in: ['Pending', 'In Progress'] }
      filter.dueDate = { $lt: startOfToday }
    } else if (bucket === 'completed') {
      filter.status = 'Completed'
    }

    const tasks = await FollowUpTask.find(filter)
      .populate('assignedTo', 'name email role')
      .populate('leadId', 'name leadCode phone status')
      .populate('customerId', 'name customerCode phone')
      .populate('propertyId', 'title propertyCode')
      .sort({ dueDate: 1 })

    res.json(tasks)
  } catch (err) {
    next(err)
  }
}

export async function createTask(req, res, next) {
  try {
    const companyId = req.tenantCompanyId || req.body.companyId
    const task = await FollowUpTask.create({
      ...req.body,
      companyId,
      branchId: req.tenantBranchId || req.body.branchId || null,
      assignedTo: req.body.assignedTo || req.user._id,
      createdBy: req.user._id,
      leadId: req.body.leadId || null,
      customerId: req.body.customerId || null,
      propertyId: req.body.propertyId || null,
    })

    const populated = await FollowUpTask.findById(task._id)
      .populate('assignedTo', 'name email role')
      .populate('leadId', 'name leadCode phone status')
      .populate('customerId', 'name customerCode phone')
      .populate('propertyId', 'title propertyCode')

    res.status(201).json(populated)
  } catch (err) {
    next(err)
  }
}

export async function updateTask(req, res, next) {
  try {
    const payload = { ...req.body }
    delete payload.companyId

    const task = await FollowUpTask.findOneAndUpdate(
      { _id: req.params.id, ...(req.tenantFilter || {}) },
      payload,
      { new: true, runValidators: true },
    )
    if (!task) {
      res.status(404)
      throw new Error('Task not found')
    }
    res.json(task)
  } catch (err) {
    next(err)
  }
}

export async function completeTask(req, res, next) {
  try {
    const task = await FollowUpTask.findOne({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!task) {
      res.status(404)
      throw new Error('Task not found')
    }

    task.status = 'Completed'
    task.completedAt = new Date()
    task.completionNote = req.body?.completionNote || ''
    await task.save()

    let nextRecurringTask = null
    if (task.repeatRule && task.repeatRule !== 'none') {
      nextRecurringTask = await FollowUpTask.create({
        companyId: task.companyId,
        branchId: task.branchId,
        assignedTo: task.assignedTo,
        createdBy: req.user._id,
        leadId: task.leadId,
        customerId: task.customerId,
        propertyId: task.propertyId,
        title: task.title,
        description: task.description,
        taskType: task.taskType,
        dueDate: getNextDueDate(task.dueDate, task.repeatRule),
        priority: task.priority,
        repeatRule: task.repeatRule,
      })
    }

    res.json({ task, nextRecurringTask })
  } catch (err) {
    next(err)
  }
}

export async function deleteTask(req, res, next) {
  try {
    const task = await FollowUpTask.findOneAndDelete({
      _id: req.params.id,
      ...(req.tenantFilter || {}),
    })
    if (!task) {
      res.status(404)
      throw new Error('Task not found')
    }
    res.json({ message: 'Task deleted', id: task._id })
  } catch (err) {
    next(err)
  }
}
