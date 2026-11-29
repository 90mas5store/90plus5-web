import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { SITE_URL, SITE_CONFIG } from '@/lib/config/site';
import { isShoeProduct } from '@/lib/utils/shoeSizes';

function escapeXml(unsafe: string): string {
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function cleanCdata(text: string): string {
    return text.replace(/]]>/g, ']]&gt;');
}

export async function generateMetaProductFeed(): Promise<string> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let supabase: any;
    try {
        supabase = createAdminClient();
    } catch {
        supabase = await createClient();
    }

    let productsRes = await supabase
        .from('products')
        .select(`
            id,
            name,
            slug,
            description,
            image_url,
            season,
            gender,
            model_group,
            color_name,
            active,
            teams (name),
            brands (name),
            categories (name, slug),
            product_variants (price, active, version),
            product_images (image_url, sort_order)
        `)
        .eq('active', true)
        .order('created_at', { ascending: false });

    if (productsRes.error) {
        productsRes = await supabase
            .from('products')
            .select(`
                id,
                name,
                slug,
                description,
                image_url,
                season,
                active,
                teams (name),
                brands (name),
                categories (name),
                product_variants (price, active, version),
                product_images (image_url, sort_order)
            `)
            .eq('active', true)
            .order('created_at', { ascending: false });
    }

    const products = productsRes.data;
    if (productsRes.error || !products) {
        console.error('Error fetching products for Meta feed:', productsRes.error);
        throw new Error('Error fetching products');
    }

    const itemsXml: string[] = [];

    for (const product of products) {
        if (!product.slug) continue;

        const teamObj = Array.isArray(product.teams) ? product.teams[0] : product.teams;
        const brandObj = Array.isArray(product.brands) ? product.brands[0] : product.brands;
        const catObj = Array.isArray(product.categories) ? product.categories[0] : product.categories;

        const teamName = teamObj?.name || brandObj?.name || '';
        const baseTitle =
            teamName && !product.name.toLowerCase().includes(teamName.toLowerCase())
                ? `${teamName} — ${product.name}`
                : product.name;
        const colorName = (product.color_name || '').trim();
        const title =
            colorName && !baseTitle.toLowerCase().includes(colorName.toLowerCase())
                ? `${baseTitle} (${colorName})`
                : baseTitle;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const activeVariants = (product.product_variants || []).filter((v: any) => v.active !== false);
        const prices = activeVariants
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((v: any) => Number(v.price))
            .filter((p: number) => !isNaN(p) && p > 0);
        const basePrice = prices.length > 0 ? Math.min(...prices) : 0;
        const formattedPrice = `${basePrice.toFixed(2)} HNL`;

        const productUrl = `${SITE_URL}/producto/${product.slug}`;
        const mainImage = product.image_url || `${SITE_URL}/og-image.jpg`;

        const additionalImages = (product.product_images || [])
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .map((img: any) => img.image_url)
            .filter((url: string) => url && url !== mainImage)
            .slice(0, 10);

        const categoryName = catObj?.name || 'Futbol';
        const isShoe = isShoeProduct({
            categoryName: catObj?.name,
            categorySlug: catObj?.slug,
            productName: product.name,
        });
        const brand = brandObj?.name || teamObj?.name || SITE_CONFIG.name;

        const description = product.description
            ? product.description.trim()
            : isShoe
            ? `${title}. Tallas disponibles en numeración US y EU. Envíos a todo Honduras vía Cargo Expreso. Compra en ${SITE_CONFIG.name}.`
            : `Camiseta ${title}. Envíos a todo Honduras vía Cargo Expreso. Compra en ${SITE_CONFIG.name}.`;

        const googleCategory = isShoe
            ? 'Apparel &amp; Accessories &gt; Shoes'
            : 'Sporting Goods &gt; Athletics &gt; Football';
        const fbCategory = isShoe
            ? 'Clothing &amp; Accessories &gt; Shoes &amp; Footwear'
            : 'Sporting Goods &gt; Athletics &gt; Football';

        const modelGroupTag = product.model_group?.trim()
            ? `\n      <g:item_group_id>${escapeXml(product.model_group.trim())}</g:item_group_id>`
            : '';
        const colorTag = colorName
            ? `\n      <g:color><![CDATA[${cleanCdata(colorName)}]]></g:color>`
            : '';

        const item = `
    <item>
      <g:id>${escapeXml(product.id)}</g:id>${modelGroupTag}
      <g:title><![CDATA[${cleanCdata(title)}]]></g:title>
      <g:description><![CDATA[${cleanCdata(description)}]]></g:description>
      <g:link>${escapeXml(productUrl)}</g:link>
      <g:image_link>${escapeXml(mainImage)}</g:image_link>
      ${additionalImages.map((imgUrl: string) => `<g:additional_image_link>${escapeXml(imgUrl)}</g:additional_image_link>`).join('\n      ')}
      <g:brand><![CDATA[${cleanCdata(brand)}]]></g:brand>${colorTag}
      <g:condition>new</g:condition>
      <g:availability>in stock</g:availability>
      <g:price>${formattedPrice}</g:price>
      <g:product_type><![CDATA[${cleanCdata(categoryName)}]]></g:product_type>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:fb_product_category>${fbCategory}</g:fb_product_category>
    </item>`;

        itemsXml.push(item);
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title><![CDATA[${SITE_CONFIG.name} — Catálogo Oficial]]></title>
    <link>${SITE_URL}</link>
    <description><![CDATA[Catálogo de productos oficial de ${SITE_CONFIG.name} para Meta / Facebook / Instagram Shopping]]></description>
    ${itemsXml.join('')}
  </channel>
</rss>`;

    return xml;
}
