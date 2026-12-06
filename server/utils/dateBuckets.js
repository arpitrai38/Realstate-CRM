const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * Builds an ordered list of the last `n` calendar month buckets ending in the current month.
 */
export function getLastMonthsBuckets(n = 6) {
  const now = new Date()
  const buckets = []
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    buckets.push({
      key: `${year}-${month}`,
      label: MONTH_SHORT[d.getMonth()],
    })
  }
  const startDate = new Date(now.getFullYear(), now.getMonth() - (n - 1), 1)
  return { startDate, buckets }
}
