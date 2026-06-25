import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CrewChips,
  AddPersonForm,
  ItemEditor,
  ItemList,
  ModeToggle,
  ChargeToggles,
  PayerSelector,
} from '../components/parts';
import { Receipt } from '../components/Receipt';
import type { Bill } from '../hooks/useBill';

const STEPS = ['Crew', 'Items', 'Split'] as const;

/**
 * Layout B — a guided wizard. One section per screen, so it never overwhelms,
 * even with a big group. A progress bar shows where you are. The page scrolls
 * naturally when a step's content is tall.
 */
export default function WizardLayout({ bill }: { bill: Bill }) {
  const [step, setStep] = useState(0);

  return (
    <div className="mx-auto w-full max-w-xl">
      {/* Progress */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(i)}
              aria-current={step === i ? 'step' : undefined}
              className={`brutal brutal-press flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-extrabold ${
                step === i
                  ? 'bg-coral text-white on-bright'
                  : step > i
                    ? 'bg-lime on-bright'
                    : 'bg-surface text-ink/50'
              }`}
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-ink/10 text-xs">
                {step > i ? '✓' : i + 1}
              </span>
              {label}
            </button>
            {i < STEPS.length - 1 && <span className="text-ink/40">→</span>}
          </div>
        ))}
      </div>

      <section className="brutal-lg min-h-[460px] rounded-3xl bg-surface p-5 sm:p-7">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          >
            {step === 0 && (
              <>
                <p className="mb-1 font-mono text-sm font-bold text-ink/50">STEP 1 OF 3</p>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="text-2xl font-extrabold">The crew</h2>
                  <span className="brutal rounded-full bg-paper px-2.5 py-0.5 text-sm font-bold">
                    {bill.people.length}
                  </span>
                  <button
                    type="button"
                    onClick={bill.reset}
                    className="ml-auto text-sm font-bold text-ink/50 underline-offset-2 hover:text-coral hover:underline"
                  >
                    ↺ Start fresh
                  </button>
                </div>
                <CrewChips bill={bill} />
                <div className="mt-4">
                  <AddPersonForm bill={bill} />
                </div>

                <div className="my-5 border-t-2 border-dashed border-ink/15" />

                <p className="mb-2 text-sm font-bold">Does this place charge… 🧾</p>
                <ChargeToggles bill={bill} />

                <p className="mb-2 mt-5 text-sm font-bold">Who paid the bill? 💳</p>
                <PayerSelector bill={bill} />
              </>
            )}

            {step === 1 && (
              <>
                <p className="mb-1 font-mono text-sm font-bold text-ink/50">STEP 2 OF 3</p>
                <h2 className="mb-4 text-2xl font-extrabold">What did we order? 🍽️</h2>
                <div className="mb-5">
                  <ItemEditor bill={bill} />
                </div>
                <ItemList bill={bill} />
              </>
            )}

            {step === 2 && (
              <>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <p className="font-mono text-sm font-bold text-ink/50">STEP 3 OF 3</p>
                  <ModeToggle bill={bill} />
                </div>
                <Receipt bill={bill} />
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Nav */}
      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="brutal brutal-press rounded-2xl bg-surface px-5 py-3 font-extrabold disabled:cursor-not-allowed disabled:opacity-30"
        >
          ← Back
        </button>
        <button
          type="button"
          onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
          disabled={step === STEPS.length - 1}
          className="brutal brutal-press on-bright rounded-2xl bg-coral px-6 py-3 font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
