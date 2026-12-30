import { currentMonth, getPlan, shiftMonth, today, todayDate } from './budget'

export function createDemoBudget() {
  const base = getPlan({}, currentMonth)
  const categories = [
    ...base.categories,
    { id: 'demo-rent', name: 'Rent', kind: 'spending', limit: 140000, icon: 'home' },
    { id: 'demo-groceries', name: 'Groceries', kind: 'spending', limit: 50000, icon: 'groceries' },
    { id: 'demo-transport', name: 'Transport', kind: 'spending', limit: 30000, icon: 'transport' },
    { id: 'demo-dining', name: 'Food & drinks', kind: 'spending', limit: 35000, icon: 'food' },
    { id: 'demo-phone', name: 'Phone & internet', kind: 'spending', limit: 10000, icon: 'phone' },
  ]
  const byId = new Map(categories.map(category => [category.id, category]))
  const plans = {}

  for (let offset = -13; offset <= 0; offset++) {
    const month = shiftMonth(currentMonth, offset)
    const variation = (offset + 13) % 5
    const transactions = [
      ['demo-rent', 1, 140000, 'Monthly rent'],
      ['demo-groceries', 4, 14260 + variation * 5350, 'Groceries for the week'],
      ['demo-transport', 8, 8200 + variation * 1625, 'Petrol and tolls'],
      ['demo-dining', 11, 1850 + variation * 590, 'Lunch with friends'],
      ['demo-dining', 14, 5600 + variation * 2430, 'Dinner and drinks'],
      ['gaming', 16, 4950 + variation * 2840, 'Game purchase'],
      ['wishlist', 21, 5900 + variation * 6000, 'Something from my wishlist'],
      ['demo-groceries', 25, 11040 + variation * 4170, 'Pantry restock'],
      ['savings', 2, 250000, 'Monthly savings'],
      ['car', 2, 10000, 'Car insurance fund'],
      ['trip', 2, 35000, 'Travel savings'],
    ]
    const entries = transactions
      .filter(([, day]) => offset < 0 || day <= today.getDate())
      .map(([id, day, amount, note], index) => ({
        id: `demo-${month}-${index}`,
        category: id,
        name: byId.get(id).name,
        kind: byId.get(id).kind,
        amount,
        note,
        date: `${month}-${String(day).padStart(2, '0')}`,
      }))
    plans[month] = { ...base, categories, entries }
  }

  const recurring = [
    { id: 'demo-phone-bill', name: 'Phone bill', category: 'demo-phone', start: currentMonth, day: 15, amount: 6500 },
  ]
  const deposits = [
    { id: 'demo-fd', name: 'One-year fixed deposit', amount: 500000, rate: 3.5, term: 12, start: `${shiftMonth(currentMonth, -2)}-01`, status: 'locked' },
  ]
  const holdings = [
    { id: 'demo-etf', name: 'Global ETF', type: 'Funds / ETFs', cost: 300000, value: 327000, fromSavings: true, updatedOn: todayDate },
    { id: 'demo-stocks', name: 'Share portfolio', type: 'Stocks', cost: 180000, value: 167000, fromSavings: false, updatedOn: todayDate },
  ]
  return { plans, recurring, deposits, holdings }
}
