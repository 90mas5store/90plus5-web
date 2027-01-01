import ProductEditor from '@/components/admin/products/form/ProductEditor';

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    return <ProductEditor key={id} productId={id} />;
}
