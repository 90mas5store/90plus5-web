-- Venta rápida (entrega inmediata) registrada desde el admin.
-- Permite que las ventas cerradas por WhatsApp / Instagram / en persona entren a la
-- misma contabilidad, analíticas y clientes que los pedidos de la web.

-- 1. Canal de venta y tipo de cumplimiento del pedido
alter table public.orders
    add column if not exists sales_channel text not null default 'web',
    add column if not exists fulfillment_type text not null default 'preorder';

do $$
begin
    if not exists (select 1 from pg_constraint where conname = 'orders_sales_channel_check') then
        alter table public.orders
            add constraint orders_sales_channel_check
            check (sales_channel in ('web', 'whatsapp', 'instagram', 'presencial'));
    end if;
    if not exists (select 1 from pg_constraint where conname = 'orders_fulfillment_type_check') then
        alter table public.orders
            add constraint orders_fulfillment_type_check
            check (fulfillment_type in ('preorder', 'inmediata'));
    end if;
end $$;

create index if not exists orders_sales_channel_idx on public.orders (sales_channel);
create index if not exists orders_fulfillment_type_idx on public.orders (fulfillment_type);

-- 2. Snapshot de costo por artículo (costo del proveedor al momento de la venta)
--    y etiqueta libre para artículos que no están publicados en el catálogo.
alter table public.order_items
    add column if not exists unit_cost numeric(10, 2),
    add column if not exists item_label text;

comment on column public.orders.sales_channel is 'Canal donde se cerró la venta: web | whatsapp | instagram | presencial';
comment on column public.orders.fulfillment_type is 'preorder = bajo pedido al proveedor; inmediata = entrega inmediata';
comment on column public.order_items.unit_cost is 'Costo unitario congelado al momento de la venta (prioridad sobre product_variants.cost)';
comment on column public.order_items.item_label is 'Nombre del artículo cuando no está ligado a un producto del catálogo';
