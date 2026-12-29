'use client';

import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { BrandFormModal } from './BrandFormModal';
import BrandsList from './BrandsList';
import { useBrandsManager } from './useBrandsManager';

export default function BrandsScreen() {
    const manager = useBrandsManager();
    const { deleteTarget } = manager;
    const openForm = (item: typeof manager.editingBrand) => {
        manager.setEditingBrand(item);
        manager.setIsModalOpen(true);
    };

    return (
        <>
            <BrandsList
                brands={manager.brands}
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
                <BrandFormModal
                    onClose={() => {
                        manager.setIsModalOpen(false);
                        manager.setEditingBrand(null);
                    }}
                    editingBrand={manager.editingBrand}
                    formData={manager.formData}
                    setFormData={manager.setFormData}
                    saving={manager.saving}
                    onNameChange={manager.handleNameChange}
                    onSave={manager.handleSave}
                />
            )}
            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="¿Mover la marca a la papelera?"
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
