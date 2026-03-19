// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Mitarbeiter {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    personalnummer?: string;
    email?: string;
    telefon?: string;
    mobil?: string;
    abteilung?: LookupValue;
    team?: string;
  };
}

export interface Lagerorte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    lagerortname?: string;
    beschreibung?: string;
    verantwortlicher?: string;
  };
}

export interface Werkzeuge {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeugnummer?: string;
    seriennummer?: string;
    kategorie?: LookupValue;
    hersteller?: string;
    anschaffungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    werkzeugname?: string;
    anschaffungspreis?: number;
    status?: LookupValue;
    lagerort?: string; // applookup -> URL zu 'Lagerorte' Record
    bemerkungen?: string;
  };
}

export interface Werkzeugzuweisungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: string; // applookup -> URL zu 'Werkzeuge' Record
    mitarbeiter?: string; // applookup -> URL zu 'Mitarbeiter' Record
    ausgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    geplante_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    rueckgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    zustand_bei_rueckgabe?: LookupValue;
    bemerkungen_zuweisung?: string;
  };
}

export interface Wartung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: string; // applookup -> URL zu 'Werkzeuge' Record
    wartungstyp?: LookupValue;
    wartungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    beschreibung_wartung?: string;
    kosten?: number;
    naechste_wartung?: string; // Format: YYYY-MM-DD oder ISO String
    durchgefuehrt_von?: string;
  };
}

export interface WerkzeugAusgeben {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    werkzeug?: string; // applookup -> URL zu 'Werkzeuge' Record
    ausgabedatum?: string; // Format: YYYY-MM-DD oder ISO String
    geplante_rueckgabe?: string; // Format: YYYY-MM-DD oder ISO String
    notizen?: string;
    mitarbeiter?: string; // applookup -> URL zu 'Mitarbeiter' Record
  };
}

export const APP_IDS = {
  MITARBEITER: '69bbe9f5b1df5248f21717c3',
  LAGERORTE: '69bbea01a4f55f39cdd07912',
  WERKZEUGE: '69bbea0296b56a4f7f1b9356',
  WERKZEUGZUWEISUNGEN: '69bbea031e6effb1e9165a21',
  WARTUNG: '69bbea04e2bd7d634c18dd93',
  WERKZEUG_AUSGEBEN: '69bbea069cfc2bb4d138ab16',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  mitarbeiter: {
    abteilung: [{ key: "elektroinstallation", label: "Elektroinstallation" }, { key: "wartung", label: "Wartung" }, { key: "kundendienst", label: "Kundendienst" }, { key: "bauleitung", label: "Bauleitung" }, { key: "lager", label: "Lager" }, { key: "verwaltung", label: "Verwaltung" }],
  },
  werkzeuge: {
    kategorie: [{ key: "akkuwerkzeug", label: "Akkuwerkzeug" }, { key: "elektrowerkzeug", label: "Elektrowerkzeug" }, { key: "handwerkzeug", label: "Handwerkzeug" }, { key: "messwerkzeug", label: "Messwerkzeug" }, { key: "pruefgeraet", label: "Prüfgerät" }, { key: "leiter", label: "Leiter" }, { key: "sonstiges", label: "Sonstiges" }],
    status: [{ key: "verfuegbar", label: "Verfügbar" }, { key: "ausgegeben", label: "Ausgegeben" }, { key: "in_wartung", label: "In Wartung" }, { key: "defekt", label: "Defekt" }, { key: "ausgesondert", label: "Ausgesondert" }],
  },
  werkzeugzuweisungen: {
    zustand_bei_rueckgabe: [{ key: "einwandfrei", label: "Einwandfrei" }, { key: "leichte_gebrauchsspuren", label: "Leichte Gebrauchsspuren" }, { key: "beschaedigt", label: "Beschädigt" }, { key: "defekt", label: "Defekt" }],
  },
  wartung: {
    wartungstyp: [{ key: "routinewartung", label: "Routinewartung" }, { key: "reparatur", label: "Reparatur" }, { key: "sicherheitspruefung", label: "Sicherheitsprüfung" }, { key: "kalibrierung", label: "Kalibrierung" }, { key: "reinigung", label: "Reinigung" }, { key: "inspektion", label: "Inspektion" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'mitarbeiter': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'personalnummer': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'mobil': 'string/tel',
    'abteilung': 'lookup/select',
    'team': 'string/text',
  },
  'lagerorte': {
    'lagerortname': 'string/text',
    'beschreibung': 'string/textarea',
    'verantwortlicher': 'string/text',
  },
  'werkzeuge': {
    'werkzeugnummer': 'string/text',
    'seriennummer': 'string/text',
    'kategorie': 'lookup/select',
    'hersteller': 'string/text',
    'anschaffungsdatum': 'date/date',
    'werkzeugname': 'string/text',
    'anschaffungspreis': 'number',
    'status': 'lookup/select',
    'lagerort': 'applookup/select',
    'bemerkungen': 'string/textarea',
  },
  'werkzeugzuweisungen': {
    'werkzeug': 'applookup/select',
    'mitarbeiter': 'applookup/select',
    'ausgabedatum': 'date/datetimeminute',
    'geplante_rueckgabe': 'date/date',
    'rueckgabedatum': 'date/datetimeminute',
    'zustand_bei_rueckgabe': 'lookup/select',
    'bemerkungen_zuweisung': 'string/textarea',
  },
  'wartung': {
    'werkzeug': 'applookup/select',
    'wartungstyp': 'lookup/select',
    'wartungsdatum': 'date/date',
    'beschreibung_wartung': 'string/textarea',
    'kosten': 'number',
    'naechste_wartung': 'date/date',
    'durchgefuehrt_von': 'string/text',
  },
  'werkzeug_ausgeben': {
    'werkzeug': 'applookup/select',
    'ausgabedatum': 'date/datetimeminute',
    'geplante_rueckgabe': 'date/date',
    'notizen': 'string/textarea',
    'mitarbeiter': 'applookup/select',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateMitarbeiter = StripLookup<Mitarbeiter['fields']>;
export type CreateLagerorte = StripLookup<Lagerorte['fields']>;
export type CreateWerkzeuge = StripLookup<Werkzeuge['fields']>;
export type CreateWerkzeugzuweisungen = StripLookup<Werkzeugzuweisungen['fields']>;
export type CreateWartung = StripLookup<Wartung['fields']>;
export type CreateWerkzeugAusgeben = StripLookup<WerkzeugAusgeben['fields']>;