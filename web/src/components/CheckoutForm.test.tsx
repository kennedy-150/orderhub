import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { CheckoutForm } from './CheckoutForm';

const pay = () => screen.getByRole('button', { name: /pay/i });

describe('CheckoutForm (Formik + shared checkoutSchema)', () => {
  it('shows clear errors when submitted empty', async () => {
    const onSubmit = vi.fn();
    render(<CheckoutForm subtotalKobo={100000} onSubmit={onSubmit} />);
    await userEvent.click(pay());
    expect(await screen.findByText('Full name is required')).toBeInTheDocument();
    expect(screen.getByText('Phone number is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Delivery address is required')).toBeInTheDocument();
    expect(screen.getByText('Choose a delivery zone')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects an invalid phone and a bad email', async () => {
    render(<CheckoutForm subtotalKobo={100000} onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Phone number'), '12345');
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(pay());
    expect(await screen.findByText(/valid Nigerian phone number/i)).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone number')).toHaveAttribute('aria-invalid', 'true');
  });

  it('updates the total when a delivery zone is chosen and drops the fee for pickup', async () => {
    render(<CheckoutForm subtotalKobo={100000} onSubmit={vi.fn()} />);
    expect(screen.getByTestId('order-total')).toHaveTextContent('₦1,075.00');
    await userEvent.selectOptions(screen.getByLabelText('Delivery zone'), 'LAGOS_ISLAND');
    expect(screen.getByTestId('order-total')).toHaveTextContent('₦3,075.00');
    await userEvent.click(screen.getByRole('radio', { name: /store pickup/i }));
    expect(screen.getByTestId('order-total')).toHaveTextContent('₦1,075.00');
    expect(screen.queryByLabelText('Delivery address')).not.toBeInTheDocument();
  });

  it('submits parsed, trimmed values when valid', async () => {
    const onSubmit = vi.fn();
    render(<CheckoutForm subtotalKobo={100000} onSubmit={onSubmit} initialValues={{ customerName: 'Ada Obi', email: ' ada@example.com ' }} />);
    await userEvent.type(screen.getByLabelText('Phone number'), '08031234567');
    await userEvent.selectOptions(screen.getByLabelText('Delivery zone'), 'LAGOS_MAINLAND');
    await userEvent.type(screen.getByLabelText('Delivery address'), '12 Allen Avenue, Ikeja');
    await userEvent.click(pay());
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual({
      customerName: 'Ada Obi',
      email: 'ada@example.com',
      phone: '08031234567',
      deliveryMethod: 'DELIVERY',
      deliveryZone: 'LAGOS_MAINLAND',
      address: '12 Allen Avenue, Ikeja',
    });
  });
});
