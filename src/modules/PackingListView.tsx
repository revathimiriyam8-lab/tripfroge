/** Packing checklist and reusable packing template manager view. */
import React, { useState } from 'react';
import { BookmarkPlus, CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { createId } from '../storage/workspaceStorage';
import { PackingItem, PackingTemplate, Trip } from '../types/travel';

interface PackingListViewProps {
  trip: Trip | null;
  items: PackingItem[];
  templates: PackingTemplate[];
  onAddItem: (item: PackingItem) => void;
  onToggleItem: (itemId: string) => void;
  onDeleteItem: (itemId: string) => void;
  onApplyTemplate: (tripId: string, template: PackingTemplate) => void;
  onSaveTemplate: (template: PackingTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
}

const DEFAULT_CATEGORIES = [
  'Travel Documents',
  'Clothing',
  'Essentials',
  'Electronics',
  'Weather Gear',
  'Toiletries & Health',
];

export function PackingListView({
  trip,
  items,
  templates,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onApplyTemplate,
  onSaveTemplate,
  onDeleteTemplate,
}: PackingListViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'remaining' | 'packed' | 'essential'>('all');
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('Clothing');
  const [customCategory, setCustomCategory] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [essential, setEssential] = useState(false);

  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip first to build your packing checklist.
      </div>
    );
  }

  const allCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...items.map((i) => i.category)])
  );

  const packedCount = items.filter((i) => i.packed).length;
  const percent = items.length > 0 ? Math.round((packedCount / items.length) * 100) : 0;

  const filteredItems = items.filter((item) => {
    if (filterMode === 'remaining') return !item.packed;
    if (filterMode === 'packed') return item.packed;
    if (filterMode === 'essential') return item.essential;
    return true;
  });

  const grouped = allCategories
    .map((category) => ({
      category,
      list: filteredItems.filter((i) => i.category === category),
    }))
    .filter((group) => group.list.length > 0);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = itemName.trim();
    if (!cleanedName) return;
    const finalCat =
      itemCategory === '__custom__' ? customCategory.trim() || 'Custom' : itemCategory;
    onAddItem({
      id: createId('pack'),
      tripId: trip.id,
      category: finalCat,
      name: cleanedName,
      quantity: Math.max(1, Number(quantity) || 1),
      packed: false,
      essential,
    });
    setItemName('');
    setQuantity('1');
    setEssential(false);
    setCustomCategory('');
  };

  const handleSaveCurrentAsTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim() || items.length === 0) return;
    onSaveTemplate({
      id: createId('tpl'),
      name: templateName.trim(),
      description:
        templateDesc.trim() || `Saved from ${trip.title} (${items.length} items).`,
      items: items.map((i) => ({
        category: i.category,
        name: i.name,
        quantity: i.quantity,
        essential: i.essential,
      })),
    });
    setTemplateName('');
    setTemplateDesc('');
    setNotice('Saved current packing list as a reusable template.');
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">{trip.title}</p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">Packing List</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Organize clothing, essentials, and documents with custom categories and reusable
            templates.
          </p>
        </div>

        <div className="text-right font-mono text-xs tabular-nums">
          <p className="text-[#1F4E3D] font-semibold text-base">
            {packedCount} / {items.length} packed ({percent}%)
          </p>
          <p className="text-[#74807A]">
            {items.filter((i) => i.essential && !i.packed).length} essentials remaining
          </p>
        </div>
      </div>

      {/* Progress Bar + Filter Tabs */}
      <div className="bg-white border border-[#E3DACB] rounded-xl p-5 space-y-4">
        <div className="w-full h-2.5 bg-[#F2EBE0] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1F4E3D] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['all', `All (${items.length})`],
                ['remaining', `Remaining (${items.length - packedCount})`],
                ['packed', `Packed (${packedCount})`],
                ['essential', `Essentials (${items.filter((i) => i.essential).length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilterMode(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  filterMode === key
                    ? 'bg-[#1F4E3D] text-white'
                    : 'text-[#4D5953] hover:bg-[#FAF6F0]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {notice && <span className="text-xs text-[#1F4E3D] font-medium">{notice}</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Left: Add Item & Grouped Checklist */}
        <div className="xl:col-span-8 space-y-6">
          <form
            onSubmit={handleAddItem}
            className="bg-white border border-[#E3DACB] rounded-xl p-5 space-y-3"
          >
            <p className="text-xs font-medium text-[#4D5953]">Add Packing Item</p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Item name (e.g., Universal travel adapter)"
                className="sm:col-span-5 px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
              <select
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value)}
                className="sm:col-span-4 px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">+ Custom category...</option>
              </select>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                aria-label="Quantity"
                className="sm:col-span-1 px-2 py-2 text-sm font-mono tabular-nums text-center border border-[#DFD5C5] rounded-lg"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {itemCategory === '__custom__' ? (
                <input
                  type="text"
                  required
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Enter custom category name..."
                  className="px-3 py-1.5 text-xs border border-[#DFD5C5] rounded-lg w-60"
                />
              ) : (
                <span />
              )}
              <label className="inline-flex items-center gap-2 text-xs text-[#4D5953] cursor-pointer">
                <input
                  type="checkbox"
                  checked={essential}
                  onChange={(e) => setEssential(e.target.checked)}
                  className="accent-[#C46243]"
                />
                Mark as trip essential
              </label>
            </div>
          </form>

          {grouped.length === 0 ? (
            <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
              No packing items in this view. Add an item above or apply a reusable template.
            </div>
          ) : (
            <div className="space-y-4">
              {grouped.map((group) => {
                const doneInCat = group.list.filter((i) => i.packed).length;
                return (
                  <section
                    key={group.category}
                    className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden"
                  >
                    <div className="px-5 py-3.5 border-b border-[#EFE8DC] flex items-center justify-between bg-[#FAF6F0]/60">
                      <h2 className="text-base font-semibold text-[#1C2420]">{group.category}</h2>
                      <span className="font-mono text-xs tabular-nums text-[#74807A]">
                        {doneInCat}/{group.list.length} packed
                      </span>
                    </div>
                    <ul className="divide-y divide-[#EFE8DC]">
                      {group.list.map((item) => (
                        <li
                          key={item.id}
                          className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF6F0]/50 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => onToggleItem(item.id)}
                            className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                          >
                            {item.packed ? (
                              <CheckSquare className="w-4 h-4 text-[#1F4E3D] shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-[#9B9182] shrink-0" />
                            )}
                            <span
                              className={`text-sm truncate ${
                                item.packed ? 'line-through text-[#74807A]' : 'text-[#1C2420]'
                              }`}
                            >
                              {item.name}
                            </span>
                            {item.essential && (
                              <span className="text-[11px] font-medium text-[#C46243] shrink-0">
                                · Essential
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono text-xs tabular-nums text-[#74807A]">
                              ×{item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="p-1 text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Reusable Packing Templates */}
        <aside className="xl:col-span-4 space-y-5">
          <div className="bg-white border border-[#E3DACB] rounded-xl p-5 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-[#1C2420]">Reusable Templates</h2>
              <p className="text-xs text-[#74807A] mt-0.5">
                Apply a template to merge items into {trip.title} without duplicating existing
                entries.
              </p>
            </div>

            <div className="divide-y divide-[#EFE8DC] border-t border-[#EFE8DC]">
              {templates.map((tpl) => (
                <div key={tpl.id} className="py-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-medium text-[#1C2420]">{tpl.name}</h3>
                      <p className="text-xs text-[#74807A] mt-0.5">{tpl.description}</p>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#7D6D8F] shrink-0">
                      {tpl.items.length} items
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onApplyTemplate(trip.id, tpl);
                        setNotice(`Applied template "${tpl.name}" to this trip.`);
                      }}
                      className="font-medium text-[#1F4E3D] hover:underline cursor-pointer"
                    >
                      Apply to trip
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      className="text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveCurrentAsTemplate}
            className="bg-white border border-[#E3DACB] rounded-xl p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <BookmarkPlus className="w-4 h-4 text-[#1F4E3D]" />
              <h3 className="text-sm font-semibold text-[#1C2420]">
                Save Current List as Template
              </h3>
            </div>
            <input
              type="text"
              required
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Template name (e.g., Autumn Japan)"
              className="w-full px-3 py-2 text-xs border border-[#DFD5C5] rounded-lg"
            />
            <input
              type="text"
              value={templateDesc}
              onChange={(e) => setTemplateDesc(e.target.value)}
              placeholder="Short description..."
              className="w-full px-3 py-2 text-xs border border-[#DFD5C5] rounded-lg"
            />
            <button
              type="submit"
              disabled={items.length === 0}
              className="w-full py-2 text-xs font-medium bg-[#F2EBE0] hover:bg-[#E7DEC9] disabled:opacity-50 text-[#1C2420] rounded-lg transition-colors cursor-pointer"
            >
              Save {items.length} Items as Reusable Template
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}
// PackingListView: primary logic & state handlers [part 2/3]
// PackingListView: edge cases, helpers & integration [part 3/3]
