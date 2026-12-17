export type LegalEntity = {
  name: string;
  owner: string;
  legalForm: string;
  street: string;
  postalCity: string;
  country: string;
  vatId: string;
  companyRegisterNumber: string;
  companyRegisterCourt: string;
  trade: string;
  tradeAuthority: string;
  chamber: string;
};

export const legalEntity: LegalEntity = {
  name: "Das House",
  owner: "",
  legalForm: "",
  street: "Gumpendorfer Straße 51",
  postalCity: "1060 Wien",
  country: "Österreich",
  vatId: "",
  companyRegisterNumber: "",
  companyRegisterCourt: "",
  trade: "Gastgewerbe",
  tradeAuthority: "Magistratisches Bezirksamt für den 6. Bezirk",
  chamber: "Wirtschaftskammer Wien",
};

export const LEGAL_LAST_UPDATED = "2026-12-16";

export type LegalBlock = string | { list: string[] } | { rows: [string, string][] };

export type LegalSection = { title: string; blocks: LegalBlock[] };

export type LegalDoc = { title: string; intro?: string; sections: LegalSection[] };

export type LegalContact = { email: string; phone: string };
