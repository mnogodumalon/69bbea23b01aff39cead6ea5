import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Mitarbeiter, Lagerorte, Werkzeuge, Werkzeugzuweisungen, Wartung, WerkzeugAusgeben } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { MitarbeiterDialog } from '@/components/dialogs/MitarbeiterDialog';
import { MitarbeiterViewDialog } from '@/components/dialogs/MitarbeiterViewDialog';
import { LagerorteDialog } from '@/components/dialogs/LagerorteDialog';
import { LagerorteViewDialog } from '@/components/dialogs/LagerorteViewDialog';
import { WerkzeugeDialog } from '@/components/dialogs/WerkzeugeDialog';
import { WerkzeugeViewDialog } from '@/components/dialogs/WerkzeugeViewDialog';
import { WerkzeugzuweisungenDialog } from '@/components/dialogs/WerkzeugzuweisungenDialog';
import { WerkzeugzuweisungenViewDialog } from '@/components/dialogs/WerkzeugzuweisungenViewDialog';
import { WartungDialog } from '@/components/dialogs/WartungDialog';
import { WartungViewDialog } from '@/components/dialogs/WartungViewDialog';
import { WerkzeugAusgebenDialog } from '@/components/dialogs/WerkzeugAusgebenDialog';
import { WerkzeugAusgebenViewDialog } from '@/components/dialogs/WerkzeugAusgebenViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Pencil, Trash2, Plus, Filter, X, ArrowUpDown, ArrowUp, ArrowDown, Search, Copy } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function fmtDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

// Field metadata per entity for bulk edit and column filters
const MITARBEITER_FIELDS = [
  { key: 'vorname', label: 'Vorname', type: 'string/text' },
  { key: 'nachname', label: 'Nachname', type: 'string/text' },
  { key: 'personalnummer', label: 'Personalnummer', type: 'string/text' },
  { key: 'email', label: 'E-Mail', type: 'string/email' },
  { key: 'telefon', label: 'Telefon', type: 'string/tel' },
  { key: 'mobil', label: 'Mobiltelefon', type: 'string/tel' },
  { key: 'abteilung', label: 'Abteilung', type: 'lookup/select', options: [{ key: 'elektroinstallation', label: 'Elektroinstallation' }, { key: 'wartung', label: 'Wartung' }, { key: 'kundendienst', label: 'Kundendienst' }, { key: 'bauleitung', label: 'Bauleitung' }, { key: 'lager', label: 'Lager' }, { key: 'verwaltung', label: 'Verwaltung' }] },
  { key: 'team', label: 'Team/Gruppe', type: 'string/text' },
];
const LAGERORTE_FIELDS = [
  { key: 'lagerortname', label: 'Lagerortname', type: 'string/text' },
  { key: 'beschreibung', label: 'Beschreibung', type: 'string/textarea' },
  { key: 'verantwortlicher', label: 'Verantwortlicher', type: 'string/text' },
];
const WERKZEUGE_FIELDS = [
  { key: 'werkzeugnummer', label: 'Werkzeugnummer', type: 'string/text' },
  { key: 'seriennummer', label: 'Seriennummer', type: 'string/text' },
  { key: 'kategorie', label: 'Kategorie', type: 'lookup/select', options: [{ key: 'akkuwerkzeug', label: 'Akkuwerkzeug' }, { key: 'elektrowerkzeug', label: 'Elektrowerkzeug' }, { key: 'handwerkzeug', label: 'Handwerkzeug' }, { key: 'messwerkzeug', label: 'Messwerkzeug' }, { key: 'pruefgeraet', label: 'Prüfgerät' }, { key: 'leiter', label: 'Leiter' }, { key: 'sonstiges', label: 'Sonstiges' }] },
  { key: 'hersteller', label: 'Hersteller', type: 'string/text' },
  { key: 'anschaffungsdatum', label: 'Anschaffungsdatum', type: 'date/date' },
  { key: 'werkzeugname', label: 'Werkzeugname', type: 'string/text' },
  { key: 'anschaffungspreis', label: 'Anschaffungspreis (EUR)', type: 'number' },
  { key: 'status', label: 'Status', type: 'lookup/select', options: [{ key: 'verfuegbar', label: 'Verfügbar' }, { key: 'ausgegeben', label: 'Ausgegeben' }, { key: 'in_wartung', label: 'In Wartung' }, { key: 'defekt', label: 'Defekt' }, { key: 'ausgesondert', label: 'Ausgesondert' }] },
  { key: 'lagerort', label: 'Lagerort', type: 'applookup/select', targetEntity: 'lagerorte', targetAppId: 'LAGERORTE', displayField: 'lagerortname' },
  { key: 'bemerkungen', label: 'Bemerkungen', type: 'string/textarea' },
];
const WERKZEUGZUWEISUNGEN_FIELDS = [
  { key: 'werkzeug', label: 'Werkzeug', type: 'applookup/select', targetEntity: 'werkzeuge', targetAppId: 'WERKZEUGE', displayField: 'werkzeugnummer' },
  { key: 'mitarbeiter', label: 'Mitarbeiter', type: 'applookup/select', targetEntity: 'mitarbeiter', targetAppId: 'MITARBEITER', displayField: 'vorname' },
  { key: 'ausgabedatum', label: 'Ausgabedatum und -uhrzeit', type: 'date/datetimeminute' },
  { key: 'geplante_rueckgabe', label: 'Geplante Rückgabe', type: 'date/date' },
  { key: 'rueckgabedatum', label: 'Rückgabedatum und -uhrzeit', type: 'date/datetimeminute' },
  { key: 'zustand_bei_rueckgabe', label: 'Zustand bei Rückgabe', type: 'lookup/select', options: [{ key: 'einwandfrei', label: 'Einwandfrei' }, { key: 'leichte_gebrauchsspuren', label: 'Leichte Gebrauchsspuren' }, { key: 'beschaedigt', label: 'Beschädigt' }, { key: 'defekt', label: 'Defekt' }] },
  { key: 'bemerkungen_zuweisung', label: 'Bemerkungen', type: 'string/textarea' },
];
const WARTUNG_FIELDS = [
  { key: 'werkzeug', label: 'Werkzeug', type: 'applookup/select', targetEntity: 'werkzeuge', targetAppId: 'WERKZEUGE', displayField: 'werkzeugnummer' },
  { key: 'wartungstyp', label: 'Wartungstyp', type: 'lookup/select', options: [{ key: 'routinewartung', label: 'Routinewartung' }, { key: 'reparatur', label: 'Reparatur' }, { key: 'sicherheitspruefung', label: 'Sicherheitsprüfung' }, { key: 'kalibrierung', label: 'Kalibrierung' }, { key: 'reinigung', label: 'Reinigung' }, { key: 'inspektion', label: 'Inspektion' }] },
  { key: 'wartungsdatum', label: 'Wartungsdatum', type: 'date/date' },
  { key: 'beschreibung_wartung', label: 'Beschreibung der durchgeführten Arbeiten', type: 'string/textarea' },
  { key: 'kosten', label: 'Kosten (EUR)', type: 'number' },
  { key: 'naechste_wartung', label: 'Nächste Wartung fällig am', type: 'date/date' },
  { key: 'durchgefuehrt_von', label: 'Durchgeführt von', type: 'string/text' },
];
const WERKZEUGAUSGEBEN_FIELDS = [
  { key: 'werkzeug', label: 'Werkzeug', type: 'applookup/select', targetEntity: 'werkzeuge', targetAppId: 'WERKZEUGE', displayField: 'werkzeugnummer' },
  { key: 'ausgabedatum', label: 'Ausgabedatum und -uhrzeit', type: 'date/datetimeminute' },
  { key: 'geplante_rueckgabe', label: 'Geplante Rückgabe', type: 'date/date' },
  { key: 'notizen', label: 'Notizen', type: 'string/textarea' },
  { key: 'mitarbeiter', label: 'Mitarbeiter', type: 'applookup/select', targetEntity: 'mitarbeiter', targetAppId: 'MITARBEITER', displayField: 'vorname' },
];

const ENTITY_TABS = [
  { key: 'mitarbeiter', label: 'Mitarbeiter', pascal: 'Mitarbeiter' },
  { key: 'lagerorte', label: 'Lagerorte', pascal: 'Lagerorte' },
  { key: 'werkzeuge', label: 'Werkzeuge', pascal: 'Werkzeuge' },
  { key: 'werkzeugzuweisungen', label: 'Werkzeugzuweisungen', pascal: 'Werkzeugzuweisungen' },
  { key: 'wartung', label: 'Wartung', pascal: 'Wartung' },
  { key: 'werkzeug_ausgeben', label: 'Werkzeug ausgeben', pascal: 'WerkzeugAusgeben' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('mitarbeiter');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    mitarbeiter: new Set(),
    lagerorte: new Set(),
    werkzeuge: new Set(),
    werkzeugzuweisungen: new Set(),
    wartung: new Set(),
    werkzeug_ausgeben: new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    mitarbeiter: {},
    lagerorte: {},
    werkzeuge: {},
    werkzeugzuweisungen: {},
    wartung: {},
    werkzeug_ausgeben: {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'mitarbeiter': return (data as any).mitarbeiter as Mitarbeiter[] ?? [];
      case 'lagerorte': return (data as any).lagerorte as Lagerorte[] ?? [];
      case 'werkzeuge': return (data as any).werkzeuge as Werkzeuge[] ?? [];
      case 'werkzeugzuweisungen': return (data as any).werkzeugzuweisungen as Werkzeugzuweisungen[] ?? [];
      case 'wartung': return (data as any).wartung as Wartung[] ?? [];
      case 'werkzeug_ausgeben': return (data as any).werkzeugAusgeben as WerkzeugAusgeben[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'werkzeuge':
        lists.lagerorteList = (data as any).lagerorte ?? [];
        break;
      case 'werkzeugzuweisungen':
        lists.werkzeugeList = (data as any).werkzeuge ?? [];
        lists.mitarbeiterList = (data as any).mitarbeiter ?? [];
        break;
      case 'wartung':
        lists.werkzeugeList = (data as any).werkzeuge ?? [];
        break;
      case 'werkzeug_ausgeben':
        lists.werkzeugeList = (data as any).werkzeuge ?? [];
        lists.mitarbeiterList = (data as any).mitarbeiter ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'werkzeuge' && fieldKey === 'lagerort') {
      const match = (lists.lagerorteList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.lagerortname ?? '—';
    }
    if (entity === 'werkzeugzuweisungen' && fieldKey === 'werkzeug') {
      const match = (lists.werkzeugeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.werkzeugnummer ?? '—';
    }
    if (entity === 'werkzeugzuweisungen' && fieldKey === 'mitarbeiter') {
      const match = (lists.mitarbeiterList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.vorname ?? '—';
    }
    if (entity === 'wartung' && fieldKey === 'werkzeug') {
      const match = (lists.werkzeugeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.werkzeugnummer ?? '—';
    }
    if (entity === 'werkzeug_ausgeben' && fieldKey === 'werkzeug') {
      const match = (lists.werkzeugeList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.werkzeugnummer ?? '—';
    }
    if (entity === 'werkzeug_ausgeben' && fieldKey === 'mitarbeiter') {
      const match = (lists.mitarbeiterList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.vorname ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'mitarbeiter': return MITARBEITER_FIELDS;
      case 'lagerorte': return LAGERORTE_FIELDS;
      case 'werkzeuge': return WERKZEUGE_FIELDS;
      case 'werkzeugzuweisungen': return WERKZEUGZUWEISUNGEN_FIELDS;
      case 'wartung': return WARTUNG_FIELDS;
      case 'werkzeug_ausgeben': return WERKZEUGAUSGEBEN_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'mitarbeiter': return {
        create: (fields: any) => LivingAppsService.createMitarbeiterEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateMitarbeiterEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteMitarbeiterEntry(id),
      };
      case 'lagerorte': return {
        create: (fields: any) => LivingAppsService.createLagerorteEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateLagerorteEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteLagerorteEntry(id),
      };
      case 'werkzeuge': return {
        create: (fields: any) => LivingAppsService.createWerkzeugeEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWerkzeugeEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWerkzeugeEntry(id),
      };
      case 'werkzeugzuweisungen': return {
        create: (fields: any) => LivingAppsService.createWerkzeugzuweisungenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWerkzeugzuweisungenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWerkzeugzuweisungenEntry(id),
      };
      case 'wartung': return {
        create: (fields: any) => LivingAppsService.createWartungEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWartungEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWartungEntry(id),
      };
      case 'werkzeug_ausgeben': return {
        create: (fields: any) => LivingAppsService.createWerkzeugAusgebenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateWerkzeugAusgebenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteWerkzeugAusgebenEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <Filter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <Pencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <Copy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <Trash2 className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <X className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : <ArrowUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key} className="text-muted-foreground">{fmtDate(val)}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'mitarbeiter' || dialogState?.entity === 'mitarbeiter') && (
        <MitarbeiterDialog
          open={createEntity === 'mitarbeiter' || dialogState?.entity === 'mitarbeiter'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'mitarbeiter' ? handleUpdate : (fields: any) => handleCreate('mitarbeiter', fields)}
          defaultValues={dialogState?.entity === 'mitarbeiter' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Mitarbeiter']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Mitarbeiter']}
        />
      )}
      {(createEntity === 'lagerorte' || dialogState?.entity === 'lagerorte') && (
        <LagerorteDialog
          open={createEntity === 'lagerorte' || dialogState?.entity === 'lagerorte'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'lagerorte' ? handleUpdate : (fields: any) => handleCreate('lagerorte', fields)}
          defaultValues={dialogState?.entity === 'lagerorte' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Lagerorte']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Lagerorte']}
        />
      )}
      {(createEntity === 'werkzeuge' || dialogState?.entity === 'werkzeuge') && (
        <WerkzeugeDialog
          open={createEntity === 'werkzeuge' || dialogState?.entity === 'werkzeuge'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'werkzeuge' ? handleUpdate : (fields: any) => handleCreate('werkzeuge', fields)}
          defaultValues={dialogState?.entity === 'werkzeuge' ? dialogState.record?.fields : undefined}
          lagerorteList={(data as any).lagerorte ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Werkzeuge']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeuge']}
        />
      )}
      {(createEntity === 'werkzeugzuweisungen' || dialogState?.entity === 'werkzeugzuweisungen') && (
        <WerkzeugzuweisungenDialog
          open={createEntity === 'werkzeugzuweisungen' || dialogState?.entity === 'werkzeugzuweisungen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'werkzeugzuweisungen' ? handleUpdate : (fields: any) => handleCreate('werkzeugzuweisungen', fields)}
          defaultValues={dialogState?.entity === 'werkzeugzuweisungen' ? dialogState.record?.fields : undefined}
          werkzeugeList={(data as any).werkzeuge ?? []}
          mitarbeiterList={(data as any).mitarbeiter ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Werkzeugzuweisungen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Werkzeugzuweisungen']}
        />
      )}
      {(createEntity === 'wartung' || dialogState?.entity === 'wartung') && (
        <WartungDialog
          open={createEntity === 'wartung' || dialogState?.entity === 'wartung'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'wartung' ? handleUpdate : (fields: any) => handleCreate('wartung', fields)}
          defaultValues={dialogState?.entity === 'wartung' ? dialogState.record?.fields : undefined}
          werkzeugeList={(data as any).werkzeuge ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['Wartung']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Wartung']}
        />
      )}
      {(createEntity === 'werkzeug_ausgeben' || dialogState?.entity === 'werkzeug_ausgeben') && (
        <WerkzeugAusgebenDialog
          open={createEntity === 'werkzeug_ausgeben' || dialogState?.entity === 'werkzeug_ausgeben'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'werkzeug_ausgeben' ? handleUpdate : (fields: any) => handleCreate('werkzeug_ausgeben', fields)}
          defaultValues={dialogState?.entity === 'werkzeug_ausgeben' ? dialogState.record?.fields : undefined}
          werkzeugeList={(data as any).werkzeuge ?? []}
          mitarbeiterList={(data as any).mitarbeiter ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['WerkzeugAusgeben']}
          enablePhotoLocation={AI_PHOTO_LOCATION['WerkzeugAusgeben']}
        />
      )}
      {viewState?.entity === 'mitarbeiter' && (
        <MitarbeiterViewDialog
          open={viewState?.entity === 'mitarbeiter'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'mitarbeiter', record: r }); }}
        />
      )}
      {viewState?.entity === 'lagerorte' && (
        <LagerorteViewDialog
          open={viewState?.entity === 'lagerorte'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'lagerorte', record: r }); }}
        />
      )}
      {viewState?.entity === 'werkzeuge' && (
        <WerkzeugeViewDialog
          open={viewState?.entity === 'werkzeuge'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'werkzeuge', record: r }); }}
          lagerorteList={(data as any).lagerorte ?? []}
        />
      )}
      {viewState?.entity === 'werkzeugzuweisungen' && (
        <WerkzeugzuweisungenViewDialog
          open={viewState?.entity === 'werkzeugzuweisungen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'werkzeugzuweisungen', record: r }); }}
          werkzeugeList={(data as any).werkzeuge ?? []}
          mitarbeiterList={(data as any).mitarbeiter ?? []}
        />
      )}
      {viewState?.entity === 'wartung' && (
        <WartungViewDialog
          open={viewState?.entity === 'wartung'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'wartung', record: r }); }}
          werkzeugeList={(data as any).werkzeuge ?? []}
        />
      )}
      {viewState?.entity === 'werkzeug_ausgeben' && (
        <WerkzeugAusgebenViewDialog
          open={viewState?.entity === 'werkzeug_ausgeben'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'werkzeug_ausgeben', record: r }); }}
          werkzeugeList={(data as any).werkzeuge ?? []}
          mitarbeiterList={(data as any).mitarbeiter ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}