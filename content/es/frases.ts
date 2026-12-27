/** Piezas de gramática que comparten los textos en español. */

/** Los nombres del catálogo empiezan con mayúscula. Adentro de una frase, no. */
export const inSentence = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

/** «vidrio estándar, peana inclinable y visera». */
export const list = (names: readonly string[]) => new Intl.ListFormat("es").format(names.map(inSentence));

export const startSentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const monitors = (quantity: number) => (quantity === 1 ? "1 monitor" : `${quantity} monitores`);
