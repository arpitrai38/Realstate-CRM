import Notification from '../models/Notification.js'
import NotificationPreference from '../models/NotificationPreference.js'

export async function listMyNotifications(req, res, next) {
  try {
    const filter = { recipientId: req.user._id }
    if (req.query.unreadOnly === 'true') {
      filter.isRead = false
    }

    const [items, unreadCount] = await Promise.all([
      Notification.find(filter).sort({ createdAt: -1 }).limit(50),
      Notification.countDocuments({ recipientId: req.user._id, isRead: false }),
    ])

    res.json({ items, unreadCount })
  } catch (err) {
    next(err)
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user._id },
      { isRead: true, readAt: new Date() },
      { new: true },
    )
    if (!notif) {
      res.status(404)
      throw new Error('Notification not found')
    }
    res.json(notif)
  } catch (err) {
    next(err)
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { recipientId: req.user._id, isRead: false },
      { isRead: true, readAt: new Date() },
    )
    res.json({ message: 'All notifications marked as read' })
  } catch (err) {
    next(err)
  }
}

export async function getMyPreferences(req, res, next) {
  try {
    let pref = await NotificationPreference.findOne({ userId: req.user._id })
    if (!pref) {
      pref = await NotificationPreference.create({
        userId: req.user._id,
        companyId: req.user.companyId || null,
      })
    }
    res.json(pref)
  } catch (err) {
    next(err)
  }
}

export async function updateMyPreferences(req, res, next) {
  try {
    const pref = await NotificationPreference.findOneAndUpdate(
      { userId: req.user._id },
      { ...req.body, userId: req.user._id, companyId: req.user.companyId || null },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    )
    res.json(pref)
  } catch (err) {
    next(err)
  }
}
