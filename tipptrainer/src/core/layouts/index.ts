import type { LayoutDef } from '../keyboardLayout';
import { deQwertz } from './deQwertz';

/** Registrierte Layouts. Neues Layout: Datei anlegen und hier eintragen. */
export const layouts: Record<string, LayoutDef> = {
  [deQwertz.id]: deQwertz,
};

export const defaultLayout = deQwertz;

export function getLayout(id: string | undefined): LayoutDef {
  return (id && layouts[id]) || defaultLayout;
}
