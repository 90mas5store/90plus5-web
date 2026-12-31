import ProductEditor from '@/components/admin/products/form/ProductEditor';

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ cloneColorFrom?: string }> }) {
    const { cloneColorFrom } = await searchParams;
    return <ProductEditor key={cloneColorFrom} cloneFrom={cloneColorFrom} />;
}
