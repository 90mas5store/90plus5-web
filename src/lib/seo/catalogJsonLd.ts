import { SITE_URL } from '@/lib/config/site';
import type { CatalogFaq } from '@/lib/catalog/catalogEntities';

/** Preguntas visibles de la página, en formato FAQPage (schema.org). */
export function buildFaqJsonLd(faqs: CatalogFaq[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
    };
}

/** Productos de la primera página del listado, en formato ItemList (schema.org). */
export function buildItemListJsonLd(slugs: string[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: slugs.map((slug, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: `${SITE_URL}/producto/${slug}`,
        })),
    };
}
