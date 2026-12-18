import type { Locale } from "./core";
import { AUTO_NL } from "./auto.nl";
import { AUTO_DE } from "./auto.de";

const DICTS: Partial<Record<Locale, Record<string, string>>> = {
  nl: AUTO_NL,
  de: AUTO_DE,
};

export function getAutoDict(locale: Locale): Record<string, string> | null {
  return DICTS[locale] ?? null;
}
