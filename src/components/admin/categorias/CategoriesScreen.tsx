'use client';

import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { CategoryFormModal } from './CategoryFormModal';
import CategoriesList from './CategoriesList';
import { useCategoriesManager } from './useCategoriesManager';

export default function CategoriesScreen() {
    const manager = useCategoriesManager();
    const { deleteTarget } = manager;
    const openForm = (item: typeof manager.editingCategory) => {
        manager.setEditingCategory(item);
        manager.setIsModalOpen(true);
    };

    return (
        <>
            <CategoriesList
                categories={manager.categories}
                totalCount={manager.totalCount}
                loading={manager.loading}
                search={manager.search}
                onSearch={manager.setSearch}
                page={manager.page}
                totalPages={manager.totalPages}
                onPageChange={manager.setPage}
                isSuperAdmin={manager.isSuperAdmin}
                onNew={() => openForm(null)}
                onEdit={openForm}
                onDelete={manager.setDeleteTarget}
            />
            {manager.isModalOpen && (
                <CategoryFormModal
                    onClose={() => {
                        manager.setIsModalOpen(false);
                        manager.setEditingCategory(null);
                    }}
                    editingCategory={manager.editingCategory}
                    formData={manager.formData}
                    setFormData={manager.setFormData}
                    saving={manager.saving}
                    onNameChange={manager.handleNameChange}
                    onSave={manager.handleSave}
                />
            )}
            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="¿Mover la categoría a la papelera?"
                message="La podés recuperar desde Configuración, en Papelera."
                confirmLabel="Mover a la papelera"
                danger
                onConfirm={() => {
                    if (deleteTarget) manager.executeDelete(deleteTarget);
                    manager.setDeleteTarget(null);
                }}
                onCancel={() => manager.setDeleteTarget(null)}
            />
        </>
    );
}
