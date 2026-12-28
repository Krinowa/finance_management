export const storageKey = 'budget-months-v1'
export const today = new Date()
export const currentMonth = monthKey(today)

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function shiftMonth(month, offset) {
  const [year, number] = month.split('-').map(Number)
  return monthKey(new Date(year, number - 1 + offset, 1))
}

export function monthLabel(month) {
  return new Date(month + '-01T12:00:00').toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })
}

const initialPlan = {
  income: 700000,
  categories: [
    { id: 'gaming', name: 'Gaming', limit: 20000, kind: 'spending' },
    { id: 'wishlist', name: 'Things I want', limit: 50000, kind: 'spending' },
    { id: 'savings', name: 'Savings', limit: 250000, kind: 'saving' },
    { id: 'car', name: 'Car insurance', limit: 10000, kind: 'saving' },
    { id: 'trip', name: 'Trip fund', limit: 35000, kind: 'saving' },
  ],
  entries: [],
}

export function getPlan(plans, month) {
  if (plans[month]) return plans[month]
  const previous = Object.keys(plans).filter(key => key < month).sort().at(-1)
  return previous ? { ...plans[previous], entries: [] } : initialPlan
}

export function readPlans() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) ?? {}
  } catch {
    return {}
  }
}

export const sumBy = (items, key) => items.reduce((total, item) => total + item[key], 0)
export const money = cents => (cents < 0 ? '−' : '') + 'RM ' + (Math.abs(cents) / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const toCents = value => Math.round(Number(value) * 100)

export const todayDate = `${currentMonth}-${String(today.getDate()).padStart(2, '0')}`

export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '') || value < '1900-01-01') return false
  const parsed = new Date(value + 'T00:00:00Z')
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function monthlyDueDate(month, day) {
  const lastDay = new Date(shiftMonth(month, 1) + '-01T12:00:00')
  lastDay.setDate(0)
  return `${month}-${String(Math.min(day, lastDay.getDate())).padStart(2, '0')}`
}

export function readRecurring() {
  try {
    return JSON.parse(localStorage.getItem('budget-recurring-v1')) ?? []
  } catch {
    return []
  }
}
