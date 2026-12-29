export const formatNumber = (value: number) => value.toLocaleString('es-HN');

/** «1 camisa», «1,204 camisas». */
export const plural = (count: number, one: string, many: string) => `${formatNumber(count)} ${count === 1 ? one : many}`;
