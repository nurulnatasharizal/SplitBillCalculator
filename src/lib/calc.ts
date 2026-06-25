/**
 * Pure bill-splitting math. No React, no DOM — just functions in, numbers out.
 *
 * Malaysian restaurant bill order-of-operations:
 *   1. subtotal        = sum of item prices
 *   2. service charge  = 10% of subtotal
 *   3. SST             = 6% of (subtotal + service charge)   ← tax stacks on the service charge
 *   4. grand total     = subtotal + service charge + SST
 *
 * Keeping all of this in pure functions makes it trivial to unit-test (see calc.test.ts).
 */

export const SERVICE_CHARGE_RATE = 0.1; // 10%
export const SST_RATE = 0.06; // 6%

export interface Person {
  id: string;
  name: string;
}

export interface Item {
  id: string;
  name: string;
  /** Price in Ringgit, e.g. 12.9 means RM 12.90 */
  price: number;
  /** ids of the people who shared this item */
  sharedBy: string[];
}

/** What a single person owes, broken down. */
export interface PersonShare {
  personId: string;
  name: string;
  subtotal: number;
  serviceCharge: number;
  sst: number;
  /** Final amount this person pays. The sum of these across everyone equals the bill total exactly. */
  total: number;
}

export interface BillSummary {
  subtotal: number;
  serviceCharge: number;
  sst: number;
  total: number;
  perPerson: PersonShare[];
}

/** Which charges this venue applies. Some charge both, some one, some neither. */
export interface ChargeOptions {
  serviceCharge: boolean;
  sst: boolean;
  /** Service charge rate as a fraction (e.g. 0.10 = 10%). Defaults to 10%. */
  serviceChargeRate?: number;
}

export const DEFAULT_CHARGES: ChargeOptions = {
  serviceCharge: true,
  sst: true,
  serviceChargeRate: SERVICE_CHARGE_RATE,
};

// ── Money helpers ──────────────────────────────────────────────────────────
// We compute in cents (integers) wherever exactness matters, to dodge floating
// point errors like 0.1 + 0.2 !== 0.3.

/** Round a Ringgit amount to the nearest sen (2 dp). */
export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

// ── Bill-level tax math ──────────────────────────────────────────────────────

export function calcSubtotal(items: Item[]): number {
  return roundMoney(items.reduce((sum, item) => sum + item.price, 0));
}

export function calcServiceCharge(
  subtotal: number,
  rate: number = SERVICE_CHARGE_RATE,
): number {
  return roundMoney(subtotal * rate);
}

/** SST is charged on subtotal PLUS the service charge — not on subtotal alone. */
export function calcSST(subtotal: number, serviceCharge: number): number {
  return roundMoney((subtotal + serviceCharge) * SST_RATE);
}

export function calcGrandTotal(subtotal: number): number {
  const serviceCharge = calcServiceCharge(subtotal);
  const sst = calcSST(subtotal, serviceCharge);
  return roundMoney(subtotal + serviceCharge + sst);
}

// ── Splitting ────────────────────────────────────────────────────────────────

/**
 * Split a total evenly across N people, in cents, so the parts sum EXACTLY to
 * the total. Leftover sen are handed out one-by-one to the earliest people.
 * e.g. RM 100 / 3 → [33.34, 33.33, 33.33]
 */
export function splitEvenly(total: number, numPeople: number): number[] {
  if (numPeople <= 0) return [];
  const totalCents = toCents(total);
  const base = Math.floor(totalCents / numPeople);
  const remainder = totalCents - base * numPeople;
  return Array.from({ length: numPeople }, (_, i) =>
    fromCents(base + (i < remainder ? 1 : 0)),
  );
}

/**
 * Distribute `totalCents` across buckets proportionally to `weights`, returning
 * integer cents that sum EXACTLY to totalCents (largest-remainder method).
 * If all weights are zero, falls back to an even split.
 */
function allocateByWeight(totalCents: number, weights: number[]): number[] {
  const n = weights.length;
  if (n === 0) return [];
  const weightSum = weights.reduce((a, b) => a + b, 0);

  if (weightSum <= 0) {
    const base = Math.floor(totalCents / n);
    const rem = totalCents - base * n;
    return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
  }

  const exact = weights.map((w) => (w / weightSum) * totalCents);
  const floors = exact.map(Math.floor);
  const allocated = floors.reduce((a, b) => a + b, 0);
  let remainder = totalCents - allocated;

  // Hand the leftover cents to the largest fractional parts first.
  const order = exact
    .map((value, i) => ({ i, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac);

  const result = [...floors];
  for (let k = 0; remainder > 0; k++, remainder--) {
    result[order[k % n].i] += 1;
  }
  return result;
}

/**
 * Itemized split: each person pays for their share of the items they ordered
 * (an item split between K people costs each of them price/K), plus their
 * proportional slice of the service charge and SST.
 *
 * Per-person totals are reconciled so they sum to the bill total to the sen.
 */
export function splitItemized(
  items: Item[],
  people: Person[],
  charges: ChargeOptions = DEFAULT_CHARGES,
): BillSummary {
  const subtotal = calcSubtotal(items);
  const rate = charges.serviceChargeRate ?? SERVICE_CHARGE_RATE;
  // SST stacks on top of the service charge; if service charge is off, SST is on subtotal only.
  const serviceCharge = charges.serviceCharge ? calcServiceCharge(subtotal, rate) : 0;
  const sst = charges.sst ? calcSST(subtotal, serviceCharge) : 0;
  const total = roundMoney(subtotal + serviceCharge + sst);

  // Raw (un-rounded) subtotal each person is responsible for.
  const rawSubtotal = new Map<string, number>(people.map((p) => [p.id, 0]));
  for (const item of items) {
    const shares = item.sharedBy.length;
    if (shares === 0) continue;
    const portion = item.price / shares;
    for (const pid of item.sharedBy) {
      rawSubtotal.set(pid, (rawSubtotal.get(pid) ?? 0) + portion);
    }
  }

  // Weight the bill total by each person's pre-tax share, then reconcile cents.
  const weights = people.map((p) => rawSubtotal.get(p.id) ?? 0);
  const totalCentsPerPerson = allocateByWeight(toCents(total), weights);

  const perPerson: PersonShare[] = people.map((person, i) => {
    const ps = rawSubtotal.get(person.id) ?? 0;
    const pService = charges.serviceCharge ? ps * rate : 0;
    const pSST = charges.sst ? (ps + pService) * SST_RATE : 0;
    return {
      personId: person.id,
      name: person.name,
      subtotal: roundMoney(ps),
      serviceCharge: roundMoney(pService),
      sst: roundMoney(pSST),
      total: fromCents(totalCentsPerPerson[i]),
    };
  });

  return { subtotal, serviceCharge, sst, total, perPerson };
}

/** Format a number as Malaysian Ringgit, e.g. 12.5 → "RM 12.50". */
export function formatRM(amount: number): string {
  return `RM ${amount.toFixed(2)}`;
}
