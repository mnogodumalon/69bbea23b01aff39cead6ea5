import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Mitarbeiter, Lagerorte, Werkzeuge, Werkzeugzuweisungen, Wartung, WerkzeugAusgeben } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [mitarbeiter, setMitarbeiter] = useState<Mitarbeiter[]>([]);
  const [lagerorte, setLagerorte] = useState<Lagerorte[]>([]);
  const [werkzeuge, setWerkzeuge] = useState<Werkzeuge[]>([]);
  const [werkzeugzuweisungen, setWerkzeugzuweisungen] = useState<Werkzeugzuweisungen[]>([]);
  const [wartung, setWartung] = useState<Wartung[]>([]);
  const [werkzeugAusgeben, setWerkzeugAusgeben] = useState<WerkzeugAusgeben[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [mitarbeiterData, lagerorteData, werkzeugeData, werkzeugzuweisungenData, wartungData, werkzeugAusgebenData] = await Promise.all([
        LivingAppsService.getMitarbeiter(),
        LivingAppsService.getLagerorte(),
        LivingAppsService.getWerkzeuge(),
        LivingAppsService.getWerkzeugzuweisungen(),
        LivingAppsService.getWartung(),
        LivingAppsService.getWerkzeugAusgeben(),
      ]);
      setMitarbeiter(mitarbeiterData);
      setLagerorte(lagerorteData);
      setWerkzeuge(werkzeugeData);
      setWerkzeugzuweisungen(werkzeugzuweisungenData);
      setWartung(wartungData);
      setWerkzeugAusgeben(werkzeugAusgebenData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const mitarbeiterMap = useMemo(() => {
    const m = new Map<string, Mitarbeiter>();
    mitarbeiter.forEach(r => m.set(r.record_id, r));
    return m;
  }, [mitarbeiter]);

  const lagerorteMap = useMemo(() => {
    const m = new Map<string, Lagerorte>();
    lagerorte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [lagerorte]);

  const werkzeugeMap = useMemo(() => {
    const m = new Map<string, Werkzeuge>();
    werkzeuge.forEach(r => m.set(r.record_id, r));
    return m;
  }, [werkzeuge]);

  return { mitarbeiter, setMitarbeiter, lagerorte, setLagerorte, werkzeuge, setWerkzeuge, werkzeugzuweisungen, setWerkzeugzuweisungen, wartung, setWartung, werkzeugAusgeben, setWerkzeugAusgeben, loading, error, fetchAll, mitarbeiterMap, lagerorteMap, werkzeugeMap };
}