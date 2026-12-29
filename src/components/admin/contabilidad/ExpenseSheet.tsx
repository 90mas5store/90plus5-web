'use client';

import { useState } from 'react';
import { deleteExpenseAction, saveExpenseAction } from '@/app/admin/accounting-actions';
import { INPUT, PRIMARY } from '@/components/admin/surfaces';
import Field from '@/components/admin/ui/Field';
import MoneyInput from '@/components/admin/ui/MoneyInput';
import Sheet from '@/components/admin/ui/Sheet';
import { ADD_BUTTON } from '@/components/admin/ui/styles';
import useToastMessage from '@/hooks/useToastMessage';
import type { Expense } from '@/lib/accounting/types';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/config/accounting';

interface ExpenseSheetProps {
    /** Sin gasto, anota uno nuevo. */
    expense?: Expense;
    today: string;
    onSaved: () => void;
    onClose: () => void;
}

const CONTROL = `${INPUT} min-h-11 !text-base sm:!text-sm [color-scheme:dark] [&>option]:bg-[#0a0c10]`;

export default function ExpenseSheet({ expense, today, onSaved, onClose }: ExpenseSheetProps) {
    const toast = useToastMessage();
    const [amount, setAmount] = useState(expense?.amount ?? 0);
    const [category, setCategory] = useState(expense?.category ?? EXPENSE_CATEGORIES[0].value);
    const [spentOn, setSpentOn] = useState(expense?.spent_on ?? today);
    const [note, setNote] = useState(expense?.note ?? '');
    const [busy, setBusy] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const run = async (action: () => ReturnType<typeof saveExpenseAction>, done: string) => {
        setBusy(true);
        try {
            const result = await action();
            if (result.success === false) return toast.error(result.error);
            toast.success(done);
            onSaved();
            onClose();
        } catch {
            toast.error('No hay conexión. Volvé a intentar.');
        } finally {
            setBusy(false);
        }
    };
    const save = () =>
        run(() => saveExpenseAction({ id: expense?.id ?? null, amount, category: category as ExpenseCategory, spent_on: spentOn, note }), expense ? 'Gasto corregido' : 'Gasto anotado');

    const footer = confirming ? (
        <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={`${ADD_BUTTON} flex-1`}>
                No, dejarlo
            </button>
            <button
                type="button"
                disabled={busy}
                onClick={() => run(() => deleteExpenseAction(expense.id), 'Gasto borrado')}
                className={`${ADD_BUTTON} flex-1 !text-rose-400`}
            >
                Sí, borrar
            </button>
        </div>
    ) : (
        <div className="flex gap-2">
            {expense && (
                <button type="button" disabled={busy} onClick={() => setConfirming(true)} className={ADD_BUTTON}>
                    Borrar
                </button>
            )}
            <button type="submit" form="expense" disabled={busy || amount <= 0 || !spentOn} aria-busy={busy} className={`${PRIMARY} min-h-11 flex-1`}>
                {expense ? 'Guardar' : 'Anotar'}
            </button>
        </div>
    );

    return (
        <Sheet title={expense ? 'Corregir gasto' : 'Anotar un gasto'} onClose={onClose} footer={footer}>
            <form
                id="expense"
                onSubmit={(event) => {
                    event.preventDefault();
                    if (!busy && amount > 0) save();
                }}
                className="grid min-h-0 grid-cols-2 gap-3 overflow-y-auto px-5 py-2"
            >
                <Field label="Cuánto">{(id) => <MoneyInput id={id} value={amount} onChange={setAmount} />}</Field>
                <Field label="Cuándo">
                    {(id) => <input id={id} type="date" max={today} value={spentOn} onChange={(event) => setSpentOn(event.target.value)} className={`${CONTROL} !px-2.5`} />}
                </Field>
                <Field label="En qué" className="col-span-2">
                    {(id) => (
                        <select id={id} value={category} onChange={(event) => setCategory(event.target.value)} className={CONTROL}>
                            {EXPENSE_CATEGORIES.map(({ value, label }) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    )}
                </Field>
                <Field label="Nota (opcional)" className="col-span-2">
                    {(id) => <input id={id} type="text" maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ej: anuncios de la semana" className={CONTROL} />}
                </Field>
            </form>
        </Sheet>
    );
}
