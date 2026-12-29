'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import useToastMessage from '@/hooks/useToastMessage';
import { slugifyName } from '@/lib/seo/catalogRoutes';
import { matchText, pageOf } from '@/lib/admin/pagedList';
import { usePublishChanges } from '@/hooks/usePublishChanges';
import { useAdminRole } from '@/hooks/useAdminRole';
import { Brand, BrandFormData } from './types';
import { saveErrorMessage } from '@/lib/admin/saveError';

export function useBrandsManager() {
    const supabaseRef = useRef(createClient());
    const supabase = supabaseRef.current;
    const toast = useToastMessage();
    const publishChanges = usePublishChanges();
    const { isSuperAdmin } = useAdminRole();

    const [brands, setBrands] = useState<Brand[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

    const [formData, setFormData] = useState<BrandFormData>({
        name: '',
        slug: '',
        seo_description: '',
        logo_url: '',
        active: true,
        sort_order: 0,
    });

    const fetchBrands = useCallback(
        async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase
                    .from('brands')
                    .select('*')
                    .is('deleted_at', null)
                    .order('sort_order', { ascending: true })
                    .order('name', { ascending: true });

                if (error) throw error;
                setBrands(data || []);
            } catch (error: unknown) {
                console.error('Error fetching brands:', error);
                toast.error('Error al cargar marcas');
            } finally {
                setLoading(false);
            }
        },
        [supabase, toast]
    );

    useEffect(() => {
        fetchBrands();
    }, [fetchBrands]);

    useEffect(() => {
        if (editingBrand) {
            setFormData({
                name: editingBrand.name,
                slug: editingBrand.slug || '',
                seo_description: editingBrand.seo_description || '',
                logo_url: editingBrand.logo_url || '',
                active: editingBrand.active,
                sort_order: editingBrand.sort_order ?? 0,
            });
        } else {
            setFormData({
                name: '',
                slug: '',
                seo_description: '',
                logo_url: '',
                active: true,
                sort_order: brands.length + 1,
            });
        }
    }, [editingBrand, isModalOpen, brands.length]);

    const handleNameChange = (name: string) => {
        setFormData((prev) => ({
            ...prev,
            name,
            slug: !editingBrand ? slugifyName(name) || '' : prev.slug,
        }));
    };

    const handleSave = async () => {
        if (!formData.name.trim()) {
            toast.error('El nombre de la marca es obligatorio');
            return;
        }

        const slug = formData.slug.trim() || slugifyName(formData.name);

        setSaving(true);
        try {
            const payload = {
                name: formData.name.trim(),
                slug,
                seo_description: formData.seo_description.trim() || null,
                logo_url: formData.logo_url || null,
                active: formData.active,
                sort_order: formData.sort_order,
            };

            if (editingBrand) {
                const { error } = await supabase.from('brands').update(payload).eq('id', editingBrand.id);
                if (error) throw error;
                toast.success('Marca actualizada');
            } else {
                const { error } = await supabase.from('brands').insert(payload);
                if (error) throw error;
                toast.success('Marca creada');
            }

            setIsModalOpen(false);
            setEditingBrand(null);
            fetchBrands();
            await publishChanges();
        } catch (error: unknown) {
            toast.error(saveErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    const executeDelete = async (id: string) => {
        try {
            const { error } = await supabase
                .from('brands')
                .update({ deleted_at: new Date().toISOString() })
                .eq('id', id);

            if (error) throw error;
            toast.success('Marca movida a la papelera');
            setBrands((prev) => prev.filter((b) => b.id !== id));
            await publishChanges();
        } catch (error: unknown) {
            console.error('Error deleting brand:', error);
            toast.error('Error al eliminar');
        }
    };

    const filteredBrands = useMemo(() => {
        return matchText(brands, search, (t) => [t.name, t.slug]);
    }, [brands, search]);
    const view = pageOf(filteredBrands, page);

    return {
        brands: view.rows,
        loading,
        search,
        setSearch,
        page: view.page,
        setPage,
        totalCount: view.totalCount,
        totalPages: view.totalPages,
        isModalOpen,
        setIsModalOpen,
        editingBrand,
        setEditingBrand,
        saving,
        deleteTarget,
        setDeleteTarget,
        formData,
        setFormData,
        handleNameChange,
        handleSave,
        executeDelete,
        isSuperAdmin,
    };
}

