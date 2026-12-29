import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import useToastMessage from "@/hooks/useToastMessage";
import { usePublishChanges } from "@/hooks/usePublishChanges";
import { findShoeCategory, SIZE_PRESETS, type SizePreset } from "./sizePresets";
import { Patch, Size, Team, Player, League, Category, StylesView, EMPTY_PATCH, EMPTY_PLAYER, EMPTY_SIZE } from "./types";
import { saveErrorMessage } from '@/lib/admin/saveError';

export function useEstilosManager() {
    const supabaseRef = useRef(createClient());
    const supabase = supabaseRef.current;
    const toast = useToastMessage();

    const [activeTab, setActiveTab] = useState<StylesView>("parches");

    /** Tallas, parches y dorsales salen en el HTML de cada ficha: hay que regenerarlas al cambiarlos. */
    const publishChanges = usePublishChanges();

    // ── Parches ──────────────────────────────────────────
    const [patches, setPatches] = useState<Patch[]>([]);
    const [patchesLoading, setPatchesLoading] = useState(true);
    const [patchSaving, setPatchSaving] = useState(false);
    const [editingPatch, setEditingPatch] = useState<Patch | null>(null);
    const [patchOpen, setPatchOpen] = useState(false);
    const [patchForm, setPatchForm] = useState(EMPTY_PATCH);
    const [patchDeleteTarget, setPatchDeleteTarget] = useState<string | null>(null);
    const [leagues, setLeagues] = useState<League[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    // ── Tallas ────────────────────────────────────────────
    const [sizes, setSizes] = useState<Size[]>([]);
    const [sizesLoading, setSizesLoading] = useState(true);
    const [sizeSaving, setSizeSaving] = useState(false);
    const [editingSize, setEditingSize] = useState<Size | null>(null);
    const [sizeOpen, setSizeOpen] = useState(false);
    const [sizeForm, setSizeForm] = useState(EMPTY_SIZE);
    const [sizeDeleteTarget, setSizeDeleteTarget] = useState<string | null>(null);

    // ── Dorsales ─────────────────────────────────────────
    const [teams, setTeams] = useState<Team[]>([]);
    const [selectedTeamId, setSelectedTeamId] = useState("");
    const [players, setPlayers] = useState<Player[]>([]);
    const [playersLoading, setPlayersLoading] = useState(false);
    const [playerDeleteTarget, setPlayerDeleteTarget] = useState<string | null>(null);
    const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
    const [playerOpen, setPlayerOpen] = useState(false);
    const [playerForm, setPlayerForm] = useState(EMPTY_PLAYER);
    const [savingPlayer, setSavingPlayer] = useState(false);

    // ── Carga inicial ─────────────────────────────────────
    const fetchPatches = useCallback(async () => {
        setPatchesLoading(true);
        const { data, error } = await supabase
            .from("patches")
            .select("*")
            .order("name");
        if (error) toast.error("No se pudieron cargar los parches");
        else setPatches(data || []);
        setPatchesLoading(false);
    }, [supabase, toast]);

    const fetchLeagues = useCallback(async () => {
        const { data } = await supabase
            .from("leagues")
            .select("id, name")
            .order("name");
        setLeagues(data || []);
    }, [supabase]);

    const fetchCategories = useCallback(async () => {
        const { data } = await supabase
            .from("categories")
            .select("id, name")
            .is("deleted_at", null)
            .order("name");
        setCategories(data || []);
    }, [supabase]);

    const fetchSizes = useCallback(async () => {
        setSizesLoading(true);
        const { data, error } = await supabase
            .from("sizes")
            .select("*")
            .order("sort_order", { ascending: true, nullsFirst: false });
        if (error) toast.error("No se pudieron cargar las tallas");
        else setSizes(data || []);
        setSizesLoading(false);
    }, [supabase, toast]);

    const fetchTeams = useCallback(async () => {
        const { data } = await supabase
            .from("teams")
            .select("id, name")
            .order("name");
        setTeams(data || []);
    }, [supabase]);

    useEffect(() => {
        fetchPatches();
        fetchLeagues();
        fetchCategories();
        fetchSizes();
        fetchTeams();
    }, [fetchPatches, fetchLeagues, fetchCategories, fetchSizes, fetchTeams]);

    // Jugadores al cambiar equipo
    useEffect(() => {
        if (!selectedTeamId) {
            setPlayers([]);
            return;
        }
        setPlayersLoading(true);
        supabase
            .from("players")
            .select("*")
            .eq("team_id", selectedTeamId)
            .order("number", { ascending: true })
            .then(({ data }) => {
                setPlayers(data || []);
                setPlayersLoading(false);
            });
    }, [selectedTeamId, supabase]);

    // ── Patches CRUD ──────────────────────────────────────
    const openEditPatch = (p: Patch) => {
        setEditingPatch(p);
        setPatchForm({
            name: p.name,
            competition_id: p.competition_id || "",
            category_id: p.category_id || "",
            active: p.active,
        });
        setPatchOpen(true);
    };

    const openNewPatch = () => {
        setEditingPatch(null);
        setPatchForm(EMPTY_PATCH);
        setPatchOpen(true);
    };

    const handleSavePatch = async () => {
        if (!patchForm.name.trim()) {
            toast.error("El nombre es obligatorio");
            return;
        }
        setPatchSaving(true);
        try {
            const payload = {
                name: patchForm.name.trim(),
                active: patchForm.active,
                competition_id: patchForm.competition_id || null,
                category_id: patchForm.category_id || null,
            };
            if (editingPatch) {
                const { error } = await supabase
                    .from("patches")
                    .update(payload)
                    .eq("id", editingPatch.id);
                if (error) throw error;
                toast.success("Parche actualizado");
            } else {
                const { error } = await supabase
                    .from("patches")
                    .insert(payload);
                if (error) throw error;
                toast.success("Parche creado");
            }
            setPatchOpen(false);
            fetchPatches();
            publishChanges();
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setPatchSaving(false);
        }
    };

    const handleDeletePatch = async (id: string) => {
        try {
            await supabase.from("product_patches").delete().eq("patch_id", id);
            const { error } = await supabase.from("patches").delete().eq("id", id);
            if (error) {
                // FK violation (23503 o 409 Conflict) → en uso en order_items, desactivar en lugar de romper integridad
                if (
                    error.code === "23503" ||
                    (error as any).status === 409 ||
                    error.message?.toLowerCase().includes("foreign key") ||
                    error.message?.toLowerCase().includes("violates foreign key constraint")
                ) {
                    const { error: updateError } = await supabase
                        .from("patches")
                        .update({ active: false })
                        .eq("id", id);
                    if (updateError) throw updateError;
                    toast.success("Parche oculto: hay pedidos que lo usan");
                } else {
                    throw error;
                }
            } else {
                toast.success("Parche eliminado");
            }
            fetchPatches();
            publishChanges();
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setPatchDeleteTarget(null);
        }
    };

    // ── Sizes CRUD ────────────────────────────────────────
    const openEditSize = (s: Size) => {
        setEditingSize(s);
        setSizeForm({
            label: s.label,
            sort_order: s.sort_order?.toString() ?? "",
            category_id: s.category_id || "",
            gender: s.gender || "",
            active: s.active,
            additional_cost: s.additional_cost?.toString() ?? "",
        });
        setSizeOpen(true);
    };

    const openNewSize = () => {
        setEditingSize(null);
        setSizeForm(EMPTY_SIZE);
        setSizeOpen(true);
    };

    const handleSaveSize = async () => {
        const trimmedLabel = sizeForm.label.trim();
        if (!trimmedLabel) {
            toast.error("La etiqueta es obligatoria");
            return;
        }

        // 🛡️ Detección preventiva de duplicados por etiqueta
        if (!editingSize) {
            const isDuplicate = sizes.some(
                (s) =>
                    s.active &&
                    s.label.trim().toLowerCase() === trimmedLabel.toLowerCase()
            );
            if (isDuplicate) {
                toast.error(`La talla ${trimmedLabel} ya existe`);
                return;
            }
        }

        setSizeSaving(true);
        try {
            const payload = {
                label: trimmedLabel,
                sort_order: sizeForm.sort_order !== "" ? parseInt(sizeForm.sort_order) : null,
                category_id: sizeForm.category_id || null,
                gender: sizeForm.gender || null,
                active: sizeForm.active,
                additional_cost: sizeForm.additional_cost !== "" ? parseFloat(sizeForm.additional_cost) : 0,
            };
            if (editingSize) {
                const { error } = await supabase
                    .from("sizes")
                    .update(payload)
                    .eq("id", editingSize.id);
                if (error) throw error;
                toast.success("Talla actualizada");
            } else {
                const { error } = await supabase
                    .from("sizes")
                    .insert(payload);
                if (error) throw error;
                toast.success("Talla creada");
            }
            setSizeOpen(false);
            fetchSizes();
            publishChanges();
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setSizeSaving(false);
        }
    };

    /** Crea o reactiva las tallas que falten de una escala, sin duplicar. */
    const handleGeneratePreset = async (preset: SizePreset) => {
        setSizeSaving(true);
        try {
            const isShoePreset = preset.startsWith("shoes");
            const targetCatId = (isShoePreset && findShoeCategory(categories)?.id) || null;
            let createdCount = 0;

            for (const item of SIZE_PRESETS[preset].sizes) {
                // Verificar si ya existe con esa etiqueta
                const existing = sizes.find(
                    (s) => s.label.trim().toLowerCase() === item.label.toLowerCase()
                );

                if (existing) {
                    // Si existe pero está inactiva o con campos desactualizados
                    if (!existing.active || (isShoePreset && existing.category_id !== targetCatId)) {
                        await supabase
                            .from('sizes')
                            .update({
                                active: true,
                                gender: item.gender,
                                category_id: targetCatId,
                                additional_cost: item.additional_cost,
                                sort_order: item.sort_order,
                            })
                            .eq('id', existing.id);
                        createdCount++;
                    }
                } else {
                    // Si no existe, la creamos
                    const { error } = await supabase.from('sizes').insert({
                        label: item.label,
                        sort_order: item.sort_order,
                        additional_cost: item.additional_cost,
                        gender: item.gender,
                        category_id: targetCatId,
                        active: true,
                    });
                    if (error) console.error('Error insertando talla de preset:', error);
                    else createdCount++;
                }
            }

            toast.success(
                createdCount > 0
                    ? `Se agregaron ${createdCount} tallas`
                    : 'Esas tallas ya estaban completas'
            );
            fetchSizes();
            publishChanges();
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setSizeSaving(false);
        }
    };

    /** Une las tallas repetidas: los productos pasan a la que queda y la otra se oculta. */
    const handleCleanupDuplicates = async () => {
        setSizeSaving(true);
        try {
            const seen = new Map<string, Size>();
            const toDeactivate: { duplicateId: string; canonicalId: string }[] = [];

            // Identificar duplicados redundantes
            for (const s of sizes) {
                if (!s.active) continue;
                const labelNorm = s.label.trim().toLowerCase();
                // Normalizar género: si es adult clothing (XS-4XL), 'man' y 'null/universal' son equivalentes
                const isAdultStandard = ['xs', 's', 'm', 'l', 'xl', '2xl', '3xl', '4xl'].includes(labelNorm);
                const genderKey =
                    isAdultStandard && (s.gender === 'man' || !s.gender)
                        ? 'adult_unisex'
                        : s.gender || 'universal';
                const key = `${labelNorm}_${genderKey}`;

                if (seen.has(key)) {
                    const canonical = seen.get(key)!;
                    // Preferir el universal (sin category_id) como canónico
                    if (s.category_id === null && canonical.category_id !== null) {
                        toDeactivate.push({ duplicateId: canonical.id, canonicalId: s.id });
                        seen.set(key, s);
                    } else {
                        toDeactivate.push({ duplicateId: s.id, canonicalId: canonical.id });
                    }
                } else {
                    seen.set(key, s);
                }
            }

            if (toDeactivate.length === 0) {
                toast.info('No hay tallas repetidas');
                return;
            }

            for (const pair of toDeactivate) {
                // Re-apuntar variant_sizes si existen al canónico
                await supabase
                    .from('variant_sizes')
                    .update({ size_id: pair.canonicalId })
                    .eq('size_id', pair.duplicateId);

                // Desactivar el duplicado
                await supabase.from('sizes').update({ active: false }).eq('id', pair.duplicateId);
            }

            toast.success(`Se unieron ${toDeactivate.length} tallas repetidas`);
            fetchSizes();
            publishChanges();
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setSizeSaving(false);
        }
    };

    const handleDeleteSize = async (id: string) => {
        try {
            const { error } = await supabase.from("sizes").delete().eq("id", id);
            if (error) {
                // FK violation (23503) → en uso, desactivar en lugar de eliminar
                if (error.code === "23503") {
                    const { error: updateError } = await supabase
                        .from("sizes")
                        .update({ active: false })
                        .eq("id", id);
                    if (updateError) throw updateError;
                    toast.success("Talla oculta: hay productos que la usan");
                } else {
                    throw error;
                }
            } else {
                toast.success("Talla eliminada");
            }
            fetchSizes();
            publishChanges();
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setSizeDeleteTarget(null);
        }
    };

    // ── Players CRUD ──────────────────────────────────────
    const handleDeletePlayer = async (id: string) => {
        try {
            const { error } = await supabase
                .from("players")
                .update({ active: false })
                .eq("id", id);
            if (error) throw error;
            setPlayers(prev => prev.map(p => p.id === id ? { ...p, active: false } : p));
            publishChanges();
            toast.success("Jugador oculto");
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setPlayerDeleteTarget(null);
        }
    };

    const handleRestorePlayer = async (id: string) => {
        try {
            const { error } = await supabase
                .from("players")
                .update({ active: true })
                .eq("id", id);
            if (error) throw error;
            setPlayers(prev => prev.map(p => p.id === id ? { ...p, active: true } : p));
            publishChanges();
            toast.success("Jugador restaurado");
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        }
    };

    const openPlayer = (player: Player | null) => {
        setEditingPlayer(player);
        setPlayerForm(player ? { name: player.name, number: String(player.number) } : EMPTY_PLAYER);
        setPlayerOpen(true);
    };

    const handleSavePlayer = async () => {
        const name = playerForm.name.trim();
        const number = parseInt(playerForm.number);
        if (!name || Number.isNaN(number) || !selectedTeamId) return;
        if (players.some((p) => p.active && p.number === number && p.id !== editingPlayer?.id)) {
            toast.error(`Ya hay un jugador con el dorsal ${number}`);
            return;
        }
        setSavingPlayer(true);
        try {
            const query = editingPlayer
                ? supabase.from("players").update({ name, number }).eq("id", editingPlayer.id)
                : supabase.from("players").insert({ name, number, team_id: selectedTeamId, active: true });
            const { data, error } = await query.select().single();
            if (error) throw error;
            setPlayers((prev) => [...prev.filter((p) => p.id !== data.id), data].sort((a, b) => a.number - b.number));
            setPlayerOpen(false);
            publishChanges();
            toast.success(editingPlayer ? "Jugador actualizado" : "Jugador agregado");
        } catch (err: unknown) {
            toast.error(saveErrorMessage(err));
        } finally {
            setSavingPlayer(false);
        }
    };

    return {
        activeTab,
        setActiveTab,

        // Parches
        patches,
        patchesLoading,
        patchSaving,
        editingPatch,
        patchOpen,
        setPatchOpen,
        patchForm,
        setPatchForm,
        patchDeleteTarget,
        setPatchDeleteTarget,
        leagues,
        categories,
        openEditPatch,
        openNewPatch,
        handleSavePatch,
        handleDeletePatch,

        // Tallas
        sizes,
        sizesLoading,
        sizeSaving,
        editingSize,
        sizeOpen,
        setSizeOpen,
        sizeForm,
        setSizeForm,
        sizeDeleteTarget,
        setSizeDeleteTarget,
        openEditSize,
        openNewSize,
        handleSaveSize,
        handleDeleteSize,
        handleGeneratePreset,
        handleCleanupDuplicates,

        // Dorsales
        teams,
        selectedTeamId,
        setSelectedTeamId,
        players,
        playersLoading,
        playerDeleteTarget,
        setPlayerDeleteTarget,
        editingPlayer,
        playerOpen,
        setPlayerOpen,
        playerForm,
        setPlayerForm,
        savingPlayer,
        openPlayer,
        handleSavePlayer,
        handleDeletePlayer,
        handleRestorePlayer,
    };
}
export type EstilosManager = ReturnType<typeof useEstilosManager>;
