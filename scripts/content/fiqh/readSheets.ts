import ExcelJS from 'exceljs';

import { cleanText } from '../../../src/content/text/clean';

/**
 * Reads every sheet of an Excel file as text: a header row, then data rows with their Excel row number
 * (for error messages). Values that would not survive as text (dates, error cells) stop the build.
 */

export type SheetRow = { number: number; cells: string[] };
export type Sheet = { name: string; header: string[]; rows: SheetRow[] };

function cellText(value: ExcelJS.CellValue, where: string): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value instanceof Date)
    throw new Error(`${where}: a date cell, which content does not expect`);
  if ('richText' in value) return value.richText.map((part) => part.text).join('');
  if ('error' in value) throw new Error(`${where}: an error cell (${String(value.error)})`);
  if ('result' in value && value.result !== undefined)
    return cellText(value.result as ExcelJS.CellValue, where);
  if ('text' in value) return String(value.text);
  throw new Error(`${where}: a cell type the content pipeline cannot read`);
}

export async function readSheets(path: string): Promise<Sheet[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  const sheets: Sheet[] = [];
  workbook.eachSheet((worksheet) => {
    const lines: SheetRow[] = [];
    worksheet.eachRow({ includeEmpty: false }, (row, number) => {
      const cells: string[] = [];
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        cells[column - 1] = cleanText(
          cellText(cell.value, `${path} sheet "${worksheet.name}" ${cell.address}`),
        );
      });
      const filled = Array.from(cells, (c) => c ?? '');
      while (filled.length > 0 && filled[filled.length - 1] === '') filled.pop();
      if (filled.length > 0) lines.push({ number, cells: filled });
    });
    const [head, ...rows] = lines;
    if (head === undefined) return;
    const width = head.cells.length;
    for (const row of rows) {
      if (row.cells.length > width) {
        throw new Error(
          `${path} sheet "${worksheet.name}" row ${row.number}: has more cells than the header`,
        );
      }
      while (row.cells.length < width) row.cells.push('');
    }
    sheets.push({ name: worksheet.name, header: head.cells, rows });
  });
  return sheets;
}
