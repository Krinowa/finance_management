import {
  BankOutlined, BulbOutlined, CarOutlined, CreditCardOutlined, CoffeeOutlined, GiftOutlined,
  HeartOutlined, HomeOutlined, MobileOutlined, ReadOutlined, RocketOutlined, SafetyOutlined,
  ShoppingCartOutlined, ShoppingOutlined, SmileOutlined, TagOutlined, TeamOutlined, WalletOutlined,
} from '@ant-design/icons'

export const categoryIcons = {
  tag: ['Other', TagOutlined],
  groceries: ['Groceries', ShoppingCartOutlined],
  food: ['Dining', CoffeeOutlined],
  home: ['Housing', HomeOutlined],
  transport: ['Transport', CarOutlined],
  utilities: ['Utilities', BulbOutlined],
  phone: ['Phone', MobileOutlined],
  health: ['Health', HeartOutlined],
  shopping: ['Shopping', ShoppingOutlined],
  gaming: ['Gaming', SmileOutlined],
  gift: ['Gifts', GiftOutlined],
  education: ['Education', ReadOutlined],
  family: ['Family', TeamOutlined],
  card: ['Payments', CreditCardOutlined],
  savings: ['Savings', WalletOutlined],
  insurance: ['Insurance', SafetyOutlined],
  travel: ['Travel', RocketOutlined],
  bank: ['Investments', BankOutlined],
}

const legacyIcons = { gaming: 'gaming', wishlist: 'gift', savings: 'insurance', car: 'transport', trip: 'travel' }

export function categoryIconKey(category) {
  return category?.icon ?? legacyIcons[category?.id] ?? 'tag'
}

export const categoryPresets = {
  spending: [
    ['Groceries', 'groceries'], ['Food & drinks', 'food'], ['Rent or mortgage', 'home'],
    ['Transport', 'transport'], ['Utilities', 'utilities'], ['Phone & internet', 'phone'],
    ['Healthcare', 'health'], ['Shopping', 'shopping'], ['Gaming', 'gaming'],
    ['Subscriptions', 'card'], ['Education', 'education'], ['Family', 'family'],
    ['Gifts & donations', 'gift'], ['Loan payments', 'card'],
  ],
  saving: [
    ['Emergency fund', 'insurance'], ['General savings', 'savings'], ['Car insurance', 'transport'],
    ['Trip fund', 'travel'], ['Home deposit', 'home'], ['Investments', 'bank'],
    ['Education fund', 'education'], ['Big purchase', 'shopping'],
  ],
}
