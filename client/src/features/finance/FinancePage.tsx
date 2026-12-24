import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash2, Download, Wallet } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Input, Label, Select } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { db } from '@/lib/db/db'
import { createFinanceTransaction, deleteFinanceTransaction } from '@/lib/actions/financeActions'
import { useCurrentUserId, useSettings } from '@/lib/hooks/useCurrentUser'
import { todayKey } from '@/lib/utils/dates'
import type { FinanceTransaction } from '@/lib/db/types'
import { format, subMonths, startOfMonth } from 'date-fns'

const CATEGORY_COLORS = ['#B9A0F5', '#F2CB75', '#91CEAA', '#EBA8C4', '#91B8ED', '#E38B9F', '#8fc9a3']
const EXPENSE_CATEGORIES = ['Food', 'Rent', 'Transport', 'Subscriptions', 'Shopping', 'Health', 'Other']

export default function FinancePage() {
  const userId = useCurrentUserId()
  const settings = useSettings()
  const currency = settings?.currency ?? 'INR'
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState({ type: 'expense' as FinanceTransaction['type'], amount: '', category: 'Food', note: '' })

  const txns = useLiveQuery(() => (userId ? db.financeTransactions.where('userId').equals(userId).reverse().sortBy('date') : []), [userId]) ?? []

  const income = txns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expenses = txns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const savings = txns.filter((t) => t.type === 'savings').reduce((s, t) => s + t.amount, 0)
  const savingsPct = income > 0 ? Math.round((savings / income) * 100) : 0

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>()
    txns.filter((t) => t.type === 'expense').forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount))
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }))
  }, [txns])

  const monthlyComparison = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = subMonths(new Date(), 5 - i)
      const key = format(startOfMonth(m), 'yyyy-MM')
      const monthTxns = txns.filter((t) => t.date.startsWith(key))
      return {
        month: format(m, 'MMM'),
        income: monthTxns.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
        expense: monthTxns.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
      }
    })
  }, [txns])

  async function addTransaction() {
    if (!userId || !form.amount) return
    await createFinanceTransaction({
      userId, type: form.type, amount: Number(form.amount), currency, category: form.category,
      note: form.note, date: todayKey(), recurring: false,
    })
    setForm({ type: 'expense', amount: '', category: 'Food', note: '' })
    setFormOpen(false)
  }

  function exportCsv() {
    const header = 'Date,Type,Category,Amount,Currency,Note\n'
    const rows = txns.map((t) => `${t.date},${t.type},${t.category},${t.amount},${t.currency},"${(t.note ?? '').replace(/"/g, "'")}"`).join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `finance-export-${todayKey()}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Finance</h2>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> Export CSV</Button>
          <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> Add transaction</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <Card className="!p-4 text-center"><p className="text-[16px] font-[var(--font-mono)]" style={{ color: 'var(--color-success)' }}>{currency} {income.toLocaleString()}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>income</p></Card>
        <Card className="!p-4 text-center"><p className="text-[16px] font-[var(--font-mono)]" style={{ color: 'var(--color-danger)' }}>{currency} {expenses.toLocaleString()}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>expenses</p></Card>
        <Card className="!p-4 text-center"><p className="text-[16px] font-[var(--font-mono)]" style={{ color: 'var(--color-primary)' }}>{currency} {savings.toLocaleString()}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>savings</p></Card>
        <Card className="!p-4 text-center"><p className="text-[16px] font-[var(--font-mono)]" style={{ color: 'var(--color-secondary)' }}>{savingsPct}%</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>savings rate</p></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Expense breakdown</p>
          {expenseByCategory.length === 0 ? <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>No expenses logged yet.</p> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={expenseByCategory} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {expenseByCategory.map((_, i) => <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
        <Card className="!p-4">
          <p className="text-[13px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Monthly comparison</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={monthlyComparison}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
              <Tooltip contentStyle={{ background: 'var(--color-card)', border: '1px solid var(--color-border)', fontSize: 12 }} />
              <Bar dataKey="income" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="var(--color-danger)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {txns.length === 0 ? (
        <Card><EmptyState icon={Wallet} title="No transactions yet" /></Card>
      ) : (
        <Card className="!p-0 divide-y" style={{ borderColor: 'var(--color-border)' }}>
          {txns.slice(0, 20).map((t) => (
            <div key={t.id} className="flex items-center justify-between px-4 py-2.5">
              <div>
                <p className="text-[12.5px] font-medium">{t.category}</p>
                <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{t.date}{t.note ? ` · ${t.note}` : ''}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-[var(--font-mono)]" style={{ color: t.type === 'income' ? 'var(--color-success)' : t.type === 'savings' ? 'var(--color-primary)' : 'var(--color-danger)' }}>
                  {t.type === 'expense' ? '-' : '+'}{currency} {t.amount.toLocaleString()}
                </span>
                <button onClick={() => deleteFinanceTransaction(t.id)}><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} /></button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title="Add transaction">
        <div className="space-y-3">
          <div>
            <Label>Type</Label>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as FinanceTransaction['type'] })}>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="savings">Savings</option>
            </Select>
          </div>
          <div><Label>Amount ({currency})</Label><Input type="number" autoFocus value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {(form.type === 'expense' ? EXPENSE_CATEGORIES : ['Salary', 'Freelance', 'Investment', 'Gift', 'Other']).map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div><Label>Note</Label><Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
          <div className="flex justify-end gap-2.5"><Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button><Button onClick={addTransaction} disabled={!form.amount}>Add</Button></div>
        </div>
      </Modal>
    </div>
  )
}
