import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuantityPicker } from './QuantityPicker';

function Harness({ max = 3, start = 1 }: { max?: number; start?: number }) {
  const [qty, setQty] = useState(start);
  return <QuantityPicker value={qty} onChange={setQty} max={max} />;
}

describe('QuantityPicker', () => {
  it('never goes below 1', async () => {
    render(<Harness />);
    const decrease = screen.getByRole('button', { name: /decrease/i });
    expect(decrease).toBeDisabled();
    await userEvent.click(decrease);
    expect(screen.getByRole('status', { name: 'Quantity' })).toHaveTextContent('1');
  });

  it('never goes above the stock', async () => {
    render(<Harness max={2} />);
    const increase = screen.getByRole('button', { name: /increase/i });
    await userEvent.click(increase);
    await userEvent.click(increase);
    expect(screen.getByRole('status', { name: 'Quantity' })).toHaveTextContent('2');
    expect(increase).toBeDisabled();
  });

  it('is keyboard operable', async () => {
    render(<Harness start={2} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('status', { name: 'Quantity' })).toHaveTextContent('1');
  });
});
