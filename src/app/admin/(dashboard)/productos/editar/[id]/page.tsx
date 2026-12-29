import ProductEditor from '@/components/admin/products/form/ProductEditor';

export default function EditProductPage({ params }: { params: { id: string } }) {
    return <ProductEditor key={params.id} productId={params.id} />;
}
