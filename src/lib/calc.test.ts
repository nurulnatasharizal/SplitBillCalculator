import {
  calcServiceCharge,
  calcSST,
  calcGrandTotal,
  splitEvenly,
  splitItemized,
  SERVICE_CHARGE_RATE,
  SST_RATE,
  type Item,
  type Person,
} from './calc';

// Helper: sum a list of money values, rounded to avoid float dust in assertions.
const sum = (xs: number[]) =>
  Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;

describe('tax order-of-operations', () => {
  it('charges 10% service on the subtotal', () => {
    expect(calcServiceCharge(100)).toBe(10);
  });

  it('charges 6% SST on (subtotal + service charge), NOT on subtotal alone', () => {
    const subtotal = 100;
    const service = calcServiceCharge(subtotal); // 10
    // SST is on 110, so 6.60 — not 6.00 (which would be 6% of subtotal only).
    expect(calcSST(subtotal, service)).toBe(6.6);
    expect(calcSST(subtotal, service)).not.toBe(subtotal * SST_RATE);
  });

  it('produces the right grand total: 100 → 116.60', () => {
    expect(calcGrandTotal(100)).toBe(116.6);
  });

  it('uses the documented rates', () => {
    expect(SERVICE_CHARGE_RATE).toBe(0.1);
    expect(SST_RATE).toBe(0.06);
  });
});

describe('splitEvenly', () => {
  it('splits a clean amount with no remainder', () => {
    expect(splitEvenly(90, 3)).toEqual([30, 30, 30]);
  });

  it('distributes leftover sen so the parts sum exactly to the total', () => {
    const parts = splitEvenly(100, 3);
    expect(parts).toEqual([33.34, 33.33, 33.33]);
    expect(sum(parts)).toBe(100);
  });

  it('handles awkward amounts without losing or inventing a sen', () => {
    const parts = splitEvenly(0.1, 3); // 10 sen across 3 people
    expect(parts).toEqual([0.04, 0.03, 0.03]);
    expect(sum(parts)).toBe(0.1);
  });

  it('returns an empty array for zero people', () => {
    expect(splitEvenly(50, 0)).toEqual([]);
  });
});

describe('splitItemized', () => {
  const alice: Person = { id: 'a', name: 'Alice' };
  const bob: Person = { id: 'b', name: 'Bob' };

  it('charges each person only for what they ordered', () => {
    const items: Item[] = [
      { id: '1', name: 'Nasi Lemak', price: 12, sharedBy: ['a'] },
      { id: '2', name: 'Teh Tarik', price: 3, sharedBy: ['b'] },
    ];
    const result = splitItemized(items, [alice, bob]);

    expect(result.subtotal).toBe(15);
    const a = result.perPerson.find((p) => p.personId === 'a')!;
    const b = result.perPerson.find((p) => p.personId === 'b')!;
    expect(a.subtotal).toBe(12);
    expect(b.subtotal).toBe(3);
  });

  it('splits a shared item evenly between its sharers', () => {
    const items: Item[] = [
      { id: '1', name: 'Pizza', price: 30, sharedBy: ['a', 'b'] },
    ];
    const result = splitItemized(items, [alice, bob]);
    const a = result.perPerson.find((p) => p.personId === 'a')!;
    const b = result.perPerson.find((p) => p.personId === 'b')!;
    expect(a.subtotal).toBe(15);
    expect(b.subtotal).toBe(15);
  });

  it('applies the full tax stack to the bill total', () => {
    const items: Item[] = [
      { id: '1', name: 'Set A', price: 100, sharedBy: ['a'] },
    ];
    const result = splitItemized(items, [alice]);
    expect(result.subtotal).toBe(100);
    expect(result.serviceCharge).toBe(10);
    expect(result.sst).toBe(6.6);
    expect(result.total).toBe(116.6);
  });
});

describe('charge toggles — venues vary', () => {
  const alice: Person = { id: 'a', name: 'Alice' };
  const items: Item[] = [{ id: '1', name: 'Set', price: 100, sharedBy: ['a'] }];

  it('applies neither charge when both are off (subtotal == total)', () => {
    const r = splitItemized(items, [alice], { serviceCharge: false, sst: false });
    expect(r.serviceCharge).toBe(0);
    expect(r.sst).toBe(0);
    expect(r.total).toBe(100);
  });

  it('service charge only', () => {
    const r = splitItemized(items, [alice], { serviceCharge: true, sst: false });
    expect(r.serviceCharge).toBe(10);
    expect(r.sst).toBe(0);
    expect(r.total).toBe(110);
  });

  it('SST only — charged on the subtotal alone when there is no service charge', () => {
    const r = splitItemized(items, [alice], { serviceCharge: false, sst: true });
    expect(r.serviceCharge).toBe(0);
    expect(r.sst).toBe(6); // 6% of 100, not 110
    expect(r.total).toBe(106);
  });

  it('both charges still stack correctly', () => {
    const r = splitItemized(items, [alice], { serviceCharge: true, sst: true });
    expect(r.total).toBe(116.6);
  });

  it('honours a custom service charge rate (e.g. 15%)', () => {
    const r = splitItemized(items, [alice], {
      serviceCharge: true,
      sst: true,
      serviceChargeRate: 0.15,
    });
    expect(r.serviceCharge).toBe(15);
    expect(r.sst).toBe(6.9); // 6% of (100 + 15)
    expect(r.total).toBe(121.9);
  });
});

describe('rounding — per-person amounts always reconcile to the bill total', () => {
  it('never loses or gains a sen when totals are split three ways', () => {
    const people: Person[] = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
      { id: 'c', name: 'C' },
    ];
    // A price that does not divide evenly by 3, then taxed — a classic rounding trap.
    const items: Item[] = [
      { id: '1', name: 'Shared Platter', price: 10, sharedBy: ['a', 'b', 'c'] },
    ];
    const result = splitItemized(items, people);

    const paid = sum(result.perPerson.map((p) => p.total));
    expect(paid).toBe(result.total); // the cents match the bill, exactly
  });

  it('reconciles across many awkward shared items', () => {
    const people: Person[] = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
      { id: 'c', name: 'C' },
      { id: 'd', name: 'D' },
    ];
    const items: Item[] = [
      { id: '1', name: 'Item 1', price: 7.77, sharedBy: ['a', 'b', 'c'] },
      { id: '2', name: 'Item 2', price: 13.33, sharedBy: ['b', 'd'] },
      { id: '3', name: 'Item 3', price: 9.99, sharedBy: ['a', 'b', 'c', 'd'] },
      { id: '4', name: 'Item 4', price: 4.5, sharedBy: ['c'] },
    ];
    const result = splitItemized(items, people);

    const paid = sum(result.perPerson.map((p) => p.total));
    expect(paid).toBe(result.total);
  });
});
