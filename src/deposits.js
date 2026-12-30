import { monthlyDueDate, shiftMonth } from './budget'

export function maturityDate({ start, term }) {
  return monthlyDueDate(shiftMonth(start.slice(0, 7), term), Number(start.slice(8)))
}

export function estimatedInterest({ amount, rate, term }) {
  return Math.round(amount * (rate / 100) * (term / 12))
}
