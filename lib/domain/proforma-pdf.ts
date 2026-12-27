import { DATE_LOCALE, purchase } from "../../content/dominio.ts";
import { formatAmount, formatUsd } from "./format.ts";
import type { Proforma, ProformaLine } from "./proforma.ts";

/**
 * La proforma en PDF 1.4, escrita a mano. Usa las dos Helvetica que trae
 * cualquier lector, así que no hay que incrustar fuentes ni sumar dependencias.
 *
 * Las medidas van en puntos (1/72 de pulgada). `y` se cuenta desde arriba.
 */

const copy = purchase.proforma;

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 56.69; // 20 mm
const RIGHT = PAGE_WIDTH - MARGIN;
/** Última línea de base de la hoja: ahí van el número de página y la última nota. */
const FOOT = PAGE_HEIGHT - MARGIN;

/** Segunda columna: número y fechas, comprador, cantidad y totales. */
const MIDDLE = 300;
const COLUMN_WIDTH = MIDDLE - MARGIN - 16;
const FACT_X = MIDDLE + 62;
const QUANTITY_RIGHT = MIDDLE + 34;
const UNIT_RIGHT = (QUANTITY_RIGHT + RIGHT) / 2;

type Font = "regular" | "bold";

interface TextStyle {
  size: number;
  font: Font;
}

const TITLE: TextStyle = { size: 20, font: "bold" };
const TOTAL: TextStyle = { size: 11, font: "bold" };
const STRONG: TextStyle = { size: 9.5, font: "bold" };
const BODY: TextStyle = { size: 9.5, font: "regular" };
const SMALL: TextStyle = { size: 8.5, font: "regular" };

const BODY_LEADING = 13;
const SMALL_LEADING = 11.5;

/** Anchos de Helvetica y Helvetica-Bold (AFM de Adobe), en milésimas, desde el código 32 al 255. */
const CHAR_WIDTHS: Record<Font, readonly number[]> = {
  regular: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 350,
    556, 350, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350,
    350, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 350, 500, 667,
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333,
    400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
  ],
  bold: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 350,
    556, 350, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350,
    350, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 350, 500, 667,
    278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333,
    400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278,
    611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556,
  ],
};

/** WinAnsi es Latin-1, salvo del 128 al 159. Los códigos sin uso van como espacio. */
const WIN_ANSI_128 = "€ ‚ƒ„…†‡ˆ‰Š‹Œ Ž  ‘’“”•–—˜™š›œ žŸ";
const REPLACEMENTS: Readonly<Record<string, string>> = {
  "″": '"',
  "′": "'",
  "\u2212": "–", // Signo menos.
  "\u2011": "-", // Guion que no corta el renglón.
  "Ł": "L",
  "ł": "l",
};

/** Pasa un texto a WinAnsi, un carácter por byte. Lo que no existe pierde la tilde o queda en «?». */
function toWinAnsi(text: string): string {
  const visible = text.normalize("NFC").replace(/\s+/g, " ").replace(/\p{C}/gu, "");
  return Array.from(visible, (original) => {
    const char = REPLACEMENTS[original] ?? original;
    if (/[\x20-\x7e\xa1-\xff]/.test(char)) return char;
    const index = WIN_ANSI_128.indexOf(char);
    if (index >= 0) return String.fromCharCode(128 + index);
    return char.normalize("NFKD").replace(/[^\x20-\x7e]/g, "") || "?";
  }).join("");
}

function measure(text: string, { size, font }: TextStyle): number {
  let width = 0;
  for (const char of toWinAnsi(text)) width += CHAR_WIDTHS[font][char.charCodeAt(0) - 32];
  return (width * size) / 1000;
}

/** Parte un texto en renglones. Una palabra más ancha que la columna se corta donde llega. */
function wrap(text: string, maxWidth: number, style: TextStyle): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of text.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate, style) <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    while (measure(word, style) > maxWidth) {
      let end = 1;
      while (measure(word.slice(0, end + 1), style) <= maxWidth) end++;
      lines.push(word.slice(0, end));
      word = word.slice(end);
    }
    line = word;
  }
  lines.push(line);
  return lines;
}

function toPdfString(text: string): string {
  return `(${toWinAnsi(text).replace(/[\\()]/g, "\\$&")})`;
}

/** El PDF cuenta `y` desde abajo. */
const toPoint = (x: number, y: number): string => `${x.toFixed(2)} ${(PAGE_HEIGHT - y).toFixed(2)}`;

function drawText(
  text: string,
  x: number,
  y: number,
  style: TextStyle,
  align: "left" | "right" = "left"
): string {
  const start = align === "right" ? x - measure(text, style) : x;
  const font = style.font === "bold" ? "F2" : "F1";
  return `BT /${font} ${style.size} Tf ${toPoint(start, y)} Td ${toPdfString(text)} Tj ET`;
}

/** Las hojas escritas hasta ahora. `y` es la línea de base y baja con cada renglón. */
interface Sheet {
  pages: string[][];
  y: number;
}

function draw(sheet: Sheet, operator: string): void {
  sheet.pages[sheet.pages.length - 1].push(operator);
}

function writeLeft(sheet: Sheet, text: string, x: number, style: TextStyle): void {
  draw(sheet, drawText(text, x, sheet.y, style));
}

function writeRight(sheet: Sheet, text: string, x: number, style: TextStyle): void {
  draw(sheet, drawText(text, x, sheet.y, style, "right"));
}

/** Filete desde `x` hasta el margen derecho. */
function drawRule(sheet: Sheet, x: number, thickness: number): void {
  draw(sheet, `${thickness} w ${toPoint(x, sheet.y)} m ${toPoint(RIGHT, sheet.y)} l S`);
}

function startPage(sheet: Sheet): void {
  sheet.pages.push([]);
  sheet.y = MARGIN;
}

function writeHeading(sheet: Sheet, proforma: Proforma): void {
  sheet.y += 14.4; // Alto de las mayúsculas del título: el borde de arriba cae en el margen.
  writeLeft(sheet, copy.sheet.title, MARGIN, TITLE);

  const facts = [
    [copy.sheet.number, proforma.number],
    [copy.sheet.issuedOn, proforma.issuedOn],
    [copy.sheet.validUntil, proforma.validUntil],
    [copy.sheet.dispatch, proforma.dispatch],
  ];
  for (const [label, value] of facts) {
    writeLeft(sheet, label, MIDDLE, BODY);
    for (const line of wrap(value, RIGHT - FACT_X, BODY)) {
      writeLeft(sheet, line, FACT_X, BODY);
      sheet.y += BODY_LEADING;
    }
  }
}

function writeParty(sheet: Sheet, label: string, lines: readonly string[], x: number): void {
  if (lines.length === 0) return;
  writeLeft(sheet, label, x, STRONG);
  for (const line of lines.flatMap((text) => wrap(text, COLUMN_WIDTH, BODY))) {
    sheet.y += BODY_LEADING;
    writeLeft(sheet, line, x, BODY);
  }
}

function writeTableHeader(sheet: Sheet): void {
  writeLeft(sheet, copy.sheet.description, MARGIN, SMALL);
  writeRight(sheet, copy.sheet.quantity, QUANTITY_RIGHT, SMALL);
  writeRight(sheet, copy.sheet.unitPrice, UNIT_RIGHT, SMALL);
  writeRight(sheet, copy.sheet.amount, RIGHT, SMALL);
  sheet.y += 7;
  drawRule(sheet, MARGIN, 0.75);
}

const getLineHeight = ({ details }: ProformaLine): number => 26 + details.length * SMALL_LEADING;

function writeLine(sheet: Sheet, line: ProformaLine): void {
  sheet.y += 16;
  writeLeft(sheet, line.description, MARGIN, STRONG);
  writeRight(sheet, String(line.quantity), QUANTITY_RIGHT, BODY);
  writeRight(sheet, formatUsd(line.unitUsd), UNIT_RIGHT, BODY);
  writeRight(sheet, formatUsd(line.totalUsd), RIGHT, BODY);
  for (const detail of line.details) {
    sheet.y += SMALL_LEADING;
    writeLeft(sheet, detail, MARGIN, SMALL);
  }
  sheet.y += 10;
  drawRule(sheet, MARGIN, 0.25);
}

const TOTAL_LEADING = 16;
/** Incluye el aire mínimo que los separa de las notas. */
const getTotalsHeight = ({ totals }: Proforma): number => 30 + totals.length * TOTAL_LEADING;

function writeTotals(sheet: Sheet, { totals }: Proforma): void {
  sheet.y += 4;
  totals.forEach(({ label, amountUsd }, index) => {
    const isTotal = index === totals.length - 1;
    if (isTotal) {
      sheet.y += 9;
      drawRule(sheet, MIDDLE, 0.75);
      sheet.y += 3;
    }
    sheet.y += TOTAL_LEADING;
    writeLeft(sheet, label, MIDDLE, isTotal ? TOTAL : BODY);
    writeRight(sheet, formatAmount(amountUsd), RIGHT, isTotal ? TOTAL : BODY);
  });
}

/** Arma el archivo: los objetos, la tabla `xref` con la posición de cada uno y el cierre. */
function buildFile(pages: readonly string[], title: string): Uint8Array<ArrayBuffer> {
  const FIRST_PAGE = 6;
  const pageNumbers = pages.map((_, index) => FIRST_PAGE + index * 2);
  const objects = [
    `<< /Type /Catalog /Pages 2 0 R /Lang (${DATE_LOCALE}) /ViewerPreferences << /DisplayDocTitle true >> >>`,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pageNumbers.map((n) => `${n} 0 R`).join(" ")}] /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
    `<< /Title ${toPdfString(title)} /Creator (Feld) >>`,
    ...pages.flatMap((content, index) => [
      `<< /Type /Page /Parent 2 0 R /Contents ${pageNumbers[index] + 1} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ]),
  ];

  // Cada carácter es un byte, así que el largo del texto es la posición en el archivo.
  // Los cuatro bytes altos del comienzo avisan que es binario y no hay que convertirlo.
  let file = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";
  const offsets = objects.map((body, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });

  const xrefOffset = file.length;
  const size = objects.length + 1;
  file += `xref\n0 ${size}\n0000000000 65535 f \n`;
  file += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  file += `trailer\n<< /Size ${size} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Uint8Array.from(file, (char) => char.charCodeAt(0));
}

export function renderProformaPdf(proforma: Proforma): Uint8Array<ArrayBuffer> {
  const title = `${copy.sheet.title} ${proforma.number}`;
  const sheet: Sheet = { pages: [], y: 0 };

  startPage(sheet);
  writeHeading(sheet, proforma);

  sheet.y += 24;
  const partiesTop = sheet.y;
  writeParty(sheet, copy.sheet.seller, proforma.seller, MARGIN);
  const sellerEnd = sheet.y;
  sheet.y = partiesTop;
  writeParty(sheet, copy.sheet.buyer, proforma.buyer, MIDDLE);
  sheet.y = Math.max(sellerEnd, sheet.y) + 34;

  // Las notas van al pie de la última hoja, a la izquierda del número de página.
  const notes = proforma.notes.flatMap((note) => wrap(note, RIGHT - MARGIN - 72, SMALL));
  const notesTop = FOOT - (notes.length - 1) * SMALL_LEADING - 18;

  writeTableHeader(sheet);
  proforma.lines.forEach((line, index) => {
    // El último renglón se queda con los totales y las notas: ninguna hoja sale sin renglones.
    const isLast = index === proforma.lines.length - 1;
    const limit = isLast ? notesTop - getTotalsHeight(proforma) : FOOT - 24;
    if (sheet.y + getLineHeight(line) > limit) {
      startPage(sheet);
      sheet.y += 7;
      writeLeft(sheet, title, MARGIN, BODY);
      sheet.y += 38;
      writeTableHeader(sheet);
    }
    writeLine(sheet, line);
  });
  writeTotals(sheet, proforma);

  sheet.y = notesTop;
  drawRule(sheet, MARGIN, 0.25);
  sheet.y = FOOT - notes.length * SMALL_LEADING;
  for (const note of notes) {
    sheet.y += SMALL_LEADING;
    writeLeft(sheet, note, MARGIN, SMALL);
  }

  const pages = sheet.pages.map((operators, index) =>
    [
      ...operators,
      drawText(copy.page(index + 1, sheet.pages.length), RIGHT, FOOT, SMALL, "right"),
    ].join("\n")
  );
  return buildFile(pages, title);
}

export function getProformaFileName(proforma: Proforma): string {
  return copy.fileName(proforma.number);
}
