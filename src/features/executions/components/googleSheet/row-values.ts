// The values the Google Sheets node writes. No server-only imports, so the
// tests run it.
//
// Every write is sent as USER_ENTERED, so Sheets reads dates, numbers and
// formulas. A value that comes from data (a form answer, an email, a chat
// message) and starts like a formula (=, +, -, @) is therefore written as
// text, with a leading apostrophe that Sheets does not show. Otherwise
// anyone who can fill in a form could put =IMPORTXML(...) or =HYPERLINK(...)
// into the customer's sheet. A formula the author typed in the node itself
// still works.
//
// Append Row's "Row Values":
// - The template is split into columns at its own commas, before the
//   {{variables}} are filled in, so a value with a comma in it (a message,
//   an address, "Smith, John") stays in its cell.
// - A template with no comma of its own ("{{line}}") is split after it is
//   filled in, as it always was, so a variable holding "a, b, c" still
//   spreads over three columns.
// - Values are not HTML-escaped: O'Brien & Sons arrives as typed.

import type { WorkflowContext } from "../../types";
import { renderTemplate } from "../../lib/templates";

/** The template's columns: split at commas that are not inside {{ }}. */
export const splitRowTemplate = (template: string): string[] => {
  const columns: string[] = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < template.length; index++) {
    if (template.startsWith("{{", index)) {
      depth++;
      index++;
    } else if (depth > 0 && template.startsWith("}}", index)) {
      depth--;
      index++;
    } else if (depth === 0 && template[index] === ",") {
      columns.push(template.slice(start, index));
      start = index + 1;
    }
  }

  columns.push(template.slice(start));

  return columns.map((column) => column.trim());
};

const PLAIN_NUMBER = /^[+-]?\d+(?:\.\d+)?$/;
const FORMULA_START = /^[=+\-@]/;

/**
 * A value Google Sheets would read as a formula is kept as text. Plain
 * numbers (-500, +923001234567) are left as they are.
 */
export const protectCell = (value: string): string =>
  FORMULA_START.test(value) && !PLAIN_NUMBER.test(value) ? `'${value}` : value;

/** The author typed a formula in the node: it is theirs, so it stays one. */
export const isAuthorFormula = (template: string) => template.trimStart().startsWith("=");

/** One cell from its template: the filled-in value, protected unless the author wrote a formula. */
export const renderCell = (template: string, context: WorkflowContext): string => {
  const value = renderTemplate(template, context);
  return isAuthorFormula(template) ? value : protectCell(value);
};

/** Append Row: the cells of the new row. */
export const buildSheetRow = (template: string, context: WorkflowContext): string[] => {
  const columns = splitRowTemplate(template);

  if (columns.length === 1) {
    const cells = renderTemplate(template, context)
      .split(",")
      .map((value) => value.trim());

    // One cell typed as a formula, for example =TODAY()
    if (cells.length === 1 && isAuthorFormula(template)) return cells;

    return cells.map(protectCell);
  }

  return columns.map((column) => {
    const value = renderTemplate(column, context).trim();

    return isAuthorFormula(column) ? value : protectCell(value);
  });
};
