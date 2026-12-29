'use client';

import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Segmented from '@/components/admin/ui/Segmented';
import { useAdminRole } from '@/hooks/useAdminRole';
import PatchesTab from './PatchesTab';
import PlayersTab from './PlayersTab';
import SizesTab from './SizesTab';
import { STYLES_VIEWS } from './types';
import { useEstilosManager } from './useEstilosManager';

export default function StylesScreen() {
    const { isSuperAdmin } = useAdminRole();
    const manager = useEstilosManager();
    const { activeTab, patchDeleteTarget, sizeDeleteTarget, playerDeleteTarget } = manager;

    return (
        <div className="space-y-4">
            <Segmented label="Extras" options={STYLES_VIEWS} value={activeTab} onChange={(view) => manager.setActiveTab(view)} />
            {activeTab === 'parches' && <PatchesTab manager={manager} isSuperAdmin={isSuperAdmin} />}
            {activeTab === 'tallas' && <SizesTab manager={manager} isSuperAdmin={isSuperAdmin} />}
            {activeTab === 'dorsales' && <PlayersTab manager={manager} isSuperAdmin={isSuperAdmin} />}

            <ConfirmDialog
                open={patchDeleteTarget !== null}
                title="¿Borrar el parche?"
                message="Se quita de todos los productos que lo tengan. Si ya hay pedidos con él, solo se oculta."
                confirmLabel="Borrar"
                danger
                onConfirm={() => patchDeleteTarget && manager.handleDeletePatch(patchDeleteTarget)}
                onCancel={() => manager.setPatchDeleteTarget(null)}
            />
            <ConfirmDialog
                open={sizeDeleteTarget !== null}
                title="¿Borrar la talla?"
                message="Si algún producto la usa, solo se oculta. Si no, se borra."
                confirmLabel="Borrar"
                danger
                onConfirm={() => sizeDeleteTarget && manager.handleDeleteSize(sizeDeleteTarget)}
                onCancel={() => manager.setSizeDeleteTarget(null)}
            />
            <ConfirmDialog
                open={playerDeleteTarget !== null}
                title="¿Ocultar al jugador?"
                message="Deja de salir en la tienda. Lo podés volver a mostrar desde esta lista."
                confirmLabel="Ocultar"
                danger
                onConfirm={() => playerDeleteTarget && manager.handleDeletePlayer(playerDeleteTarget)}
                onCancel={() => manager.setPlayerDeleteTarget(null)}
            />
        </div>
    );
}
