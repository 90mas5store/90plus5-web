import ProductEditor from '@/components/admin/products/form/ProductEditor';

export default function NewProductPage({ searchParams }: { searchParams: { cloneColorFrom?: string } }) {
    return <ProductEditor key={searchParams.cloneColorFrom} cloneFrom={searchParams.cloneColorFrom} />;
}
