/** Budget planner and multi-currency expense tracker workspace view. */
import React, { useState } from 'react';
import { ArrowRightLeft, Check, Plus, Trash2, X } from 'lucide-react';
import {
  convertCurrency,
  createId,
  formatMoney,
  getTripBudgetTargetTotal,
  getTripDayCount,
} from '../storage/workspaceStorage';
import {
  CurrencyRate,
  EXPENSE_CATEGORY_LABELS,
  Expense,
  ExpenseCategory,
  Trip,
  WorkspaceState,
} from '../types/travel';

interface BudgetPlannerViewProps {
  state: WorkspaceState;
  trip: Trip | null;
  onAddExpense: (expense: Expense) => void;
  onToggleExpensePaid: (expenseId: string) => void;
  onDeleteExpense: (expenseId: string) => void;
  onUpdateTripBudgetTargets: (
    tripId: string,
    targets: Record<ExpenseCategory, number>
  ) => void;
  onUpsertCurrencyRate: (rate: CurrencyRate) => void;
}

const CATEGORIES: ExpenseCategory[] = [
  'transportation',
  'accommodation',
  'food',
  'activity',
  'miscellaneous',
];

export function BudgetPlannerView({
  state,
  trip,
  onAddExpense,
  onToggleExpensePaid,
  onDeleteExpense,
  onUpdateTripBudgetTargets,
  onUpsertCurrencyRate,
}: BudgetPlannerViewProps) {
  const [displayCurrency, setDisplayCurrency] = useState<string>(trip?.baseCurrency || 'USD');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showAddExpense, setShowAddExpense] = useState(false);

  // Add expense form
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('food');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState(trip?.baseCurrency || 'USD');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expPaid, setExpPaid] = useState(true);
  const [expNotes, setExpNotes] = useState('');

  // Quick Manual Converter state
  const [convAmount, setConvAmount] = useState('100');
  const [convFrom, setConvFrom] = useState('USD');
  const [convTo, setConvTo] = useState('JPY');

  // Add new custom currency rate
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newRate, setNewRate] = useState('');

  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip to track expenses, manual currency conversions, and budget targets.
      </div>
    );
  }

  const tripExpenses = state.expenses.filter((e) => e.tripId === trip.id);
  const filteredExpenses =
    categoryFilter === 'all'
      ? tripExpenses
      : tripExpenses.filter((e) => e.category === categoryFilter);

  const toDisplay = (amount: number, fromCode: string) =>
    convertCurrency(amount, fromCode, displayCurrency, state.currencyRates);

  const totalTargetDisplay = toDisplay(getTripBudgetTargetTotal(trip), trip.baseCurrency);
  const totalLoggedDisplay = tripExpenses.reduce(
    (sum, e) => sum + toDisplay(e.amount, e.currency),
    0
  );
  const totalPaidDisplay = tripExpenses
    .filter((e) => e.paid)
    .reduce((sum, e) => sum + toDisplay(e.amount, e.currency), 0);
  const remainingDisplay = totalTargetDisplay - totalLoggedDisplay;

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(expAmount);
    if (!expTitle.trim() || Number.isNaN(numeric) || numeric <= 0) return;
    onAddExpense({
      id: createId('exp'),
      tripId: trip.id,
      category: expCategory,
      title: expTitle.trim(),
      amount: numeric,
      currency: expCurrency,
      date: expDate,
      paid: expPaid,
      notes: expNotes.trim(),
    });
    setExpTitle('');
    setExpAmount('');
    setExpNotes('');
    setShowAddExpense(false);
  };

  const handleAddCurrency = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCode.trim().toUpperCase().slice(0, 4);
    const rateNum = Number(newRate);
    if (!code || Number.isNaN(rateNum) || rateNum <= 0) return;
    onUpsertCurrencyRate({
      code,
      name: newName.trim() || code,
      symbol: newSymbol.trim() || `${code} `,
      rateFromUSD: rateNum,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setNewCode('');
    setNewName('');
    setNewSymbol('');
    setNewRate('');
  };

  const convertedPreview = convertCurrency(
    Number(convAmount) || 0,
    convFrom,
    convTo,
    state.currencyRates
  );

  return (
    <div className="space-y-8">
      {/* Header & Display Currency Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">{trip.title}</p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">Budget Planner</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Track expenses across 5 travel categories using manually entered exchange rates.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-[#4D5953]">
            <label htmlFor="budget-display-currency">Display in</label>
            <select
              id="budget-display-currency"
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value)}
              className="px-2.5 py-2 text-xs font-mono bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            >
              {state.currencyRates.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.code} ({r.symbol.trim()})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={() => setShowAddExpense((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Expense
          </button>
        </div>
      </div>

      {/* 4-Column Budget KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E3DACB] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#EFE8DC]">
        <div className="p-5">
          <p className="text-xs text-[#74807A]">Planned Budget Target</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#1C2420]">
            {formatMoney(totalTargetDisplay, displayCurrency, state.currencyRates)}
          </p>
          <p className="mt-1 text-xs text-[#4D5953] font-mono tabular-nums">
            {formatMoney(
              totalTargetDisplay / getTripDayCount(trip.startDate, trip.endDate),
              displayCurrency,
              state.currencyRates
            )}{' '}
            / day
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#74807A]">Total Logged Costs</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#1F4E3D]">
            {formatMoney(totalLoggedDisplay, displayCurrency, state.currencyRates)}
          </p>
          <p className="mt-1 text-xs text-[#4D5953] font-mono tabular-nums">
            {tripExpenses.length} logged {tripExpenses.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#74807A]">Paid vs Pending</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#7D6D8F]">
            {formatMoney(totalPaidDisplay, displayCurrency, state.currencyRates)}
          </p>
          <p className="mt-1 text-xs text-[#4D5953] font-mono tabular-nums">
            {formatMoney(
              Math.max(0, totalLoggedDisplay - totalPaidDisplay),
              displayCurrency,
              state.currencyRates
            )}{' '}
            unpaid balance
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#74807A]">
            {remainingDisplay >= 0 ? 'Remaining Headroom' : 'Over Planned Target'}
          </p>
          <p
            className={`mt-1.5 text-2xl font-semibold font-mono tabular-nums ${
              remainingDisplay >= 0 ? 'text-[#1F4E3D]' : 'text-[#C46243]'
            }`}
          >
            {remainingDisplay >= 0 ? '+' : '-'}
            {formatMoney(Math.abs(remainingDisplay), displayCurrency, state.currencyRates)}
          </p>
          <p className="mt-1 text-xs text-[#4D5953]">
            {remainingDisplay >= 0 ? 'Within planned target' : 'Exceeds category target'}
          </p>
        </div>
      </section>

      {/* Add Expense Panel */}
      {showAddExpense && (
        <form
          onSubmit={handleAddExpenseSubmit}
          className="bg-white border border-[#1F4E3D]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DC]">
            <h2 className="text-lg font-semibold text-[#1C2420]">Log New Expense</h2>
            <button
              type="button"
              onClick={() => setShowAddExpense(false)}
              className="p-1 text-[#74807A] hover:text-[#1C2420] cursor-pointer"
              aria-label="Close expense form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Description *</label>
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="e.g., Ferry tickets or dinner deposit"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Category</label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {EXPENSE_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Amount *</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="120"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Currency</label>
              <select
                value={expCurrency}
                onChange={(e) => setExpCurrency(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#DFD5C5] rounded-lg"
              >
                {state.currencyRates.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Date</label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Notes</label>
              <input
                type="text"
                value={expNotes}
                onChange={(e) => setExpNotes(e.target.value)}
                placeholder="Payment method, split notes, receipt reference..."
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div className="md:col-span-2 flex items-end pb-1">
              <label className="inline-flex items-center gap-2 text-xs text-[#1C2420] cursor-pointer">
                <input
                  type="checkbox"
                  checked={expPaid}
                  onChange={(e) => setExpPaid(e.target.checked)}
                  className="rounded border-[#DFD5C5] accent-[#1F4E3D]"
                />
                Already paid / settled
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#EFE8DC]">
            <button
              type="button"
              onClick={() => setShowAddExpense(false)}
              className="px-4 py-2 text-xs font-medium text-[#4D5953] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg cursor-pointer"
            >
              Save Expense
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Category Breakdown + Manual Exchange Rates */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Category Breakdown & Editable Targets */}
        <section className="xl:col-span-7 bg-white border border-[#E3DACB] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-[#1C2420]">Category Breakdown</h2>
            <p className="text-xs text-[#74807A]">
              Adjust planned allocations in {trip.baseCurrency} and compare against logged spend.
            </p>
          </div>

          <div className="space-y-5">
            {CATEGORIES.map((cat) => {
              const targetBase = trip.budgetTargets[cat] || 0;
              const targetDisplay = toDisplay(targetBase, trip.baseCurrency);
              const spentDisplay = tripExpenses
                .filter((e) => e.category === cat)
                .reduce((sum, e) => sum + toDisplay(e.amount, e.currency), 0);
              const ratio = targetDisplay > 0 ? Math.min(100, (spentDisplay / targetDisplay) * 100) : 0;
              const overBudget = targetDisplay > 0 && spentDisplay > targetDisplay;

              return (
                <div key={cat} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1C2420]">
                      {EXPENSE_CATEGORY_LABELS[cat]}
                    </span>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className={overBudget ? 'text-[#C46243] font-medium' : 'text-[#1C2420]'}>
                        {formatMoney(spentDisplay, displayCurrency, state.currencyRates)}
                      </span>
                      <span className="text-[#74807A]">/</span>
                      <label className="inline-flex items-center gap-1 text-[#74807A]">
                        <span>{trip.baseCurrency}</span>
                        <input
                          type="number"
                          min={0}
                          step={25}
                          value={targetBase}
                          onChange={(e) =>
                            onUpdateTripBudgetTargets(trip.id, {
                              ...trip.budgetTargets,
                              [cat]: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          aria-label={`${EXPENSE_CATEGORY_LABELS[cat]} budget target`}
                          className="w-20 px-2 py-0.5 text-right text-xs font-mono tabular-nums bg-[#FAF6F0] border border-[#DFD5C5] rounded text-[#1C2420]"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-[#F2EBE0] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        overBudget ? 'bg-[#C46243]' : 'bg-[#1F4E3D]'
                      }`}
                      style={{ width: `${overBudget ? 100 : ratio}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Manual Currency Exchange Rates & Calculator */}
        <section className="xl:col-span-5 bg-white border border-[#E3DACB] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-[#1C2420]">Manual Currency Conversion</h2>
            <p className="text-xs text-[#74807A]">
              Offline exchange rates entered and controlled by you (no live feed assumptions).
            </p>
          </div>

          {/* Quick Converter */}
          <div className="p-4 rounded-lg bg-[#FAF6F0] border border-[#E8E0D2] space-y-3">
            <div className="grid grid-cols-12 gap-2 items-center">
              <input
                type="number"
                value={convAmount}
                onChange={(e) => setConvAmount(e.target.value)}
                className="col-span-4 px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#DFD5C5] rounded-lg"
                aria-label="Amount to convert"
              />
              <select
                value={convFrom}
                onChange={(e) => setConvFrom(e.target.value)}
                className="col-span-3 px-2 py-2 text-xs font-mono bg-white border border-[#DFD5C5] rounded-lg"
              >
                {state.currencyRates.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code}
                  </option>
                ))}
              </select>
              <div className="col-span-1 flex justify-center text-[#74807A]">
                <ArrowRightLeft className="w-3.5 h-3.5" />
              </div>
              <select
                value={convTo}
                onChange={(e) => setConvTo(e.target.value)}
                className="col-span-4 px-2 py-2 text-xs font-mono bg-white border border-[#DFD5C5] rounded-lg"
              >
                {state.currencyRates.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-baseline justify-between text-xs pt-1">
              <span className="text-[#74807A]">Manual conversion result</span>
              <span className="font-mono text-base font-semibold tabular-nums text-[#1F4E3D]">
                {formatMoney(convertedPreview, convTo, state.currencyRates)}
              </span>
            </div>
          </div>

          {/* Editable Rates List */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#4D5953]">Editable Rates (1 USD =)</p>
            <div className="divide-y divide-[#EFE8DC] border border-[#EFE8DC] rounded-lg">
              {state.currencyRates.map((rate) => (
                <div
                  key={rate.code}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-medium text-[#1C2420]">{rate.code}</span>
                    <span className="text-[#74807A] ml-2">{rate.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.001"
                      min="0.0001"
                      disabled={rate.code === 'USD'}
                      value={rate.rateFromUSD}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (val > 0) {
                          onUpsertCurrencyRate({
                            ...rate,
                            rateFromUSD: val,
                            updatedAt: new Date().toISOString().slice(0, 10),
                          });
                        }
                      }}
                      aria-label={`Manual exchange rate for ${rate.code}`}
                      className="w-24 px-2 py-1 text-right font-mono tabular-nums bg-[#FAF6F0] border border-[#DFD5C5] rounded disabled:opacity-60"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Custom Currency */}
          <form onSubmit={handleAddCurrency} className="pt-2 border-t border-[#EFE8DC] space-y-2">
            <p className="text-xs font-medium text-[#4D5953]">Add Custom Currency Rate</p>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Code"
                maxLength={4}
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="col-span-3 px-2 py-1.5 text-xs font-mono uppercase border border-[#DFD5C5] rounded-lg"
              />
              <input
                type="text"
                placeholder="Symbol"
                value={newSymbol}
                onChange={(e) => setNewSymbol(e.target.value)}
                className="col-span-2 px-2 py-1.5 text-xs border border-[#DFD5C5] rounded-lg"
              />
              <input
                type="number"
                step="0.001"
                placeholder="Per 1 USD"
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
                className="col-span-4 px-2 py-1.5 text-xs font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
              <button
                type="submit"
                className="col-span-3 px-2 py-1.5 text-xs font-medium bg-[#F2EBE0] hover:bg-[#E7DEC9] text-[#1C2420] rounded-lg cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Expense Ledger Table */}
      <section className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE8DC] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#1C2420]">Expense Ledger</h2>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-[#1F4E3D] text-white'
                  : 'text-[#4D5953] hover:bg-[#FAF6F0]'
              }`}
            >
              All ({tripExpenses.length})
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategoryFilter(c)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  categoryFilter === c
                    ? 'bg-[#1F4E3D] text-white'
                    : 'text-[#4D5953] hover:bg-[#FAF6F0]'
                }`}
              >
                {EXPENSE_CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFE8DC] text-[11px] font-medium text-[#74807A] bg-[#FAF6F0]/70">
                <th className="py-3 px-5">Expense</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Original</th>
                <th className="py-3 px-4 text-right">In {displayCurrency}</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC] text-xs">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-5 text-center text-[#74807A]">
                    No expenses logged in this category yet.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-[#FAF6F0]/50 transition-colors">
                    <td className="py-3 px-5">
                      <p className="font-medium text-[#1C2420]">{exp.title}</p>
                      {exp.notes && <p className="text-[11px] text-[#74807A]">{exp.notes}</p>}
                    </td>
                    <td className="py-3 px-4 text-[#4D5953]">
                      {EXPENSE_CATEGORY_LABELS[exp.category]}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#4D5953]">{exp.date}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onToggleExpensePaid(exp.id)}
                        className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                          exp.paid ? 'text-[#1F4E3D]' : 'text-[#C46243]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {exp.paid ? 'Paid' : 'Pending'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4D5953]">
                      {formatMoney(exp.amount, exp.currency, state.currencyRates)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#1C2420]">
                      {formatMoney(
                        toDisplay(exp.amount, exp.currency),
                        displayCurrency,
                        state.currencyRates
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(exp.id)}
                        className="p-1 text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                        aria-label={`Delete ${exp.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cross-Trip Budget Comparison Table */}
      <section className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE8DC]">
          <h2 className="text-lg font-semibold text-[#1C2420]">Cross-Trip Budget Comparisons</h2>
          <p className="text-xs text-[#74807A]">
            All trips normalized into {displayCurrency} using your current manual exchange rates.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFE8DC] text-[11px] font-medium text-[#74807A] bg-[#FAF6F0]/70">
                <th className="py-3 px-5">Trip</th>
                <th className="py-3 px-4 text-right">Days</th>
                <th className="py-3 px-4 text-right">Planned ({displayCurrency})</th>
                <th className="py-3 px-4 text-right">Logged ({displayCurrency})</th>
                <th className="py-3 px-4 text-right">Avg / Day</th>
                <th className="py-3 px-5 text-right">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC] text-xs">
              {state.trips.map((t) => {
                const days = getTripDayCount(t.startDate, t.endDate);
                const planned = toDisplay(getTripBudgetTargetTotal(t), t.baseCurrency);
                const logged = state.expenses
                  .filter((e) => e.tripId === t.id)
                  .reduce((s, e) => s + toDisplay(e.amount, e.currency), 0);
                const variance = planned - logged;
                return (
                  <tr
                    key={t.id}
                    className={t.id === trip.id ? 'bg-[#E9F1ED]/40 font-medium' : ''}
                  >
                    <td className="py-3 px-5 text-[#1C2420]">{t.title}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4D5953]">
                      {days}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4D5953]">
                      {formatMoney(planned, displayCurrency, state.currencyRates)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#1C2420]">
                      {formatMoney(logged, displayCurrency, state.currencyRates)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4D5953]">
                      {formatMoney(logged / days, displayCurrency, state.currencyRates)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono tabular-nums ${
                        variance >= 0 ? 'text-[#1F4E3D]' : 'text-[#C46243]'
                      }`}
                    >
                      {variance >= 0 ? '+' : '-'}
                      {formatMoney(Math.abs(variance), displayCurrency, state.currencyRates)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
// BudgetPlannerView: primary logic & state handlers [part 2/6]
// BudgetPlannerView: edge cases, helpers & integration [part 3/6]
// BudgetPlannerView: UI bindings & interactions [part 4/6]
// BudgetPlannerView: advanced features & exports [part 5/6]
// BudgetPlannerView: final layout & polish [part 6/6]
