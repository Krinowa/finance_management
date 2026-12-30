import { useRef, useState } from 'react'
import { Button, Form, InputNumber, Modal, Popconfirm } from 'antd'
import { HomeOutlined, ArrowDownOutlined, ArrowUpOutlined, ArrowRightOutlined, EditOutlined, FundOutlined, HistoryOutlined, LeftOutlined, PlusOutlined, RightOutlined, ShoppingOutlined, WalletOutlined, DeleteOutlined, BarChartOutlined } from '@ant-design/icons'
import { currentMonth, getPlan, money, monthLabel, shiftMonth, sumBy, toCents } from './budget'
import { readBudget, writeBudget } from './budgetStorage'
import SettingsDialog from './SettingsDialog'
import FixedDeposits from './FixedDeposits'
import InvestmentHoldings from './InvestmentHoldings'
import { summarizeHoldings } from './holdings'
import { createDemoBudget } from './demoBudget'
import Spending from './Spending'
import PlanBreakdown from './PlanBreakdown'
import TransactionForm from './TransactionForm'
import Recurring from './Recurring'
import CategoryForm, { CategoryIcon } from './CategoryForm'
import './App.css'

const navigation = [
  { key: 'overview', label: 'Home', icon: HomeOutlined },
  { key: 'activity', label: 'Activity', icon: HistoryOutlined },
  { key: 'spending', label: 'Spending', icon: BarChartOutlined },
  { key: 'savings', label: 'Savings', icon: FundOutlined },
]
const titles = { overview: 'Your money', activity: 'Activity', spending: 'Spending history', savings: 'Savings' }
const rules = [{ required: true, message: 'Enter an amount in RM.' }]

function App() {
  const [savedBudget, setSavedBudget] = useState(readBudget)
  const [demo, setDemo] = useState(null)
  const { plans, recurring, deposits, holdings } = demo ?? savedBudget
  const [month, setMonth] = useState(currentMonth)
  const [view, setView] = useState('overview')
  const [dialog, setDialog] = useState(null)
  const transactionAmount = useRef(null)
  const [alerts, alertsHolder] = Modal.useModal()
  const [storageError, setStorageError] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const plan = getPlan(plans, month)
  const spending = plan.categories.filter(category => category.kind === 'spending')
  const savings = plan.categories.filter(category => category.kind === 'saving')
  const spent = sumBy(plan.entries.filter(entry => entry.kind === 'spending'), 'amount')
  const saved = sumBy(plan.entries.filter(entry => entry.kind === 'saving'), 'amount')
  const spendingBudget = sumBy(spending, 'limit')
  const savingsBudget = sumBy(savings, 'limit')
  const allocated = spendingBudget + savingsBudget
  const unallocated = plan.income - allocated
  const usedByCategory = new Map()
  for (const entry of plan.entries) {
    usedByCategory.set(entry.category, (usedByCategory.get(entry.category) ?? 0) + entry.amount)
  }
  const totalOverLimit = categories => categories.reduce((total, category) => (
    total + Math.max(0, (usedByCategory.get(category.id) ?? 0) - category.limit)
  ), 0)
  const remainingSpending = spending.reduce((total, category) => (
    total + Math.max(0, category.limit - (usedByCategory.get(category.id) ?? 0))
  ), 0)
  const overspent = totalOverLimit(spending)
  const extraSavings = totalOverLimit(savings)
  const freeAfterOverages = unallocated - overspent - extraSavings
  function navigate(nextView) {
    setView(nextView)
    window.scrollTo(0, 0)
  }

  function toggleDemo() {
    if (demo) {
      setMonth(demo.previousMonth)
      setDemo(null)
    } else {
      setDemo({ ...createDemoBudget(), previousMonth: month })
      setMonth(currentMonth)
    }
    setSettingsOpen(false)
    window.scrollTo(0, 0)
  }

  function updateBudget(changes) {
    if (demo) {
      setDemo(previous => ({ ...previous, ...changes }))
      return
    }
    const updated = { ...savedBudget, ...changes }
    setStorageError(!writeBudget(updated))
    setSavedBudget(updated)
  }

  function restoreBudget(budget) {
    if (!writeBudget(budget)) return false
    setSavedBudget(budget)
    setStorageError(false)
    setSettingsOpen(false)
    setMonth(currentMonth)
    navigate('overview')
    return true
  }

  function updatePlan(changes) {
    updateBudget({ plans: { ...plans, [month]: { ...plan, ...changes } } })
  }

  const allEntries = Object.values(plans).flatMap(item => item.entries)
  const totalSaved = sumBy(allEntries.filter(entry => entry.kind === 'saving'), 'amount')
  const activeDeposits = deposits.filter(deposit => deposit.status === 'locked')
  const depositValue = sumBy(activeDeposits, 'amount')
  const reservedSavings = sumBy(activeDeposits.filter(deposit => deposit.fromSavings !== false), 'amount')
  const invested = summarizeHoldings(holdings)
  const freeSavings = totalSaved + invested.realized - reservedSavings - invested.committed
  const totalTracked = freeSavings + depositValue + invested.value

  function canReduceSavings(previous, replacement) {
    if (previous?.kind !== 'saving') return true
    const replacementSavings = replacement?.kind === 'saving' ? replacement.amount : 0
    if (replacementSavings >= previous.amount || freeSavings - previous.amount + replacementSavings >= 0) return true
    alerts.warning({
      title: 'Some savings are set aside',
      content: 'Review your fixed deposits and investments on the Savings page before reducing these savings.',
    })
    return false
  }

  function removeTransaction(entry) {
    if (canReduceSavings(entry)) updatePlan({ entries: plan.entries.filter(item => item.id !== entry.id) })
  }

  function saveTransaction(values) {
    const destinationMonth = values.date.slice(0, 7)
    const destination = getPlan(plans, destinationMonth)
    const previous = dialog.entry
    const bill = dialog.recurring
    const category = destination.categories.find(item => item.id === values.category)
    if (!category || (bill && allEntries.some(item => item.recurringId === bill.id && item.recurringMonth === bill.occurrenceMonth))) return
    const entry = {
      ...previous,
      id: previous?.id ?? crypto.randomUUID(),
      category: category.id,
      name: category.name,
      kind: category.kind,
      amount: toCents(values.amount),
      note: values.note?.trim(),
      date: values.date,
      recordedAt: new Date().toISOString(),
      ...(bill && { recurringId: bill.id, recurringMonth: bill.occurrenceMonth }),
    }
    if (!canReduceSavings(previous, entry)) return
    const updated = { ...plans }
    if (previous && month !== destinationMonth) {
      updated[month] = { ...plan, entries: plan.entries.filter(item => item.id !== previous.id) }
    }
    const entries = previous && month === destinationMonth
      ? destination.entries.map(item => item.id === previous.id ? entry : item)
      : [entry, ...destination.entries]
    updated[destinationMonth] = { ...destination, entries }
    updateBudget({ plans: updated })
    setMonth(destinationMonth)
    setDialog(null)
  }

  function closeCategory() {
    setDialog(dialog.fromPlan ? { type: 'plan' } : null)
  }

  function saveCategory(values) {
    const category = {
      id: dialog.category?.id ?? crypto.randomUUID(),
      name: values.name.trim(),
      kind: values.kind,
      limit: toCents(values.amount),
      icon: values.icon,
      image: values.image,
    }
    updatePlan({ categories: dialog.category ? plan.categories.map(item => item.id === category.id ? category : item) : [...plan.categories, category] })
    closeCategory()
  }

  function categoryPanel(kind, items) {
    const isSaving = kind === 'saving'
    const PanelIcon = isSaving ? FundOutlined : ShoppingOutlined
    return (
      <section className="categories">
        <div className="category-section-heading">
          <span className={'section-icon ' + kind}><PanelIcon aria-hidden="true" /></span>
          <h2>{isSaving ? 'Savings goals' : 'Spending budgets'}</h2>
          <button className="category-action add-category" aria-label={isSaving ? 'Add savings goal' : 'Add spending category'} onClick={() => setDialog({ type: 'category', kind })}><PlusOutlined aria-hidden="true" /> Add</button>
        </div>
        {items.length === 0 && <p className="empty-category">Add a category to start tracking.</p>}
        {items.map(category => {
          const used = usedByCategory.get(category.id) ?? 0
          const remaining = category.limit - used
          const progress = category.limit ? Math.min(100, used / category.limit * 100) : used ? 100 : 0
          const cumulative = isSaving ? sumBy(Object.keys(plans).filter(key => key < month).flatMap(key => plans[key].entries).filter(entry => entry.category === category.id), 'amount') + used : 0
          return (
            <div className="category panel" key={category.id}>
              <div className="category-heading">
                <span className={'category-icon ' + kind}><CategoryIcon category={category} /></span>
                <div className="category-name"><strong>{category.name}</strong><small>{money(category.limit)} {isSaving ? 'goal' : 'budget'}</small></div>
                <button className="icon-button" aria-label={`Edit ${category.name}`} title={`Edit ${category.name}`} onClick={() => setDialog({ type: 'category', category, kind })}><EditOutlined aria-hidden="true" /></button>
                <button className="category-action record" aria-label={`${isSaving ? 'Add savings to' : 'Add expense for'} ${category.name}`} onClick={() => setDialog({ type: 'entry', category })}><PlusOutlined aria-hidden="true" /> {isSaving ? 'Add savings' : 'Add expense'}</button>
              </div>
              <div className="progress" role="progressbar" aria-label={category.name} aria-valuenow={Math.round(progress)}><span className={remaining < 0 && !isSaving ? 'over' : kind} style={{ width: progress + '%' }} /></div>
              <div className="category-footer"><span>{money(used)} {isSaving ? 'saved' : 'spent'}</span><span className={remaining < 0 && !isSaving ? 'negative' : ''}>{isSaving && remaining <= 0 ? 'Target met' : remaining < 0 ? `${money(-remaining)} over` : `${money(remaining)} ${isSaving ? 'to go' : 'left'}`}</span></div>
              {isSaving && cumulative > 0 && <div className="fund-total">{money(cumulative)} saved through this month</div>}
            </div>
          )
        })}
      </section>
    )
  }

  function activityPanel(recent = false) {
    const sortedEntries = [...plan.entries].sort((a, b) => b.date.localeCompare(a.date))
    const entries = recent ? sortedEntries.slice(0, 3) : sortedEntries
    return (
      <section className="panel activity" id="activity">
        <div className="panel-heading">
          <div><h2>{recent ? 'Recent activity' : 'Transactions'}</h2></div>
          {recent && <button className="text-button" onClick={() => navigate('activity')}>See all <ArrowRightOutlined aria-hidden="true" /></button>}
        </div>
        {plan.entries.length === 0 && <p className="empty-activity">No transactions this month.</p>}
        {entries.map(entry => {
          const category = plan.categories.find(item => item.id === entry.category)
          const categoryName = category?.name ?? entry.name
          const label = entry.note || categoryName
          return (
            <div className="entry" key={entry.id}><span className={'category-icon ' + entry.kind}>{category ? <CategoryIcon category={category} /> : entry.kind === 'saving' ? <ArrowDownOutlined /> : <ArrowUpOutlined />}</span>
              <div className="category-name"><strong>{label}</strong><small>{categoryName} · {entry.date}</small></div>
              <strong>{money(entry.amount)}</strong>
              <button className="icon-button" aria-label={`Edit transaction: ${label}`} onClick={() => setDialog({ type: 'entry', entry })}><EditOutlined aria-hidden="true" /></button>
              <Popconfirm title="Remove this entry?" description="The category balance will be recalculated." onConfirm={() => removeTransaction(entry)}><button className="icon-button" aria-label={`Remove ${label}`}><DeleteOutlined /></button></Popconfirm>
            </div>
          )
        })}
      </section>
    )
  }

  const editingCategory = dialog?.type === 'category' && dialog.category
  const editingEntry = dialog?.type === 'entry' && dialog.entry
  const hasEntries = editingCategory && plan.entries.some(entry => entry.category === editingCategory.id)
  const usedInAnyMonth = editingCategory && (hasEntries || Object.values(plans).some(item => item.entries.some(entry => entry.category === editingCategory.id)))
  return (
    <div className="shell">
      {alertsHolder}
      <header className="app-header">
        <div className="header-inner">
          <button className="brand" aria-label="Duit home" onClick={() => navigate('overview')}><span className="brand-mark"><WalletOutlined aria-hidden="true" /></span> duit<span className="brand-dot">.</span></button>
          <nav className="app-nav" aria-label="Main navigation">
            {navigation.map(item => {
              const Icon = item.icon
              return <button key={item.key} aria-current={view === item.key ? 'page' : undefined} onClick={() => navigate(item.key)}><Icon aria-hidden="true" /><span>{item.label}</span></button>
            })}
          </nav>
          <div className="header-controls">
            <span className="device-status"><span className="status-dot" /> Saved on this device</span>
            {!demo && <button type="button" className="header-action" onClick={() => setSettingsOpen(true)}>Settings</button>}
            {demo && <button type="button" className="header-action exit-demo" onClick={toggleDemo}>Exit demo</button>}
          </div>
        </div>
      </header>
      <main className="content">
        {demo && <p className="demo-notice" role="status"><strong>Demo data</strong><span>Changes here won’t affect your budget.</span></p>}
        <header className="page-heading">
          <h1>{titles[view]}</h1>
          {view !== 'spending' && <div className="month-control" role="group" aria-label="Choose month">
            <button className="icon-button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><LeftOutlined aria-hidden="true" /></button>
            <span>{monthLabel(month)}</span>
            <button className="icon-button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}><RightOutlined aria-hidden="true" /></button>
          </div>}
        </header>
        {!demo && storageError && <p className="alert" role="alert">Duit couldn’t save these changes on this device. Download a backup before closing or reloading.</p>}
        {view === 'spending' && <Spending key={demo ? 'demo' : 'personal'} plans={plans} month={month} onOpenMonth={period => { setMonth(period); navigate('activity') }} />}
        {view === 'savings' && <>
          <section className="panel holdings-summary" aria-label="Where your money is">
            <div className="holdings-worth"><span>Total tracked</span><strong>{money(totalTracked)}</strong></div>
            <div className="savings-balances" aria-label="Savings breakdown">
              <div><span>Free savings</span><strong>{money(freeSavings)}</strong></div>
              <div><span>Fixed deposits</span><strong>{money(depositValue)}</strong></div>
              <div><span>Investments</span><strong>{money(invested.value)}</strong></div>
            </div>
          </section>
          <div className="savings-layout">
            <div className="holding-panels">
              <FixedDeposits key={demo ? 'demo-fds' : 'personal-fds'} deposits={deposits} available={freeSavings} onChange={updated => updateBudget({ deposits: updated })} />
              <InvestmentHoldings key={demo ? 'demo-investments' : 'personal-investments'} holdings={holdings} freeSavings={freeSavings} onChange={updated => updateBudget({ holdings: updated })} />
            </div>
            {categoryPanel('saving', savings)}
          </div>
        </>}
        {view === 'activity' && <>
          <div className="activity-actions"><button className="primary" onClick={() => setDialog({ type: 'entry' })}><PlusOutlined aria-hidden="true" /> Add expense</button></div>
          <Recurring rules={recurring} month={month} categories={spending} entries={allEntries} onChange={updated => updateBudget({ recurring: updated })} onReview={bill => setDialog({ type: 'entry', recurring: bill })} />
          {activityPanel()}
        </>}
        {view === 'overview' && <>
          <section className="balance">
            <div className="balance-main">
              <p>{freeAfterOverages < 0 ? 'Over your plan by' : 'Available to budget'}</p>
              <strong>{money(Math.abs(freeAfterOverages))}</strong>
              <button className="primary" onClick={() => setDialog({ type: 'entry' })}><PlusOutlined aria-hidden="true" /> Add expense</button>
            </div>
            <div className="balance-details">
              <div><span>Monthly income</span><strong>{money(plan.income)}</strong><button className="income-edit" onClick={() => setDialog({ type: 'income' })}>Edit income</button></div>
              <button className="plan-button" onClick={() => setDialog({ type: 'plan' })}>
                <span>Planned for this month</span><strong>{money(allocated)}</strong><RightOutlined aria-hidden="true" />
              </button>
            </div>
          </section>
          <div className="month-totals">
            <div><span className="section-icon spending"><ShoppingOutlined aria-hidden="true" /></span><div><span>Left in spending budgets</span><strong>{money(remainingSpending)}</strong><small>{money(spent)} spent this month</small></div></div>
            <div><span className="section-icon saving"><FundOutlined aria-hidden="true" /></span><div><span>Total saved</span><strong>{money(totalSaved)}</strong><small>{money(saved)} saved this month</small></div></div>
          </div>
          {(unallocated < 0 || overspent > 0 || extraSavings > 0 || spent + saved > plan.income) && <div className="alert" role="alert">
            {unallocated < 0 && <div>Category budgets exceed your income by {money(-unallocated)}.</div>}
            {overspent > 0 && <div>Spending categories are {money(overspent)} over budget.</div>}
            {extraSavings > 0 && <div>You contributed {money(extraSavings)} above your planned savings.</div>}
            {(overspent > 0 || extraSavings > 0) && <div>{freeAfterOverages >= 0 ? `${money(freeAfterOverages)} is still free after accounting for those transactions.` : `You need ${money(-freeAfterOverages)} more to cover your plan and those transactions.`}</div>}
            {spent + saved > plan.income && <div>Recorded expenses and savings exceed your monthly income by {money(spent + saved - plan.income)}.</div>}
          </div>}
          <div className="category-grid">{categoryPanel('spending', spending)}{categoryPanel('saving', savings)}</div>
          {activityPanel(true)}
        </>}
      </main>
      {settingsOpen && <SettingsDialog budget={savedBudget} onStartDemo={toggleDemo} onRestore={restoreBudget} onClose={() => setSettingsOpen(false)} />}
      {dialog && <Modal open title={dialog.type === 'plan' ? `Plan for ${monthLabel(month)}` : dialog.type === 'income' ? 'Edit monthly income' : dialog.type === 'entry' ? (dialog.recurring ? 'Review recurring expense' : editingEntry ? 'Edit transaction' : dialog.category?.kind === 'saving' ? 'Add savings' : 'Add expense') : editingCategory ? 'Edit category' : 'Add category'} onCancel={() => dialog.type === 'category' ? closeCategory() : setDialog(null)} footer={null} destroyOnHidden afterOpenChange={open => { if (open && dialog.type === 'entry') transactionAmount.current?.focus() }}>
        {dialog.type === 'plan'
          ? <PlanBreakdown spending={spending} savings={savings} onClose={() => setDialog(null)}
            onEdit={category => setDialog({ type: 'category', category, kind: category.kind, fromPlan: true })} />
          : dialog.type === 'entry'
            ? <TransactionForm amountRef={transactionAmount} plans={plans} month={month} dialog={dialog} onSave={saveTransaction} onCancel={() => setDialog(null)} />
          : dialog.type === 'category'
            ? <CategoryForm category={editingCategory} kind={dialog.kind} categories={plan.categories} typeLocked={usedInAnyMonth} hasEntries={hasEntries}
              onSave={saveCategory} onCancel={closeCategory} onDelete={() => {
                updatePlan({ categories: plan.categories.filter(item => item.id !== editingCategory.id) })
                closeCategory()
              }}
            />
            : <Form layout="vertical" requiredMark={false} initialValues={{ amount: plan.income / 100 }} onFinish={values => {
              updatePlan({ income: toCents(values.amount) })
              setDialog(null)
            }}>
              <Form.Item label="Amount (RM)" name="amount" rules={rules}><InputNumber min={0} max={999999999} precision={2} style={{ width: '100%' }} /></Form.Item>
              <div className="modal-actions"><Button onClick={() => setDialog(null)}>Cancel</Button><Button type="primary" htmlType="submit">Save</Button></div>
            </Form>}
      </Modal>}
    </div>
  )
}

export default App
