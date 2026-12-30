export const budgetStorageKey = 'duit-budget-v1'

const legacyKeys = {
  plans: 'budget-months-v1',
  recurring: 'budget-recurring-v1',
  deposits: 'budget-fixed-deposits-v1',
  holdings: 'budget-investments-v1',
}

function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export function readBudget() {
  const saved = readJSON(budgetStorageKey, null)
  if (saved) return saved

  return {
    plans: readJSON(legacyKeys.plans, {}),
    recurring: readJSON(legacyKeys.recurring, []),
    deposits: readJSON(legacyKeys.deposits, []),
    holdings: readJSON(legacyKeys.holdings, []),
  }
}

export function writeBudget(budget) {
  try {
    // One write keeps the records together, including when a restore exceeds the storage quota.
    localStorage.setItem(budgetStorageKey, JSON.stringify(budget))
  } catch {
    return false
  }

  for (const key of Object.values(legacyKeys)) {
    try {
      localStorage.removeItem(key)
    } catch {
      // The current record takes precedence even if legacy copies could not be removed.
    }
  }
  return true
}
