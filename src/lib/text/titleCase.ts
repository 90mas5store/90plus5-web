/** Hasta esta cantidad de palabras un texto se trata como nombre ("Champions League"); si es más largo, como frase. */
const MAX_NAME_WORDS = 3;

const upperFirst = (word: string) => word.charAt(0).toLocaleUpperCase('es') + word.slice(1);

/** Pone mayúsculas a un título escrito todo en minúsculas. Si ya tiene alguna, se respeta como lo escribieron. */
export function capitalizeTitle(title: string): string {
    const clean = title.trim();
    if (clean !== clean.toLocaleLowerCase('es')) return clean;
    const words = clean.split(/\s+/);
    return words.length <= MAX_NAME_WORDS ? words.map(upperFirst).join(' ') : upperFirst(clean);
}
