"use client";

import dynamic from 'next/dynamic';

/** El carrito solo existe en el navegador: se descarga aparte. */
export default dynamic(() => import('./CartDrawer'), { ssr: false });
