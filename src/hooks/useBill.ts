import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  splitItemized,
  splitEvenly,
  type Item,
  type Person,
  type PersonShare,
} from '../lib/calc';

export type ChargeKey = 'serviceCharge' | 'sst';

export type Mode = 'items' | 'even';

type Charges = { serviceCharge: boolean; sst: boolean; serviceChargeRate: number };
const DEFAULT_CHARGES: Charges = { serviceCharge: true, sst: true, serviceChargeRate: 0.1 };

const STORAGE_KEY = 'splitzy-bill-v1';

interface Snapshot {
  people: Person[];
  items: Item[];
  mode: Mode;
  payerId: string | null;
  charges: Charges;
}

/** Read a saved bill from localStorage (returns null on first visit or bad data). */
function loadSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Snapshot) : null;
  } catch {
    return null;
  }
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

// A small, realistic group so the app feels alive on first load.
// (The wizard scales fine to far bigger groups — add as many as you like.)
const SEED_PEOPLE: Person[] = [
  { id: 'p1', name: 'You' },
  { id: 'p2', name: 'Aiman' },
  { id: 'p3', name: 'Mei' },
  { id: 'p4', name: 'Raj' },
  { id: 'p5', name: 'Siti' },
];
const SEED_ITEMS: Item[] = [
  { id: 'i1', name: 'Nasi Lemak Ayam', price: 14.9, sharedBy: ['p1'] },
  { id: 'i2', name: 'Cheese Naan (sharing)', price: 18, sharedBy: ['p1', 'p2', 'p3', 'p4', 'p5'] },
  { id: 'i3', name: 'Teh Tarik x4', price: 14, sharedBy: ['p2', 'p5'] },
  { id: 'i4', name: 'Mango Smoothie', price: 12.5, sharedBy: ['p3'] },
  { id: 'i5', name: 'Satay Platter (20)', price: 24, sharedBy: ['p1', 'p4', 'p5'] },
  { id: 'i6', name: 'Roti Canai x4', price: 6, sharedBy: ['p2', 'p4'] },
];

/**
 * All bill state + math + mutations in one place, so every layout variant is
 * purely presentational and shares identical behaviour.
 */
export function useBill() {
  // Restore the last bill (if any) so a refresh doesn't lose your work.
  const [saved] = useState(loadSnapshot);
  const [people, setPeople] = useState<Person[]>(saved?.people ?? SEED_PEOPLE);
  const [items, setItems] = useState<Item[]>(saved?.items ?? SEED_ITEMS);
  const [mode, setMode] = useState<Mode>(saved?.mode ?? 'items');
  // null = "split separately"; otherwise the id of the person who fronted the whole bill.
  const [payerId, setPayerId] = useState<string | null>(saved?.payerId ?? null);
  // Which charges this venue applies — both on by default, service charge 10%.
  const [charges, setCharges] = useState<Charges>(saved?.charges ?? DEFAULT_CHARGES);

  const toggleCharge = (key: ChargeKey) =>
    setCharges((prev) => ({ ...prev, [key]: !prev[key] }));

  /** Set the service charge rate from a percent value, e.g. 12.5 → 0.125. */
  const setServiceChargePercent = (percent: number) =>
    setCharges((prev) => ({
      ...prev,
      serviceChargeRate: Number.isFinite(percent) && percent >= 0 ? percent / 100 : 0,
    }));

  const [personName, setPersonName] = useState('');
  const [itemName, setItemName] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [itemSharers, setItemSharers] = useState<string[]>([]);

  // Persist the bill on every change.
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ people, items, mode, payerId, charges }),
      );
    } catch {
      /* storage unavailable / quota exceeded — fine to ignore */
    }
  }, [people, items, mode, payerId, charges]);

  const summary = useMemo(
    () => splitItemized(items, people, charges),
    [items, people, charges],
  );
  const evenShares = useMemo(
    () => splitEvenly(summary.total, people.length),
    [summary.total, people.length],
  );

  const perPerson: PersonShare[] =
    mode === 'items'
      ? summary.perPerson
      : people.map((p, i) => ({
          personId: p.id,
          name: p.name,
          subtotal: 0,
          serviceCharge: 0,
          sst: 0,
          total: evenShares[i] ?? 0,
        }));

  function addPerson(e: FormEvent) {
    e.preventDefault();
    const name = personName.trim();
    if (!name) return;
    setPeople((prev) => [...prev, { id: newId(), name }]);
    setPersonName('');
  }

  function removePerson(id: string) {
    setPeople((prev) => prev.filter((p) => p.id !== id));
    setItems((prev) =>
      prev.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((pid) => pid !== id) })),
    );
    setItemSharers((prev) => prev.filter((pid) => pid !== id));
    setPayerId((prev) => (prev === id ? null : prev));
  }

  function toggleSharer(id: string) {
    setItemSharers((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );
  }

  function addItem(e: FormEvent) {
    e.preventDefault();
    const name = itemName.trim();
    const price = parseFloat(itemPrice);
    if (!name || !Number.isFinite(price) || price <= 0 || itemSharers.length === 0) return;
    setItems((prev) => [...prev, { id: newId(), name, price, sharedBy: [...itemSharers] }]);
    setItemName('');
    setItemPrice('');
    setItemSharers([]);
  }

  function removeItem(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  /** Wipe everything back to an empty bill (for a fresh start). */
  function reset() {
    setPeople([]);
    setItems([]);
    setMode('items');
    setPayerId(null);
    setCharges(DEFAULT_CHARGES);
    setPersonName('');
    setItemName('');
    setItemPrice('');
    setItemSharers([]);
  }

  const personIndex = (id: string) => people.findIndex((p) => p.id === id);
  const canAddItem =
    itemName.trim() !== '' && parseFloat(itemPrice) > 0 && itemSharers.length > 0;

  return {
    people,
    items,
    mode,
    setMode,
    payerId,
    setPayerId,
    charges,
    toggleCharge,
    setServiceChargePercent,
    personName,
    setPersonName,
    addPerson,
    removePerson,
    itemName,
    setItemName,
    itemPrice,
    setItemPrice,
    itemSharers,
    toggleSharer,
    addItem,
    canAddItem,
    removeItem,
    reset,
    summary,
    perPerson,
    personIndex,
  };
}

export type Bill = ReturnType<typeof useBill>;
