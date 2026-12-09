/** Printable itinerary report, JSON export, and jsPDF generator view. */
import { jsPDF } from 'jspdf';
import { Download, FileJson, FileText, Printer } from 'lucide-react';
import {
  convertCurrency,
  exportSingleTripJson,
  exportWorkspaceJson,
  formatDateRange,
  formatMoney,
  getDateForTripDay,
  getNightsCount,
  getTripBudgetTargetTotal,
  getTripDayCount,
} from '../storage/workspaceStorage';
import {
  EXPENSE_CATEGORY_LABELS,
  ExpenseCategory,
  Trip,
  WorkspaceState,
} from '../types/travel';

interface TravelReportsViewProps {
  state: WorkspaceState;
  trip: Trip | null;
}

const CATEGORIES: ExpenseCategory[] = [
  'transportation',
  'accommodation',
  'food',
  'activity',
  'miscellaneous',
];

export function TravelReportsView({ state, trip }: TravelReportsViewProps) {
  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip to generate printable itineraries, budget reports, and PDF/JSON
        exports.
      </div>
    );
  }

  const tripDays = getTripDayCount(trip.startDate, trip.endDate);
  const itinerary = state.itineraryItems
    .filter((i) => i.tripId === trip.id)
    .sort((a, b) => (a.dayIndex === b.dayIndex ? a.order - b.order : a.dayIndex - b.dayIndex));
  const expenses = state.expenses.filter((e) => e.tripId === trip.id);
  const accommodations = state.accommodations.filter((a) => a.tripId === trip.id);
  const packing = state.packingItems.filter((p) => p.tripId === trip.id);
  const documents = state.documents.filter((d) => d.tripId === trip.id);
  const routeStops = state.routeStops
    .filter((r) => r.tripId === trip.id)
    .sort((a, b) => a.order - b.order);

  const toBase = (amount: number, fromCode: string) =>
    convertCurrency(amount, fromCode, trip.baseCurrency, state.currencyRates);

  const totalTarget = getTripBudgetTargetTotal(trip);
  const totalSpent = expenses.reduce((sum, e) => sum + toBase(e.amount, e.currency), 0);
  const totalRouteKm = routeStops.reduce((s, r) => s + (r.distanceFromPrevKm || 0), 0);
  const verifiedKm = routeStops
    .filter((r) => r.verification === 'verified')
    .reduce((s, r) => s + (r.distanceFromPrevKm || 0), 0);
  const packedCount = packing.filter((p) => p.packed).length;

  const handleExportPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 44;
    const pageWidth = doc.internal.pageSize.getWidth();
    const maxLineWidth = pageWidth - margin * 2;
    let y = 52;

    const ensureSpace = (needed: number) => {
      if (y + needed > doc.internal.pageSize.getHeight() - 48) {
        doc.addPage();
        y = 52;
      }
    };

    // Title Header
    doc.setFont('times', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(31, 78, 61);
    doc.text(trip.title, margin, y);
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(77, 89, 83);
    doc.text(
      `${trip.destinationName}, ${trip.country}  |  ${formatDateRange(trip.startDate, trip.endDate)} (${tripDays} days)  |  Travelers: ${trip.travelers.join(', ') || 'Solo'}`,
      margin,
      y
    );
    y += 18;

    if (trip.description) {
      const descLines = doc.splitTextToSize(trip.description, maxLineWidth);
      doc.text(descLines, margin, y);
      y += descLines.length * 13 + 10;
    }

    // Budget Summary
    ensureSpace(120);
    doc.setDrawColor(227, 218, 203);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(28, 36, 32);
    doc.text(`Budget Summary (${trip.baseCurrency})`, margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    CATEGORIES.forEach((cat) => {
      ensureSpace(16);
      const planned = trip.budgetTargets[cat] || 0;
      const actual = expenses
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + toBase(e.amount, e.currency), 0);
      doc.text(EXPENSE_CATEGORY_LABELS[cat], margin, y);
      doc.text(
        `Logged: ${formatMoney(actual, trip.baseCurrency, state.currencyRates)}   /   Target: ${formatMoney(planned, trip.baseCurrency, state.currencyRates)}`,
        pageWidth - margin,
        y,
        { align: 'right' }
      );
      y += 15;
    });

    doc.setFont('helvetica', 'bold');
    doc.text('Total', margin, y + 4);
    doc.text(
      `${formatMoney(totalSpent, trip.baseCurrency, state.currencyRates)}  /  ${formatMoney(totalTarget, trip.baseCurrency, state.currencyRates)}`,
      pageWidth - margin,
      y + 4,
      { align: 'right' }
    );
    y += 24;

    // Accommodations
    if (accommodations.length > 0) {
      ensureSpace(70);
      doc.line(margin, y, pageWidth - margin, y);
      y += 18;
      doc.setFont('times', 'bold');
      doc.setFontSize(13);
      doc.text('Accommodations', margin, y);
      y += 16;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);

      accommodations.forEach((acc) => {
        ensureSpace(34);
        doc.setFont('helvetica', 'bold');
        doc.text(
          `${acc.name} (${acc.checkIn} to ${acc.checkOut}) — Ref: ${acc.bookingReference || 'None'}`,
          margin,
          y
        );
        y += 13;
        doc.setFont('helvetica', 'normal');
        const detail = `${acc.address || 'Address pending'} | ${formatMoney(acc.cost, acc.currency, state.currencyRates)}`;
        const lines = doc.splitTextToSize(detail, maxLineWidth);
        doc.text(lines, margin, y);
        y += lines.length * 13 + 6;
      });
    }

    // Day-by-Day Itinerary
    ensureSpace(70);
    doc.line(margin, y, pageWidth - margin, y);
    y += 18;
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.text('Day-by-Day Itinerary', margin, y);
    y += 16;

    for (let day = 1; day <= tripDays; day++) {
      const dayItems = itinerary.filter((i) => i.dayIndex === day);
      ensureSpace(30);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(31, 78, 61);
      doc.text(`Day ${day} — ${getDateForTripDay(trip.startDate, day)}`, margin, y);
      y += 14;
      doc.setTextColor(28, 36, 32);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);

      if (dayItems.length === 0) {
        doc.setTextColor(116, 128, 122);
        doc.text('Open day (no scheduled items).', margin + 10, y);
        doc.setTextColor(28, 36, 32);
        y += 14;
      } else {
        dayItems.forEach((item) => {
          ensureSpace(32);
          const prefix = `${item.startTime}${item.endTime ? `-${item.endTime}` : ''}`;
          const heading = `${prefix}  ${item.title}${item.location ? ` (${item.location})` : ''}`;
          const lines = doc.splitTextToSize(heading, maxLineWidth - 10);
          doc.setFont('helvetica', 'bold');
          doc.text(lines, margin + 10, y);
          y += lines.length * 12;
          if (item.notes) {
            doc.setFont('helvetica', 'normal');
            const noteLines = doc.splitTextToSize(item.notes, maxLineWidth - 18);
            doc.text(noteLines, margin + 18, y);
            y += noteLines.length * 12;
          }
          y += 4;
        });
      }
      y += 6;
    }

    // Route Summary
    if (routeStops.length > 0) {
      ensureSpace(60);
      doc.line(margin, y, pageWidth - margin, y);
      y += 18;
      doc.setFont('times', 'bold');
      doc.setFontSize(13);
      doc.text('Route & Distances', margin, y);
      y += 16;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      routeStops.forEach((stop, idx) => {
        ensureSpace(16);
        const legInfo =
          idx === 0
            ? 'Origin'
            : `${stop.distanceFromPrevKm} km via ${stop.transitMode} (${stop.verification.toUpperCase()})`;
        doc.text(`${idx + 1}. ${stop.name} — ${legInfo}`, margin, y);
        y += 14;
      });
    }

    const safeName = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    doc.save(`tripforge-${safeName || 'report'}.pdf`);
  };

  return (
    <div className="space-y-7">
      {/* Export Actions Header (hidden on print) */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">{trip.title}</p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">Travel Reports & Export</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Review printable itineraries, expense breakdowns, and export local JSON or formatted PDF
            packets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#F2EBE0] hover:bg-[#E7DEC9] text-[#1C2420] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Itinerary
          </button>
          <button
            type="button"
            onClick={() => exportSingleTripJson(state, trip.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#EFEBF4] hover:bg-[#E2DBE9] text-[#4B3F59] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export Trip JSON
          </button>
          <button
            type="button"
            onClick={() => exportWorkspaceJson(state)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-[#DFD5C5] hover:bg-[#FAF6F0] text-[#1C2420] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Full Backup JSON
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Printable Dossier Sheet */}
      <article className="print-container bg-white border border-[#E3DACB] rounded-xl p-6 lg:p-10 space-y-8">
        {/* Report Masthead */}
        <header className="pb-6 border-b border-[#E3DACB] flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#1F4E3D] font-medium">
              TripForge Travel Dossier · {trip.category}
            </p>
            <h2 className="text-3xl font-semibold text-[#1C2420] mt-1">{trip.title}</h2>
            <p className="text-sm text-[#4D5953] mt-1.5">
              {trip.destinationName}, {trip.country} · {formatDateRange(trip.startDate, trip.endDate)}{' '}
              ({tripDays} days)
            </p>
          </div>
          <div className="text-xs text-[#4D5953] md:text-right space-y-1">
            <p>
              Travelers: <strong className="text-[#1C2420]">{trip.travelers.join(', ') || 'Solo'}</strong>
            </p>
            <p className="font-mono tabular-nums text-[#74807A]">
              Prepared locally · Base currency {trip.baseCurrency}
            </p>
          </div>
        </header>

        {/* High-Level Summary Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 pb-6 border-b border-[#EFE8DC]">
          <div>
            <p className="text-xs text-[#74807A]">Budget Logged / Target</p>
            <p className="font-mono text-base font-semibold tabular-nums text-[#1C2420] mt-1">
              {formatMoney(totalSpent, trip.baseCurrency, state.currencyRates)} /{' '}
              {formatMoney(totalTarget, trip.baseCurrency, state.currencyRates)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#74807A]">Route Distance</p>
            <p className="font-mono text-base font-semibold tabular-nums text-[#1C2420] mt-1">
              {totalRouteKm.toFixed(1)} km
            </p>
            <p className="text-[11px] text-[#74807A]">
              {verifiedKm.toFixed(1)} km verified · {(totalRouteKm - verifiedKm).toFixed(1)} km
              estimated
            </p>
          </div>
          <div>
            <p className="text-xs text-[#74807A]">Packing Completion</p>
            <p className="font-mono text-base font-semibold tabular-nums text-[#1F4E3D] mt-1">
              {packedCount} / {packing.length} items
            </p>
          </div>
          <div>
            <p className="text-xs text-[#74807A]">Confirmations & Stays</p>
            <p className="font-mono text-base font-semibold tabular-nums text-[#7D6D8F] mt-1">
              {accommodations.length} stays · {documents.length} docs
            </p>
          </div>
        </section>

        {/* Budget Expense Breakdown */}
        <section className="space-y-3 print-break-inside-avoid">
          <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
            Budget & Expense Breakdown ({trip.baseCurrency})
          </h3>
          <div className="overflow-x-auto border border-[#EFE8DC] rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF6F0] border-b border-[#EFE8DC] text-[#74807A]">
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Planned Target</th>
                  <th className="py-2.5 px-4 text-right">Logged Spend</th>
                  <th className="py-2.5 px-4 text-right">Share of Spend</th>
                  <th className="py-2.5 px-4 text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC]">
                {CATEGORIES.map((cat) => {
                  const planned = trip.budgetTargets[cat] || 0;
                  const spent = expenses
                    .filter((e) => e.category === cat)
                    .reduce((s, e) => s + toBase(e.amount, e.currency), 0);
                  const share = totalSpent > 0 ? Math.round((spent / totalSpent) * 100) : 0;
                  const diff = planned - spent;
                  return (
                    <tr key={cat}>
                      <td className="py-2.5 px-4 font-medium text-[#1C2420]">
                        {EXPENSE_CATEGORY_LABELS[cat]}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#4D5953]">
                        {formatMoney(planned, trip.baseCurrency, state.currencyRates)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#1C2420]">
                        {formatMoney(spent, trip.baseCurrency, state.currencyRates)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#74807A]">
                        {share}%
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums ${
                          diff >= 0 ? 'text-[#1F4E3D]' : 'text-[#C46243]'
                        }`}
                      >
                        {diff >= 0 ? '+' : '-'}
                        {formatMoney(Math.abs(diff), trip.baseCurrency, state.currencyRates)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Accommodations Summary */}
        {accommodations.length > 0 && (
          <section className="space-y-3 print-break-inside-avoid">
            <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
              Accommodations & Check-In References
            </h3>
            <div className="divide-y divide-[#EFE8DC] border border-[#EFE8DC] rounded-lg">
              {accommodations.map((acc) => (
                <div key={acc.id} className="p-4 flex flex-wrap justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#1C2420]">
                      {acc.name} · {acc.propertyType}
                    </p>
                    <p className="text-[#4D5953] mt-0.5">{acc.address || 'Address pending'}</p>
                    {acc.bookingReference && (
                      <p className="font-mono text-[#1F4E3D] mt-0.5">
                        Ref: {acc.bookingReference}
                      </p>
                    )}
                  </div>
                  <div className="font-mono tabular-nums text-right">
                    <p className="text-[#1C2420]">
                      {acc.checkIn} → {acc.checkOut} ({getNightsCount(acc.checkIn, acc.checkOut)}{' '}
                      nights)
                    </p>
                    <p className="text-[#4D5953] mt-0.5">
                      {formatMoney(acc.cost, acc.currency, state.currencyRates)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Complete Printable Day-by-Day Itinerary */}
        <section className="space-y-4">
          <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
            Printable Day-by-Day Itinerary
          </h3>
          <div className="space-y-4">
            {Array.from({ length: tripDays }, (_, idx) => idx + 1).map((day) => {
              const dayItems = itinerary.filter((i) => i.dayIndex === day);
              return (
                <div
                  key={day}
                  className="border border-[#EFE8DC] rounded-lg overflow-hidden print-break-inside-avoid"
                >
                  <div className="px-4 py-2.5 bg-[#FAF6F0] border-b border-[#EFE8DC] flex items-center justify-between text-xs">
                    <strong className="text-[#1F4E3D]">
                      Day {day} · {getDateForTripDay(trip.startDate, day)}
                    </strong>
                    <span className="font-mono tabular-nums text-[#74807A]">
                      {dayItems.length} scheduled
                    </span>
                  </div>
                  {dayItems.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-[#74807A]">Open day.</p>
                  ) : (
                    <ul className="divide-y divide-[#EFE8DC] text-xs">
                      {dayItems.map((item) => (
                        <li key={item.id} className="px-4 py-3 flex items-start gap-4">
                          <span className="font-mono tabular-nums text-[#4D5953] w-24 shrink-0">
                            {item.startTime}
                            {item.endTime ? `–${item.endTime}` : ''}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-[#1C2420]">
                              {item.title}
                              {item.itemType === 'segment' && item.transitMode && (
                                <span className="text-[#C46243] font-normal">
                                  {' '}
                                  · {item.transitMode}
                                  {item.transitReference ? ` (${item.transitReference})` : ''}
                                </span>
                              )}
                            </p>
                            {item.location && (
                              <p className="text-[#4D5953] mt-0.5">{item.location}</p>
                            )}
                            {item.notes && <p className="text-[#74807A] mt-0.5">{item.notes}</p>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </article>
    </div>
  );
}
// TravelReportsView: primary logic & state handlers [part 2/4]
// TravelReportsView: edge cases, helpers & integration [part 3/4]
// TravelReportsView: UI bindings & interactions [part 4/4]
