import { render, screen } from '@testing-library/react';
import { OrderProgress } from './OrderProgress';
import { StatusBadge } from './StatusBadge';

describe('OrderProgress', () => {
  it('reports the current step to assistive tech', () => {
    render(<OrderProgress status="PREPARING" />);
    const bar = screen.getByRole('progressbar', { name: 'Order progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuetext', 'Preparing');
    expect(screen.getByText('Preparing').closest('li')).toHaveAttribute('aria-current', 'step');
  });

  it('shows a cancelled message instead of the progress bar', () => {
    render(<OrderProgress status="CANCELLED" />);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByText(/was cancelled/i)).toBeInTheDocument();
  });

  it('StatusBadge shows a human label', () => {
    render(<StatusBadge status="OUT_FOR_DELIVERY" />);
    expect(screen.getByText('Out for delivery')).toBeInTheDocument();
  });
});
