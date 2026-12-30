import { useEffect, useLayoutEffect } from 'react';

/** useLayoutEffect sin el aviso del servidor, donde no hay nada que medir. */
export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
