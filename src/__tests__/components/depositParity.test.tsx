import { expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import OrderSummarySidebar from '@/components/checkout/OrderSummarySidebar';
import PurchaseTerms from '@/components/product/purchase/PurchaseTerms';
import { INITIAL_ORDER_POLICY, quoteOrder } from '@/lib/config/orderPolicy';
import { formatPrice } from '@/lib/products/price';

vi.mock('@/components/ProductImage', () => ({ default: () => null }));

it('la ficha y el checkout piden el mismo anticipo que se cobra', () => {
    const { deposit, total } = quoteOrder({ subtotal: 1000, shipping: 140 }, INITIAL_ORDER_POLICY);
    const amount = `L ${formatPrice(deposit)}`;

    const ficha = render(<PurchaseTerms price={1000} isPersonalized={false} />);
    expect(ficha.container).toHaveTextContent(amount);

    const checkout = render(
        <OrderSummarySidebar
            items={[]} total={1000} shippingCost={140} discountState={null} couponField={null}
            isPaymentStep metodoPago="transferencia" aceptoTerminos setAceptoTerminos={() => {}}
            isSubmitting={false} handleSubmit={() => {}} paymentType="deposit" paymentMethods={[]}
        />,
    );
    const text = checkout.container.textContent?.replace(/\.00/g, '').replace(/L\.? ?/g, 'L ');
    expect(text).toContain(amount);
    expect(text).toContain(formatPrice(total));
});
