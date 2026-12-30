export function summarizeHoldings(holdings) {
  const summary = { value: 0, committed: 0, realized: 0 }

  for (const holding of holdings) {
    if (holding.status === 'closed') {
      if (holding.fromSavings) summary.realized += holding.proceeds - holding.cost
      continue
    }

    summary.value += holding.value
    if (holding.fromSavings) summary.committed += holding.cost
  }

  return summary
}
