import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { formatRM } from '../lib/calc';
import { colorFor, avatarFor } from '../lib/cosmetics';
import { useCountUp } from '../hooks/useCountUp';
import type { Bill } from '../hooks/useBill';

/** A money value that rolls up when it changes. */
export function AnimatedRM({ value }: { value: number }) {
  const animated = useCountUp(value);
  return <span>{formatRM(animated)}</span>;
}

/** A single digit that slides vertically to its target (odometer wheel). */
function RollDigit({ d }: { d: number }) {
  return (
    <span
      className="relative inline-block overflow-hidden align-bottom"
      style={{ height: '1em', width: '0.62em' }}
    >
      <motion.span
        className="absolute inset-x-0 top-0 flex flex-col items-center leading-none"
        animate={{ y: `${-d}em` }}
        transition={{ type: 'spring', stiffness: 170, damping: 22 }}
      >
        {Array.from({ length: 10 }, (_, n) => (
          <span key={n} style={{ height: '1em', lineHeight: 1 }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

/** Money rendered as rolling odometer digits, e.g. "RM 108.98". */
export function RollingMoney({ value }: { value: number }) {
  const str = value.toFixed(2);
  return (
    <span className="inline-flex items-end leading-none tabular-nums">
      <span className="mr-1 leading-none">RM</span>
      {str.split('').map((ch, i) =>
        /\d/.test(ch) ? (
          <RollDigit key={i} d={Number(ch)} />
        ) : (
          <span key={i} className="inline-block align-bottom leading-none">
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

// ── Crew chips (scrollable list of people) ───────────────────────────────────
export function CrewChips({ bill }: { bill: Bill }) {
  const { people, removePerson } = bill;
  return (
    <ul className="flex flex-wrap content-start gap-2">
      <AnimatePresence mode="popLayout">
        {people.map((p, i) => (
          <motion.li
            key={p.id}
            layout
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className={`brutal on-bright flex items-center gap-2 rounded-full ${colorFor(i)} py-1.5 pl-3 pr-1.5 font-bold`}
          >
            <span aria-hidden>{avatarFor(i)}</span>
            {p.name}
            <button
              type="button"
              onClick={() => removePerson(p.id)}
              aria-label={`Remove ${p.name}`}
              className="brutal-press grid h-6 w-6 place-items-center rounded-full border-2 border-ink bg-surface text-xs font-black hover:bg-ink hover:text-on-ink"
            >
              ✕
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
      {people.length === 0 && (
        <li className="font-medium text-ink/50">No one yet — add your crew below 👇</li>
      )}
    </ul>
  );
}

// ── Add-person form ──────────────────────────────────────────────────────────
export function AddPersonForm({ bill }: { bill: Bill }) {
  const { personName, setPersonName, addPerson } = bill;
  return (
    <form onSubmit={addPerson} className="flex gap-2">
      <div className="flex-1">
        <label htmlFor="person-name" className="sr-only">
          Add a person's name
        </label>
        <input
          id="person-name"
          type="text"
          value={personName}
          onChange={(e) => setPersonName(e.target.value)}
          placeholder="Add someone… e.g. Siti"
          className="brutal w-full rounded-2xl bg-surface px-4 py-2.5 font-medium placeholder:text-ink/40 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        className="brutal brutal-press on-bright rounded-2xl bg-lime px-5 py-2.5 font-extrabold"
      >
        + Add
      </button>
    </form>
  );
}

// ── Charge toggles (does this place add service charge / SST?) ───────────────
function CheckBox({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid h-5 w-5 place-items-center rounded-md border-2 border-ink text-xs ${
        on ? 'bg-ink text-on-ink' : 'bg-surface'
      }`}
    >
      {on ? '✓' : ''}
    </span>
  );
}

export function ChargeToggles({ bill }: { bill: Bill }) {
  const { charges, toggleCharge, setServiceChargePercent } = bill;
  const pct = Math.round((charges.serviceChargeRate ?? 0.1) * 1000) / 10;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={charges.serviceCharge}
        onClick={() => toggleCharge('serviceCharge')}
        className={`brutal brutal-press flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold ${
          charges.serviceCharge ? 'bg-lime on-bright' : 'bg-surface text-ink/50'
        }`}
      >
        <CheckBox on={charges.serviceCharge} />
        Service charge
      </button>

      {charges.serviceCharge && (
        <label className="brutal flex items-center gap-1 rounded-2xl bg-surface px-3 py-2 text-sm font-bold">
          <input
            type="number"
            min="0"
            step="0.5"
            inputMode="decimal"
            value={pct}
            onChange={(e) => setServiceChargePercent(parseFloat(e.target.value))}
            aria-label="Service charge percent"
            className="w-12 bg-transparent text-right font-mono focus:outline-none"
          />
          %
        </label>
      )}

      <button
        type="button"
        role="switch"
        aria-checked={charges.sst}
        onClick={() => toggleCharge('sst')}
        className={`brutal brutal-press flex items-center gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold ${
          charges.sst ? 'bg-lime on-bright' : 'bg-surface text-ink/50'
        }`}
      >
        <CheckBox on={charges.sst} />
        SST <span className="opacity-60">6%</span>
      </button>
    </div>
  );
}

// ── Payer selector — "split separately" or pick one person from a dropdown ───
export function PayerSelector({ bill }: { bill: Bill }) {
  const { people, payerId, setPayerId } = bill;
  const onePaid = payerId !== null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <PayerChip
        active={!onePaid}
        onClick={() => setPayerId(null)}
        activeClass="bg-ink text-on-ink"
      >
        🧮 Split separately
      </PayerChip>
      <PayerChip
        active={onePaid}
        onClick={() => setPayerId(payerId ?? people[0]?.id ?? null)}
        activeClass="bg-ink text-on-ink"
      >
        💳 One person paid
      </PayerChip>

      {onePaid && <PayerDropdown bill={bill} />}

      {people.length === 0 && (
        <p className="text-sm font-medium text-ink/50">Add people first ☝️</p>
      )}
    </div>
  );
}

// Custom on-brand dropdown (the native <select> popup can't be styled).
function PayerDropdown({ bill }: { bill: Bill }) {
  const { people, payerId, setPayerId } = bill;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selectedIdx = people.findIndex((p) => p.id === payerId);
  const selected = people[selectedIdx];

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!selected) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="brutal brutal-press flex items-center gap-2 rounded-full bg-surface py-1.5 pl-3 pr-2.5 text-sm font-bold"
      >
        <span aria-hidden className="text-base">
          {avatarFor(selectedIdx)}
        </span>
        {selected.name}
        <motion.span aria-hidden animate={{ rotate: open ? 180 : 0 }} className="text-[10px]">
          ▼
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Who paid the bill"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="brutal absolute left-0 top-full z-50 mt-2 max-h-60 w-48 origin-top overflow-auto rounded-2xl bg-surface p-1"
          >
            {people.map((p, i) => {
              const active = p.id === payerId;
              return (
                <li key={p.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => {
                      setPayerId(p.id);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold transition-colors ${
                      active ? 'bg-ink text-on-ink' : 'hover:bg-ink/10'
                    }`}
                  >
                    <span aria-hidden className="text-base">
                      {avatarFor(i)}
                    </span>
                    <span className="flex-1 truncate">{p.name}</span>
                    {active && <span aria-hidden>✓</span>}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function PayerChip({
  active,
  onClick,
  activeClass = '',
  bright = false,
  children,
}: {
  active: boolean;
  onClick: () => void;
  activeClass?: string;
  bright?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`brutal brutal-press rounded-full px-3 py-1.5 text-sm font-bold ${
        active ? `${activeClass}${bright ? ' on-bright' : ''}` : 'bg-surface text-ink/50'
      }`}
    >
      {children}
    </button>
  );
}

// ── Item editor (add-item form) ──────────────────────────────────────────────
export function ItemEditor({ bill }: { bill: Bill }) {
  const {
    people,
    itemName,
    setItemName,
    itemPrice,
    setItemPrice,
    itemSharers,
    toggleSharer,
    addItem,
    canAddItem,
  } = bill;

  return (
    <form onSubmit={addItem} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
        <div>
          <label htmlFor="item-name" className="mb-1 block text-sm font-bold">
            Item
          </label>
          <input
            id="item-name"
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Roti Canai"
            className="brutal w-full rounded-2xl bg-surface px-4 py-2.5 font-medium placeholder:text-ink/40 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="item-price" className="mb-1 block text-sm font-bold">
            Price (RM)
          </label>
          <input
            id="item-price"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={itemPrice}
            onChange={(e) => setItemPrice(e.target.value)}
            placeholder="0.00"
            className="brutal w-full rounded-2xl bg-surface px-4 py-2.5 text-right font-mono font-bold placeholder:text-ink/40 focus:outline-none"
          />
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 text-sm font-bold">Who's in on this?</legend>
        <div className="flex flex-wrap gap-2">
          {people.map((p, i) => {
            const active = itemSharers.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSharer(p.id)}
                className={`brutal brutal-press rounded-full px-3 py-1.5 text-sm font-bold transition-colors ${
                  active ? `${colorFor(i)} on-bright` : 'bg-surface text-ink/50'
                }`}
              >
                <span aria-hidden className="mr-1">
                  {avatarFor(i)}
                </span>
                {p.name}
              </button>
            );
          })}
          {people.length === 0 && (
            <p className="text-sm font-medium text-ink/50">Add people first ☝️</p>
          )}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={!canAddItem}
        className="brutal brutal-press on-bright rounded-2xl bg-lime px-5 py-3 font-extrabold disabled:cursor-not-allowed disabled:opacity-40"
      >
        + Add item
      </button>
    </form>
  );
}

// ── Item list ────────────────────────────────────────────────────────────────
export function ItemList({ bill }: { bill: Bill }) {
  const { items, people, personIndex, removeItem } = bill;
  return (
    <ul className="flex flex-col gap-2">
      <AnimatePresence mode="popLayout">
        {items.map((it) => (
          <motion.li
            key={it.id}
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            className="brutal flex items-center gap-3 rounded-2xl bg-paper px-4 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{it.name}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {it.sharedBy.map((pid) => {
                  const idx = personIndex(pid);
                  if (idx === -1) return null;
                  return (
                    <span
                      key={pid}
                      className={`on-bright rounded-full ${colorFor(idx)} border border-ink px-1.5 text-xs font-bold`}
                    >
                      {avatarFor(idx)} {people[idx].name}
                    </span>
                  );
                })}
              </div>
            </div>
            <span className="font-mono font-bold">{formatRM(it.price)}</span>
            <button
              type="button"
              onClick={() => removeItem(it.id)}
              aria-label={`Remove ${it.name}`}
              className="brutal-press grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-surface text-xs font-black hover:bg-coral hover:text-white"
            >
              ✕
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
      {items.length === 0 && (
        <li className="rounded-2xl border-2 border-dashed border-ink/30 py-8 text-center font-medium text-ink/50">
          No items yet — add the first round 🍢
        </li>
      )}
    </ul>
  );
}

// ── Mode toggle (by item / evenly) ───────────────────────────────────────────
export function ModeToggle({ bill }: { bill: Bill }) {
  const { mode, setMode } = bill;
  return (
    <div
      role="group"
      aria-label="Choose how to split"
      className="brutal grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1"
    >
      {(
        [
          ['items', '🍽️ By item'],
          ['even', '🤝 Evenly'],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => setMode(value)}
          className={`rounded-xl px-3 py-2 text-sm font-extrabold transition-colors ${
            mode === value ? 'bg-ink text-on-ink' : 'text-ink/60 hover:text-ink'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

