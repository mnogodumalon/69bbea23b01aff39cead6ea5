import type { Wartung, WerkzeugAusgeben, Werkzeuge, Werkzeugzuweisungen } from './app';

export type EnrichedWerkzeuge = Werkzeuge & {
  lagerortName: string;
};

export type EnrichedWerkzeugzuweisungen = Werkzeugzuweisungen & {
  werkzeugName: string;
  mitarbeiterName: string;
};

export type EnrichedWartung = Wartung & {
  werkzeugName: string;
};

export type EnrichedWerkzeugAusgeben = WerkzeugAusgeben & {
  werkzeugName: string;
  mitarbeiterName: string;
};
