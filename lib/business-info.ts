const days = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export type BusinessDay = (typeof days)[number];

export type BusinessInfo = {
  business_name: string;
  email: string;
  phone: string;
  address: string;
  description: string;
  website: string;
} & Record<`${BusinessDay}_open` | `${BusinessDay}_close`, string>;

export const businessDays = days;

export const defaultBusinessInfo: BusinessInfo = {
  business_name: "Das House",
  email: "info@dashouse.at",
  phone: "(43) 660 326 0883",
  address: "Austria, Vienna\nGumpendorfer strasse 51",
  description: "",
  website: "",
  monday_open: "",
  monday_close: "",
  tuesday_open: "10:00",
  tuesday_close: "23:30",
  wednesday_open: "10:00",
  wednesday_close: "23:30",
  thursday_open: "10:00",
  thursday_close: "23:30",
  friday_open: "10:00",
  friday_close: "01:00",
  saturday_open: "10:00",
  saturday_close: "01:00",
  sunday_open: "10:00",
  sunday_close: "19:00"
};

function asText(value: unknown, fallback: string) {
  if (value == null) return fallback;
  return String(value);
}

function normalizeTime(value: unknown): string {
  if (value == null) return "";
  const text = String(value).trim();
  if (!text) return "";
  if (text.length >= 5) return text.slice(0, 5);
  return text;
}

export function normalizeBusinessInfo(row: Record<string, unknown> | null | undefined): BusinessInfo {
  const base = row ?? defaultBusinessInfo;
  const info = {
    business_name: asText(base.business_name, defaultBusinessInfo.business_name),
    email: asText(base.email, defaultBusinessInfo.email),
    phone: asText(base.phone, defaultBusinessInfo.phone),
    address: asText(base.address, defaultBusinessInfo.address),
    description: asText(base.description, defaultBusinessInfo.description),
    website: asText(base.website, defaultBusinessInfo.website)
  } as BusinessInfo;

  for (const day of days) {
    info[`${day}_open`] = normalizeTime(base[`${day}_open`]);
    info[`${day}_close`] = normalizeTime(base[`${day}_close`]);
  }

  return info;
}

export function phoneDial(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+") || digits.startsWith("43")) return `+${digits}`;
  return digits;
}

export function phoneTelHref(phone: string): string {
  const dial = phoneDial(phone);
  return dial ? `tel:${dial}` : "";
}

// Normalise the two legacy formats stored for the Mariahilf location.
export function cafeAddress(address: string) {
  const raw = address.trim().replace(/\s*\n\s*/g, ", ");
  if (/^(Austria, Vienna, )?Gumpendorfer\s*stra(?:ss|ß)e 51(, Vienna, Austria)?$/i.test(raw)) {
    return "Gumpendorfer Straße 51, 1060 Wien";
  }
  return raw;
}
