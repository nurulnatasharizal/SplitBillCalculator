import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useBill } from './hooks/useBill';
import WizardLayout from './layouts/WizardLayout';

export default function App() {
  const bill = useBill();
  const [started, setStarted] = useState(false);

  return (
    <div className="relative z-10 mx-auto min-h-screen max-w-6xl px-4 pb-20 sm:px-6">
      <AnimatePresence mode="wait">
        {!started ? (
          // ── Landing: the full hero, dissolves upward when you start ──
          <motion.section
            key="landing"
            exit={{ opacity: 0, y: -90, filter: 'blur(6px)' }}
            transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
            className="flex min-h-screen flex-col items-center justify-center text-center"
          >
            <motion.span
              initial={{ opacity: 0, y: -10, rotate: -3 }}
              animate={{ opacity: 1, y: 0, rotate: -3 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="brutal inline-block rounded-full bg-surface px-4 py-1.5 text-sm font-bold tracking-wide"
            >
              🇲🇾 service charge + SST, sorted
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 140, damping: 12, delay: 0.05 }}
              className="mt-5 text-6xl font-extrabold leading-[0.95] tracking-tight sm:text-8xl"
            >
              Split<span className="text-coral">zy</span> 🧾
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="mx-auto mt-4 max-w-md text-lg font-medium text-ink/70"
            >
              Drop in the squad, log what everyone ate, and let the math do the
              awkward part. ✌️
            </motion.p>

            <motion.button
              type="button"
              onClick={() => setStarted(true)}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, type: 'spring', stiffness: 160 }}
              whileTap={{ scale: 0.96 }}
              className="brutal brutal-press mt-9 rounded-2xl bg-coral px-8 py-4 text-lg font-extrabold text-white"
            >
              Let’s split the bill →
            </motion.button>
          </motion.section>
        ) : (
          // ── The app: just the steps ──
          <motion.div
            key="app"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.05 }}
            className="pt-6"
          >
            <button
              type="button"
              onClick={() => setStarted(false)}
              title="Back to start"
              className="mx-auto mb-6 block text-xl font-extrabold tracking-tight transition-opacity hover:opacity-70"
            >
              Split<span className="text-coral">zy</span> 🧾
            </button>

            <WizardLayout bill={bill} />

            <footer className="mt-14 text-center text-sm font-medium text-ink/50">
              Built with React + TypeScript + Tailwind · math unit-tested with Jest
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
