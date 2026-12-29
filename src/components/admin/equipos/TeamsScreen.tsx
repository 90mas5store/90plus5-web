'use client';

import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { TeamFormModal } from './TeamFormModal';
import { TeamMatchdayModal } from './TeamMatchdayModal';
import TeamsList from './TeamsList';
import { useTeamsManager } from './useTeamsManager';

export default function TeamsScreen() {
    const manager = useTeamsManager();
    const { brands, teamBrandsMap, deleteTarget, matchdayModalTeam } = manager;
    const openForm = (team: typeof manager.editingTeam) => {
        manager.setEditingTeam(team);
        manager.setIsModalOpen(true);
    };

    return (
        <>
            <TeamsList
                teams={manager.teams}
                brandOf={(teamId) => brands.find(({ id }) => id === teamBrandsMap[teamId])?.name}
                totalCount={manager.totalCount}
                loading={manager.loading}
                search={manager.search}
                onSearch={manager.setSearch}
                filter={manager.activeTab}
                onFilter={manager.setActiveTab}
                page={manager.page}
                totalPages={manager.totalPages}
                onPageChange={manager.setPage}
                isSuperAdmin={manager.isSuperAdmin}
                onNew={() => openForm(null)}
                onEdit={openForm}
                onDelete={manager.setDeleteTarget}
                onMatchday={manager.openMatchdayModal}
            />
            {manager.isModalOpen && (
                <TeamFormModal
                    onClose={() => {
                        manager.setIsModalOpen(false);
                        manager.setEditingTeam(null);
                    }}
                    editingTeam={manager.editingTeam}
                    formData={manager.formData}
                    setFormData={manager.setFormData}
                    leagues={manager.leagues}
                    brands={brands}
                    saving={manager.saving}
                    onSave={manager.handleSave}
                />
            )}
            {matchdayModalTeam && (
                <TeamMatchdayModal
                    team={matchdayModalTeam}
                    onClose={() => manager.setMatchdayModalTeam(null)}
                    matchdayConfig={manager.matchdayConfig}
                    setMatchdayConfig={manager.setMatchdayConfig}
                    allTeamsList={manager.allTeamsList}
                    saving={manager.saving}
                    onSave={manager.handleSaveMatchdayConfig}
                />
            )}
            <ConfirmDialog
                open={Boolean(deleteTarget)}
                title="¿Mover el equipo a la papelera?"
                message="Lo podés recuperar desde Configuración, en Papelera."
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
