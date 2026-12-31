"use client";

import dynamic from 'next/dynamic';

/** El aviso depende de lo que el visitante ya eligió: solo se arma en el navegador. */
export default dynamic(() => import('./CookieConsent'), { ssr: false });
