'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { INITIAL_ORDER_POLICY, type OrderPolicy } from '@/lib/config/orderPolicy';

const OrderPolicyContext = createContext<OrderPolicy>(INITIAL_ORDER_POLICY);

/** El layout raíz lee las reglas del admin y las comparte con los componentes de cliente. */
export function OrderPolicyProvider({ policy, children }: { policy: OrderPolicy; children: ReactNode }) {
    return <OrderPolicyContext.Provider value={policy}>{children}</OrderPolicyContext.Provider>;
}

export const useOrderPolicy = () => useContext(OrderPolicyContext);
