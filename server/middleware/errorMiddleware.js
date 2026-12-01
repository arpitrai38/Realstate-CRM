import mongoose from 'mongoose'

/**
 * Ensures MongoDB is connected before executing database-backed route handlers.
 */
export function requireDatabase(req, res, next) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503)
    return next(new Error('Database is not connected. Check MONGO_URI or start MongoDB.'))
  }
  return next()
}

export function notFound(req, res, next) {
  res.status(404)
  next(new Error(`Route not found: ${req.originalUrl}`))
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500
  let message = err.message || 'Internal server error'

  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path}: ${err.value}`
  } else if (err.name === 'ValidationError') {
    statusCode = 400
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ')
  }

  res.status(statusCode).json({
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}
