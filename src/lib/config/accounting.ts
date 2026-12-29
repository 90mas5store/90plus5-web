import { z } from 'zod';

/** Reglas de Contabilidad. Módulo puro: sirve en servidor y navegador. */

/** En qué se va el dinero, aparte de las camisas y las entregas. */
export const EXPENSE_CATEGORIES = [
    { value: 'publicidad', label: 'Publicidad' },
    { value: 'empaque', label: 'Empaque' },
    { value: 'servicios', label: 'Servicios y programas' },
    { value: 'comisiones', label: 'Comisiones del banco' },
    { value: 'otros', label: 'Otros' },
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]['value'];
const CATEGORY_VALUES = EXPENSE_CATEGORIES.map((category) => category.value) as [ExpenseCategory, ...ExpenseCategory[]];

export const expenseCategoryLabel = (value: string) =>
    EXPENSE_CATEGORIES.find((category) => category.value === value)?.label ?? 'Otros';

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida');

export const expenseSchema = z.object({
    id: z.string().uuid().nullable(),
    spent_on: dateKey,
    category: z.enum(CATEGORY_VALUES),
    amount: z.number().positive('Escribí cuánto gastaste').max(99_999.99),
    note: z.string().trim().max(200),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;

/** Se guarda en admin_settings, que solo leen los administradores. */
export const DELIVERY_COSTS_KEY = 'delivery_costs';

const money = z.number().min(0).max(10_000);
const deliveryRateSchema = z.object({
    /** Primer día en que vale. */
    from: dateKey,
    /** Lo que cuesta un pedido al que se le cobró envío. */
    charged: money,
    /** Lo que cuesta una entrega que no se le cobró al cliente. */
    free: money,
});
export const deliveryCostsSchema = z.array(deliveryRateSchema).min(1).max(200);
export type DeliveryRate = z.infer<typeof deliveryRateSchema>;

export const FIRST_DAY = '2000-01-01';

/** Mientras el admin no guarde los suyos. */
export const INITIAL_DELIVERY_COSTS: DeliveryRate[] = [{ from: FIRST_DAY, charged: 120, free: 0 }];
