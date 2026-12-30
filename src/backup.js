import { todayDate, validDate } from './budget'
import { categoryIcons } from './categoryIcons'

const format = 'duit-backup'
const version = 1
const maxAmount = 99999999900

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const text = (value, max) => typeof value === 'string' && value.length <= max
const label = (value, max) => text(value, max) && value.trim().length > 0
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max
const amount = (value, min = 0) => integer(value, min, maxAmount)
const optional = (value, validate) => value === undefined || validate(value)
const flag = value => typeof value === 'boolean'
const id = value => label(value, 100) && /^[a-z0-9][a-z0-9_-]*$/i.test(value) && !Object.hasOwn(Object.prototype, value)
const kind = value => value === 'saving' || value === 'spending'
const date = value => typeof value === 'string' && validDate(value)
const month = value => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
const photo = value => text(value, 100000) && /^data:image\/(?:webp|png|jpeg);base64,[a-z0-9+/]+=*$/i.test(value)
const uniqueRecords = (items, validate) => Array.isArray(items)
  && items.every(item => object(item) && id(item.id) && validate(item))
  && new Set(items.map(item => item.id)).size === items.length

function category(item) {
  return label(item.name, 60) && kind(item.kind) && amount(item.limit)
    && optional(item.icon, icon => typeof icon === 'string' && Object.hasOwn(categoryIcons, icon))
    && optional(item.image, photo)
}

function plan(item, period) {
  return object(item) && amount(item.income) && uniqueRecords(item.categories, category)
    && uniqueRecords(item.entries, entry => (
      id(entry.category) && label(entry.name, 60) && kind(entry.kind) && amount(entry.amount, 1)
      && date(entry.date) && entry.date.slice(0, 7) === period
      && optional(entry.note, note => text(note, 120))
      && optional(entry.recordedAt, timestamp => typeof timestamp === 'string' && Number.isFinite(Date.parse(timestamp)))
      && ((entry.recurringId === undefined && entry.recurringMonth === undefined)
        || (id(entry.recurringId) && month(entry.recurringMonth)))
    ))
}

function recurring(item) {
  return label(item.name, 120) && id(item.category) && month(item.start)
    && amount(item.amount, 1) && integer(item.day, 1, 31)
}

function deposit(item) {
  return label(item.name, 60) && amount(item.amount, 1) && Number.isFinite(item.rate) && item.rate >= 0 && item.rate <= 100
    && integer(item.term, 1, 120) && date(item.start) && optional(item.fromSavings, flag)
    && (item.status === 'locked' || (['released', 'cancelled'].includes(item.status) && date(item.closedOn)))
}

function holding(item) {
  return label(item.name, 60) && label(item.type, 60) && amount(item.cost, 1) && amount(item.value)
    && flag(item.fromSavings) && date(item.updatedOn)
    && (item.status === undefined || (item.status === 'closed' && amount(item.proceeds)))
}

export function parseBackup(contents) {
  let archive
  try {
    archive = JSON.parse(contents)
  } catch {
    throw new Error('This file isn’t valid JSON. Choose a backup exported from Duit.')
  }
  if (!object(archive) || archive.format !== format) throw new Error('Choose a backup exported from Duit.')
  if (archive.version !== version) throw new Error('This backup version isn’t supported by this version of Duit.')

  const budget = archive.budget
  if (!object(budget) || !object(budget.plans) || !Object.entries(budget.plans).every(([period, item]) => month(period) && plan(item, period))
    || !uniqueRecords(budget.recurring, recurring) || !uniqueRecords(budget.deposits, deposit) || !uniqueRecords(budget.holdings, holding)) {
    throw new Error('This backup contains incomplete or invalid records. Your saved data hasn’t changed.')
  }
  return budget
}

export function downloadBackup(budget) {
  const blob = new Blob([JSON.stringify({ format, version, createdAt: new Date().toISOString(), budget })], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Duit-backup-${todayDate}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
