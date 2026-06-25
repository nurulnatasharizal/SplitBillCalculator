// Adds custom Jest matchers like toBeInTheDocument() for component tests.
import '@testing-library/jest-dom';

// jsdom doesn't implement matchMedia; the motion library and our reduced-motion
// checks expect it to exist.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});
