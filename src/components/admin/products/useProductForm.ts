'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import useToastMessage from '@/hooks/useToastMessage';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { ADMIN_ROUTES, editProductPath } from '@/lib/config/routes';
import {
    adaptNewDraft,
    chooseTeam,
    cloneAsNewColor,
    isShoeDraft,
    newVariant,
    restoreTeam,
    startDraft,
    suggestModelGroup,
    toggleId,
    toggleLeague,
} from '@/lib/products/editor/draftChanges';
import { draftFingerprint, EMPTY_DRAFT, findDraftProblem, type ProductDraft } from '@/lib/products/editor/productDraft';
import { sizeOptionsFor } from '@/lib/products/editor/sizeOptions';
import type { AdminProductFormData, AdminVariant, CatalogItem, DraftImage } from '@/types/adminProduct';
import { deleteProductById, fetchProductCatalogs, fetchProductForEdit, fetchTeamBrandSuggestion, saveProduct } from './productAdminService';
import { useProductCatalogs } from './hooks/useProductCatalogs';
import { useProductSlug } from './hooks/useProductSlug';
import { useTeamPlayers } from './hooks/useTeamPlayers';

interface UseProductFormProps {
    /** Sin id se crea un producto. */
    productId?: string;
    /** Producto del que se copia todo menos el color y las fotos. */
    cloneFrom?: string;
}

/** La foto original de un recorte solo se sabe mientras se edita: se conserva al volver a leer el producto. */
function keepOriginals(images: DraftImage[], previous: DraftImage[]): DraftImage[] {
    const known = new Map(previous.map((image) => [image.image_url, image]));
    return images.map((image) => ({ ...known.get(image.image_url), ...image }));
}

/** Todo el estado del formulario de producto. Lo usan por igual «editar» y «nuevo». */
export function useProductForm({ productId, cloneFrom }: UseProductFormProps) {
    const router = useRouter();
    const toast = useToastMessage();
    const supabase = useRef(createClient()).current;

    const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
    const [attempt, setAttempt] = useState(0);
    const [saving, setSaving] = useState(false);
    const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
    const [saved, setSaved] = useState<ProductDraft>(EMPTY_DRAFT);
    /** Cómo estaba antes de cambiar el equipo, para poder deshacerlo. */
    const [beforeTeam, setBeforeTeam] = useState<ProductDraft | null>(null);
    const [suggestedBrand, setSuggestedBrand] = useState<{ teamId: string; brandId: string } | null>(null);

    const { catalogs, setCatalogs, addTeam, addBrand, addSize } = useProductCatalogs();
    const { formData } = draft;
    const roster = useTeamPlayers(formData.team_id);

    useEffect(() => {
        let mounted = true;
        const sourceId = productId || cloneFrom;
        setStatus('loading');
        Promise.all([fetchProductCatalogs(supabase), sourceId ? fetchProductForEdit(supabase, sourceId) : null])
            .then(([loaded, source]) => {
                if (!mounted) return;
                const start = !source ? startDraft(loaded) : productId ? source : cloneAsNewColor(source, loaded.brands);
                setCatalogs(loaded);
                setDraft(start);
                // Un color copiado ya trae cosas por guardar
                setSaved(source && !productId ? EMPTY_DRAFT : start);
                setBeforeTeam(null);
                setStatus('ready');
            })
            .catch((error) => {
                console.error('Error cargando el producto:', error);
                if (mounted) setStatus('error');
            });
        return () => {
            mounted = false;
        };
    }, [productId, cloneFrom, attempt, supabase, setCatalogs]);

    const dirty = useMemo(() => status === 'ready' && draftFingerprint(draft) !== draftFingerprint(saved), [status, draft, saved]);
    const guard = useUnsavedGuard(dirty, ADMIN_ROUTES.products);

    const setFields = useCallback(
        (patch: Partial<AdminProductFormData>) =>
            setDraft((prev) => {
                const next = { ...prev, formData: { ...prev.formData, ...patch } };
                const audienceChanged =
                    next.formData.category_id !== prev.formData.category_id || next.formData.gender !== prev.formData.gender;
                return !productId && audienceChanged ? adaptNewDraft(prev, next, catalogs) : next;
            }),
        [productId, catalogs]
    );

    const slug = useProductSlug({
        productId,
        formData,
        teams: catalogs.teams,
        brands: catalogs.brands,
        categories: catalogs.categories,
        onSlugGenerated: useCallback((value: string) => setFields({ slug: value }), [setFields]),
        initialAutoSlug: !productId,
    });

    const sizeOptions = useMemo(
        () => sizeOptionsFor(catalogs.allSizes, { categoryId: formData.category_id, categories: catalogs.categories, gender: formData.gender }),
        [catalogs.allSizes, catalogs.categories, formData.category_id, formData.gender]
    );

    const selectTeam = (team: CatalogItem | null) => {
        const { draft: next, replaced } = chooseTeam(draft, team, catalogs.allPatches);
        setDraft(next);
        setBeforeTeam(replaced ? draft : null);
        if (!team || team.id === formData.team_id) return;
        void fetchTeamBrandSuggestion(supabase, team.id).then((brandId) => {
            if (!brandId) return;
            setSuggestedBrand({ teamId: team.id, brandId });
            setDraft((prev) =>
                prev.formData.team_id === team.id && !prev.formData.brand_id
                    ? { ...prev, formData: { ...prev.formData, brand_id: brandId } }
                    : prev
            );
        });
    };

    const undoTeam = () => {
        if (beforeTeam) setDraft((prev) => restoreTeam(prev, beforeTeam));
        setBeforeTeam(null);
    };

    const setVariants = (change: (variants: AdminVariant[]) => AdminVariant[]) =>
        setDraft((prev) => ({ ...prev, variants: change(prev.variants) }));

    const isShoe = isShoeDraft(draft, catalogs.categories);

    /** Guarda y deja el formulario al día. Devuelve si se pudo. */
    const persist = async (): Promise<string | null> => {
        const problem = findDraftProblem(draft);
        if (problem) {
            toast.error(problem);
            return null;
        }
        setSaving(true);
        try {
            const toSave =
                isShoe && formData.color_name.trim() && !formData.model_group.trim()
                    ? { ...draft, formData: { ...formData, model_group: suggestModelGroup(draft, catalogs.brands) } }
                    : draft;
            const result = await saveProduct(toSave, roster.players, productId);
            if (cloneFrom && toSave.formData.model_group) await joinModelGroup(cloneFrom, toSave.formData.model_group);
            return result.id;
        } catch (error) {
            console.error('Error al guardar el producto:', error);
            toast.error((error as Error).message);
            return null;
        } finally {
            setSaving(false);
        }
    };

    /** El producto del que se copió queda unido al color nuevo, si todavía no pertenecía a un modelo. */
    const joinModelGroup = async (id: string, modelGroup: string) => {
        const { error } = await supabase.from('products').update({ model_group: modelGroup }).eq('id', id).is('model_group', null);
        if (error) toast.error('El color se creó, pero no quedó unido al otro. Revisá el grupo de modelo en los dos.');
    };

    const save = async () => {
        const id = await persist();
        if (!id) return;
        toast.success(productId ? 'Cambios guardados' : 'Producto creado');
        if (!productId) {
            guard.leave(() => router.replace(editProductPath(id)));
            return;
        }
        try {
            // Se vuelve a leer: las versiones y fotos nuevas ya tienen su lugar en la base
            const [fresh, loaded] = await Promise.all([
                fetchProductForEdit(supabase, id),
                formData.featured || saved.formData.featured ? fetchProductCatalogs(supabase) : null,
            ]);
            const next = { ...fresh, productImages: keepOriginals(fresh.productImages, draft.productImages) };
            if (loaded) setCatalogs(loaded);
            setDraft(next);
            setSaved(next);
            setBeforeTeam(null);
        } catch (error) {
            console.error('Se guardó, pero no se pudo volver a leer el producto:', error);
            setStatus('error');
        }
    };

    const saveAndGo = async (href: string) => {
        if (!(await persist())) return;
        toast.success('Cambios guardados');
        guard.leave(() => router.push(href));
    };

    const discard = () => {
        if (!productId) {
            guard.leave(() => router.push(ADMIN_ROUTES.products));
            return;
        }
        setDraft(saved);
        setBeforeTeam(null);
        slug.setIsAutoSlug(false);
    };

    const remove = async () => {
        if (!productId) return;
        setSaving(true);
        try {
            const result = await deleteProductById(supabase, productId);
            if (result.message) toast.info(result.message);
            else toast.success('Producto eliminado');
            guard.leave(() => router.push(ADMIN_ROUTES.products));
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            toast.error((error as Error).message);
            setSaving(false);
        }
    };

    return {
        productId,
        status,
        retry: () => setAttempt((n) => n + 1),
        saving,
        dirty,
        guard,
        catalogs,
        draft,
        /** Lo que ya está en la tienda. */
        saved,
        isShoe,
        sizeOptions,
        slug,
        roster,
        setFields,
        selectTeam,
        teamNotice: beforeTeam ? { undo: undoTeam, dismiss: () => setBeforeTeam(null) } : null,
        suggestedBrandId: suggestedBrand?.teamId === formData.team_id ? suggestedBrand.brandId : null,
        addTeam: (team: CatalogItem) => {
            addTeam(team);
            selectTeam(team);
        },
        addBrand: (brand: CatalogItem) => {
            addBrand(brand);
            setFields({ brand_id: brand.id });
        },
        addSize,
        addVersion: (version: string) => setVariants((all) => [...all, newVariant(version, draft, catalogs)]),
        updateVariant: (tempId: string, patch: Partial<AdminVariant>) =>
            setVariants((all) => all.map((v) => (v.tempId === tempId ? { ...v, ...patch } : v))),
        removeVariant: (tempId: string) => setVariants((all) => all.filter((v) => v.tempId !== tempId)),
        copySizes: (from: AdminVariant) =>
            setVariants((all) => all.map((v) => (v.active ? { ...v, sizeIds: new Set(from.sizeIds) } : v))),
        toggleLeague: (id: string) => setDraft((prev) => toggleLeague(prev, id, catalogs.allPatches)),
        togglePatch: (id: string) => setDraft((prev) => ({ ...prev, productPatches: toggleId(prev.productPatches, id) })),
        togglePlayer: (id: string) => setDraft((prev) => ({ ...prev, selectedPlayerIds: toggleId(prev.selectedPlayerIds, id) })),
        setPlayers: (ids: string[]) => setDraft((prev) => ({ ...prev, selectedPlayerIds: new Set(ids) })),
        setImages: (change: (images: DraftImage[]) => DraftImage[]) =>
            setDraft((prev) => ({ ...prev, productImages: change(prev.productImages) })),
        save,
        saveAndGo,
        discard,
        remove,
    };
}

export type ProductForm = ReturnType<typeof useProductForm>;
