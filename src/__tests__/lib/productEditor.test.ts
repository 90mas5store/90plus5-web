import { describe, expect, it } from 'vitest';
import type { AdminSize, AdminVariant } from '@/types/adminProduct';
import { parseSavedCatalog, DEFAULT_VIEW } from '@/lib/products/editor/catalogView';
import { adaptNewDraft, chooseTeam, cloneAsNewColor, restoreTeam, startDraft, toggleLeague } from '@/lib/products/editor/draftChanges';
import { draftFingerprint, findDraftProblem, type ProductDraft } from '@/lib/products/editor/productDraft';
import { placeInQueue } from '@/lib/products/editor/productQueue';
import { replaceStraySizes, sizeOptionsFor, straySizes, toggleOption } from '@/lib/products/editor/sizeOptions';
import { typicalPrice } from '@/lib/products/editor/typicalPrice';

const size = (id: string, label: string, gender: string | null = null, category_id: string | null = null, extra = {}): AdminSize => ({
    id, label, gender, category_id, sort_order: 0, additional_cost: 0, active: true, ...extra,
});
const SIZES = [
    size('hs', 'S', 'man'),
    size('hm', 'M', 'man'),
    size('ms', 'S', 'woman'),
    size('mm', 'M', 'woman'),
    size('m3', '3XL', 'woman', null, { additional_cost: 100 }),
    size('k6', '6 Años', 'kid'),
    size('xs', 'XS', null, null, { active: false }),
    size('t40', '40', 'man', 'tenis'),
];
const CATEGORIES = [{ id: 'fut', name: 'Fútbol' }, { id: 'tenis', name: 'Tenis' }];
const audience = (gender: string, categoryId = 'fut') => ({ gender, categoryId, categories: CATEGORIES });
const labels = (list: { label: string }[]) => list.map((o) => o.label).sort();

describe('tallas del producto', () => {
    it('cada público ve las suyas, una vez cada una', () => {
        expect(labels(sizeOptionsFor(SIZES, audience('woman')))).toEqual(['3XL', 'M', 'S']);
        expect(labels(sizeOptionsFor(SIZES, audience('kid')))).toEqual(['6 Años']);
        expect(labels(sizeOptionsFor(SIZES, audience('man', 'tenis')))).toEqual(['40']);
    });

    it('sin público no ofrece las de niño ni repite etiquetas', () => {
        const options = sizeOptionsFor(SIZES, audience(''));
        expect(labels(options)).toEqual(['3XL', 'M', 'S']);
        expect(options.find((o) => o.label === 'S')?.ids).toEqual(['hs', 'ms']);
    });

    it('avisa de las que sobran y las cambia sin tocar las ocultas', () => {
        const options = sizeOptionsFor(SIZES, audience('woman'));
        const kidsOnly = new Set(['k6', 'xs']);
        expect(labels(straySizes(options, kidsOnly, SIZES))).toEqual(['6 Años']);
        expect([...replaceStraySizes(options, kidsOnly, SIZES)].sort()).toEqual(['m3', 'mm', 'ms', 'xs']);
        expect([...replaceStraySizes(options, new Set(['k6', 'mm']), SIZES)]).toEqual(['mm']);
    });

    it('la misma etiqueta de otro público cuenta como marcada y se puede quitar', () => {
        const options = sizeOptionsFor(SIZES, audience('woman'));
        const s = options.find((o) => o.label === 'S')!;
        expect(straySizes(options, new Set(['hs']), SIZES)).toEqual([]);
        expect(toggleOption(s, new Set(['hs']), SIZES).size).toBe(0);
        expect([...toggleOption(s, new Set(), SIZES)]).toEqual(['ms']);
    });
});

const PRICES = [
    { version: 'Fan', categoryId: 'fut', price: 899, cost: 600 },
    { version: 'Fan', categoryId: 'fut', price: 899, cost: 600 },
    { version: 'Fan', categoryId: 'fut', price: 945, cost: null },
    { version: 'Estandar', categoryId: 'tenis', price: 3000, cost: 2000 },
];

describe('precio habitual', () => {
    it('toma el más repetido de la categoría o, si no hay, de la tienda', () => {
        expect(typicalPrice(PRICES, 'Fan', 'fut')).toEqual({ price: 899, cost: 600 });
        expect(typicalPrice(PRICES, 'Fan', 'otra')).toEqual({ price: 899, cost: 600 });
        expect(typicalPrice(PRICES, 'Player', 'fut')).toEqual({ price: 0, cost: 0 });
    });
});

const PATCHES = [
    { id: 'pl', name: 'Parche liga', category_id: null, competition_id: 'liga' },
    { id: 'ps', name: 'Parche serie', category_id: null, competition_id: 'serie' },
];
const CATALOGS = { categories: CATEGORIES, brands: [{ id: 'b', name: 'Marca' }], allSizes: SIZES, allPatches: PATCHES, prices: PRICES };
const start = () => startDraft(CATALOGS);
const withForm = (draft: ProductDraft, form: Partial<ProductDraft['formData']>): ProductDraft => ({ ...draft, formData: { ...draft.formData, ...form } });

describe('cambios del formulario', () => {
    it('cambiar de equipo pone su liga y parches, quita jugadores y se puede deshacer', () => {
        const before = { ...withForm(start(), { team_id: 'a', league_id: 'liga' }), selectedLeagues: new Set(['liga']), productPatches: new Set(['pl']), selectedPlayerIds: new Set(['j']) };
        const { draft, replaced } = chooseTeam(before, { id: 'b', name: 'B', league_id: 'serie' }, PATCHES);
        expect(replaced).toBe(true);
        expect([...draft.selectedLeagues, ...draft.productPatches, ...draft.selectedPlayerIds]).toEqual(['serie', 'ps']);
        const undone = restoreTeam(withForm(draft, { name: 'Escrito después' }), before);
        expect(draftFingerprint(undone)).toBe(draftFingerprint(withForm(before, { name: 'Escrito después' })));
    });

    it('otro equipo de la misma liga conserva los parches elegidos', () => {
        const before = { ...start(), selectedLeagues: new Set(['liga', 'copa']), productPatches: new Set(['otro']) };
        const { draft, replaced } = chooseTeam(before, { id: 'b', name: 'B', league_id: 'liga' }, PATCHES);
        expect(replaced).toBe(false);
        expect([...draft.selectedLeagues, ...draft.productPatches]).toEqual(['liga', 'copa', 'otro']);
    });

    it('agregar una liga trae sus parches; quitarla no borra los que haya', () => {
        const added = toggleLeague(start(), 'liga', PATCHES);
        expect([...added.productPatches]).toEqual(['pl']);
        const removed = toggleLeague(added, 'liga', PATCHES);
        expect([removed.selectedLeagues.size, removed.productPatches.size]).toEqual([0, 1]);
    });

    it('en un producto nuevo las tallas y el precio siguen a la categoría y al público', () => {
        const draft = start();
        expect(draft.variants[0]).toMatchObject({ version: 'Fan', price: 899, cost: 600 });
        const woman = adaptNewDraft(draft, withForm(draft, { category_id: 'fut', gender: 'woman' }), CATALOGS);
        expect([...woman.variants[0].sizeIds].sort()).toEqual(['m3', 'mm', 'ms']);
        const shoe = adaptNewDraft(woman, withForm(woman, { category_id: 'tenis', gender: 'man' }), CATALOGS);
        expect(shoe.variants).toHaveLength(1);
        expect(shoe.variants[0]).toMatchObject({ version: 'Estandar', price: 3000 });
        expect(shoe.formData.allows_customization).toBe(false);
    });

    it('un precio escrito a mano no se pisa', () => {
        const draft = start();
        const edited = { ...draft, variants: draft.variants.map((v) => ({ ...v, price: 1000 })) };
        expect(adaptNewDraft(edited, withForm(edited, { category_id: 'fut' }), CATALOGS).variants[0].price).toBe(1000);
    });

    it('otro color copia todo menos color, fotos, destacado y versiones ocultas', () => {
        const source = withForm(start(), { name: 'Modelo', brand_id: 'b', color_name: 'Rojo', image_url: 'x', featured: true });
        source.variants = [{ ...source.variants[0], id: 'v1', sold: true }, { ...source.variants[0], id: 'v2', active: false }];
        const copy = cloneAsNewColor(source, CATALOGS.brands);
        expect(copy.formData).toMatchObject({ color_name: '', image_url: '', featured: false, slug: '', model_group: 'marca-modelo' });
        expect(copy.variants.map((v) => [v.id, v.sold])).toEqual([[undefined, false]]);
    });
});

describe('qué falta y qué cambió', () => {
    const ready = () => withForm(start(), { name: 'Local', category_id: 'fut' });
    const edit = (patch: Partial<AdminVariant>) => {
        const draft = ready();
        return { ...draft, variants: [{ ...draft.variants[0], ...patch }] };
    };

    it('explica el primer problema', () => {
        expect(findDraftProblem(ready())).toBeNull();
        expect(findDraftProblem(withForm(ready(), { name: ' ' }))).toContain('nombre');
        expect(findDraftProblem(edit({ price: 0 }))).toContain('precio');
        expect(findDraftProblem(edit({ original_price: 800, active_original_price: true }))).toContain('mayor');
        expect(findDraftProblem(edit({ price: 0, active: false }))).toBeNull();
        const twice = ready();
        expect(findDraftProblem({ ...twice, variants: [...twice.variants, ...twice.variants] })).toContain('repetida');
    });

    it('el orden en que se marcan las cosas no cuenta como cambio', () => {
        const draft = { ...ready(), selectedLeagues: new Set(['a', 'b']) };
        expect(draftFingerprint({ ...draft, selectedLeagues: new Set(['b', 'a']) })).toBe(draftFingerprint(draft));
        expect(draftFingerprint({ ...draft, selectedLeagues: new Set(['a']) })).not.toBe(draftFingerprint(draft));
        expect(draftFingerprint(withForm(draft, { active: false }))).not.toBe(draftFingerprint(draft));
    });
});

describe('ir y volver de la lista', () => {
    it('sabe cuál sigue y cuál es el anterior', () => {
        expect(placeInQueue('b', ['a', 'b', 'c'])).toEqual({ previous: 'a', next: 'c', position: 2, total: 3 });
        expect(placeInQueue('a', ['a', 'b'])).toMatchObject({ previous: null, next: 'b' });
        expect(placeInQueue('x', ['a', 'b'])).toBeNull();
    });

    it('recupera los filtros y descarta lo que no entiende', () => {
        expect(parseSavedCatalog('{"view":{"search":"barça","status":"raro","mode":"list","league":5},"scroll":-3}')).toEqual({
            view: { ...DEFAULT_VIEW, search: 'barça', mode: 'list' },
            scroll: 0,
        });
        expect(parseSavedCatalog('roto')).toEqual({ view: DEFAULT_VIEW, scroll: 0 });
    });
});
