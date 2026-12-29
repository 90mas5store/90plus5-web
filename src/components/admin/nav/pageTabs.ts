import {
    Activity,
    Bookmark,
    Building2,
    Calendar,
    CircleHelp,
    ClipboardList,
    CreditCard,
    Crown,
    DollarSign,
    FileText,
    Images,
    Layers,
    ListOrdered,
    Lock,
    Megaphone,
    Package,
    Radio,
    ReceiptText,
    Scissors,
    Search,
    Share2,
    Shield,
    ShieldCheck,
    Shirt,
    Sparkles,
    Tag,
    Trash2,
    Trophy,
} from 'lucide-react';

/** Subpáginas de cada pantalla. Las usan la pantalla, el menú del celular y el buscador del panel. La primera es la que abre. */
export const ORDER_TABS = [
    { key: 'orders', label: 'Pedidos', icon: Package, words: 'ventas ordenes compras' },
    { key: 'camisas', label: 'Camisas', icon: Shirt, words: 'llegaron recibir marcar pendientes fabrica proveedor excel lista' },
    { key: 'clientes', label: 'Clientes', icon: Crown, words: 'vip lealtad compradores premio crm' },
    { key: 'analiticas', label: 'Analíticas', icon: Activity, words: 'visitas metricas graficos trafico estadisticas google search console seo' },
] as const;

export const CATALOG_TABS = [
    { key: 'equipos', label: 'Equipos', icon: Shield, words: 'clubes selecciones escudos' },
    { key: 'ligas', label: 'Ligas', icon: Trophy, words: 'competiciones torneos' },
    { key: 'categorias', label: 'Categorías', icon: Tag, words: 'secciones tallas' },
    { key: 'marcas', label: 'Marcas', icon: Bookmark, words: 'logos' },
    { key: 'estilos', label: 'Extras', icon: Scissors, words: 'personalizacion parches dorsales nombre numero tipografia' },
    { key: 'busqueda', label: 'Buscador', icon: Search, words: 'alias sinonimos palabras' },
    { key: 'textos', label: 'Textos', icon: FileText, words: 'descripciones seo' },
    { key: 'fotos', label: 'Fotos', icon: Images, words: 'imagenes revisar' },
    { key: 'orden', label: 'Orden', icon: ListOrdered, words: 'destacados ranking posicion' },
] as const;

export const STOREFRONT_TABS = [
    { key: 'special', label: 'Portada', icon: Sparkles, words: 'banners hero inicio home colecciones' },
    { key: 'marquesina', label: 'Marquesina', icon: Megaphone, words: 'avisos envios corte texto superior' },
    { key: 'matchday', label: 'Partidos', icon: Radio, words: 'matchday espn en vivo torneos cupon' },
    { key: 'estilos', label: 'Versiones', icon: Layers, words: 'jugador aficionado mujer' },
    { key: 'temporada', label: 'Temporada', icon: Calendar, words: 'fecha' },
    { key: 'redes', label: 'Redes', icon: Share2, words: 'instagram facebook tiktok whatsapp' },
    { key: 'ayuda', label: 'Ayuda', icon: CircleHelp, words: 'preguntas frecuentes contacto telefono correo' },
] as const;

export const PAYMENT_TABS = [
    { key: 'pagos', label: 'Pagos', icon: CreditCard, words: 'formas tarjeta transferencia pixelpay' },
    { key: 'cuentas', label: 'Cuentas', icon: Building2, words: 'banco bac ficohsa atlantida' },
    { key: 'pedidos', label: 'Reglas', icon: ClipboardList, words: 'anticipo cierre plazo envio gratis' },
] as const;

export const DISCOUNT_TABS = [
    { key: 'cupones', label: 'Cupones', icon: Tag, words: 'descuento promocion codigo rebaja' },
    { key: 'usos', label: 'Usos', icon: ReceiptText, words: 'cupones usados' },
] as const;

export const SETTINGS_TABS = [
    { key: 'admins', label: 'Accesos', icon: Lock, words: 'administradores usuarios permisos invitar' },
    { key: 'security', label: 'Mi seguridad', icon: ShieldCheck, words: 'codigo dos pasos contraseña' },
    { key: 'activity', label: 'Actividad', icon: Activity, words: 'auditoria registro cambios historial' },
    { key: 'tasa-cambio', label: 'Dólar', icon: DollarSign, words: 'tasa cambio' },
    { key: 'trash', label: 'Papelera', icon: Trash2, words: 'borrados restaurar archivados' },
] as const;
