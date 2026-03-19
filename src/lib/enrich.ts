import type { EnrichedWartung, EnrichedWerkzeugAusgeben, EnrichedWerkzeuge, EnrichedWerkzeugzuweisungen } from '@/types/enriched';
import type { Lagerorte, Mitarbeiter, Wartung, WerkzeugAusgeben, Werkzeuge, Werkzeugzuweisungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface WerkzeugeMaps {
  lagerorteMap: Map<string, Lagerorte>;
}

export function enrichWerkzeuge(
  werkzeuge: Werkzeuge[],
  maps: WerkzeugeMaps
): EnrichedWerkzeuge[] {
  return werkzeuge.map(r => ({
    ...r,
    lagerortName: resolveDisplay(r.fields.lagerort, maps.lagerorteMap, 'lagerortname'),
  }));
}

interface WerkzeugzuweisungenMaps {
  werkzeugeMap: Map<string, Werkzeuge>;
  mitarbeiterMap: Map<string, Mitarbeiter>;
}

export function enrichWerkzeugzuweisungen(
  werkzeugzuweisungen: Werkzeugzuweisungen[],
  maps: WerkzeugzuweisungenMaps
): EnrichedWerkzeugzuweisungen[] {
  return werkzeugzuweisungen.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugeMap, 'werkzeugnummer'),
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeiterMap, 'vorname', 'nachname'),
  }));
}

interface WartungMaps {
  werkzeugeMap: Map<string, Werkzeuge>;
}

export function enrichWartung(
  wartung: Wartung[],
  maps: WartungMaps
): EnrichedWartung[] {
  return wartung.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugeMap, 'werkzeugnummer'),
  }));
}

interface WerkzeugAusgebenMaps {
  werkzeugeMap: Map<string, Werkzeuge>;
  mitarbeiterMap: Map<string, Mitarbeiter>;
}

export function enrichWerkzeugAusgeben(
  werkzeugAusgeben: WerkzeugAusgeben[],
  maps: WerkzeugAusgebenMaps
): EnrichedWerkzeugAusgeben[] {
  return werkzeugAusgeben.map(r => ({
    ...r,
    werkzeugName: resolveDisplay(r.fields.werkzeug, maps.werkzeugeMap, 'werkzeugnummer'),
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeiterMap, 'vorname', 'nachname'),
  }));
}
