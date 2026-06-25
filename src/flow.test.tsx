import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useBill } from './hooks/useBill';
import WizardLayout from './layouts/WizardLayout';

// The receipt pulls in canvas/image libraries that don't run in jsdom — stub them.
jest.mock('canvas-confetti', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('html-to-image', () => ({ toBlob: jest.fn() }));

// Tiny harness: wires the real useBill hook into the wizard, like the app does.
function Harness() {
  const bill = useBill();
  return <WizardLayout bill={bill} />;
}

describe('Splitzy crew step (component/integration)', () => {
  beforeEach(() => localStorage.clear());

  it('adds a new person to the crew', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByPlaceholderText(/add someone/i), 'Zara');
    await user.click(screen.getByRole('button', { name: '+ Add' }));

    expect(await screen.findByText('Zara')).toBeInTheDocument();
  });

  it('"Start fresh" clears everyone out', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    // The seed starts with people; clearing should show the empty state.
    await user.click(screen.getByRole('button', { name: /start fresh/i }));

    expect(await screen.findByText(/no one yet/i)).toBeInTheDocument();
  });
});
