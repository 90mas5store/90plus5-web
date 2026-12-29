'use client';

import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { LeagueFormModal } from './LeagueFormModal';
import LeaguesList from './LeaguesList';
import { useLeaguesManager } from './useLeaguesManager';

export default function LeaguesScreen() {
    const manager = useLeaguesManager();
    const { deleteTarget } = manager;
    const openForm = (item: typeof manager.editingLeague) => {
        manager.setEditingLeague(item);
        manager.setIsModalOpen(true);
    };

    return (
        <>
            <LeaguesList
                leagues={manager.leagues}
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
                <LeagueFormModal
                    onClose={() => {
                        manager.setIsModalOpen(false);
                        manager.setEditingLeague(null);
                    }}
                    editingLeague={manager.editingLeague}
                    formData={manager.formData}
                    setFormData={manager.setFormData}
                    categories={manager.categories}
                    saving={manager.saving}
                    onNameChange={manager.handleNameChange}
                    onSave={manager.handleSave}
                />
            )}
            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="¿Mover la liga a la papelera?"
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
