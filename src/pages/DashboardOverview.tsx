import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichWerkzeuge, enrichWerkzeugzuweisungen, enrichWartung } from '@/lib/enrich';
import type { EnrichedWerkzeuge, EnrichedWerkzeugzuweisungen } from '@/types/enriched';
import type { Werkzeuge, Wartung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { WerkzeugeDialog } from '@/components/dialogs/WerkzeugeDialog';
import { WerkzeugzuweisungenDialog } from '@/components/dialogs/WerkzeugzuweisungenDialog';
import { WartungDialog } from '@/components/dialogs/WartungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  AlertCircle, CheckCircle2, Wrench, Package, AlertTriangle, Plus,
  Pencil, Trash2, ArrowRightLeft, Wrench as WrenchIcon, Search,
  User, MapPin, Calendar, ChevronRight, X, RotateCcw
} from 'lucide-react';

// ── Status config ─────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string; icon: React.ReactNode }> = {
  verfuegbar:   { label: 'Verfügbar',   color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500', icon: <CheckCircle2 size={14} className="text-emerald-600 shrink-0" /> },
  ausgegeben:   { label: 'Ausgegeben',  color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-200',       dot: 'bg-blue-500',    icon: <ArrowRightLeft size={14} className="text-blue-600 shrink-0" /> },
  in_wartung:   { label: 'In Wartung',  color: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200',     dot: 'bg-amber-500',   icon: <WrenchIcon size={14} className="text-amber-600 shrink-0" /> },
  defekt:       { label: 'Defekt',      color: 'text-red-700',     bg: 'bg-red-50 border-red-200',         dot: 'bg-red-500',     icon: <AlertTriangle size={14} className="text-red-600 shrink-0" /> },
  ausgesondert: { label: 'Ausgesondert',color: 'text-gray-600',    bg: 'bg-gray-50 border-gray-200',       dot: 'bg-gray-400',    icon: <X size={14} className="text-gray-500 shrink-0" /> },
};
const STATUS_ORDER = ['verfuegbar', 'ausgegeben', 'in_wartung', 'defekt', 'ausgesondert'];

export default function DashboardOverview() {
  const {
    mitarbeiter, lagerorte, werkzeuge, werkzeugzuweisungen, wartung,
    mitarbeiterMap, lagerorteMap, werkzeugeMap,
    loading, error, fetchAll,
  } = useDashboardData();

  // ALL hooks before any early returns
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState<EnrichedWerkzeuge | null>(null);

  // Werkzeuge dialog
  const [werkzeugDialog, setWerkzeugDialog] = useState(false);
  const [editWerkzeug, setEditWerkzeug] = useState<EnrichedWerkzeuge | null>(null);
  const [deleteWerkzeugTarget, setDeleteWerkzeugTarget] = useState<EnrichedWerkzeuge | null>(null);

  // Zuweisung dialog
  const [zuweisungDialog, setZuweisungDialog] = useState(false);
  const [editZuweisung, setEditZuweisung] = useState<EnrichedWerkzeugzuweisungen | null>(null);
  const [deleteZuweisungTarget, setDeleteZuweisungTarget] = useState<EnrichedWerkzeugzuweisungen | null>(null);
  const [quickAssignToolId, setQuickAssignToolId] = useState<string | null>(null);

  // Wartung dialog
  const [wartungDialog, setWartungDialog] = useState(false);
  const [editWartung, setEditWartung] = useState<Wartung | null>(null);
  const [quickWartungToolId, setQuickWartungToolId] = useState<string | null>(null);

  const enrichedWerkzeuge = enrichWerkzeuge(werkzeuge, { lagerorteMap });
  const enrichedWerkzeugzuweisungen = enrichWerkzeugzuweisungen(werkzeugzuweisungen, { werkzeugeMap, mitarbeiterMap });
  const enrichedWartung = enrichWartung(wartung, { werkzeugeMap });

  // Stats
  const stats = useMemo(() => {
    const total = enrichedWerkzeuge.length;
    const verfuegbar = enrichedWerkzeuge.filter(w => w.fields.status?.key === 'verfuegbar').length;
    const ausgegeben = enrichedWerkzeuge.filter(w => w.fields.status?.key === 'ausgegeben').length;
    const inWartung = enrichedWerkzeuge.filter(w => w.fields.status?.key === 'in_wartung').length;
    const defekt = enrichedWerkzeuge.filter(w => w.fields.status?.key === 'defekt').length;
    const totalWert = enrichedWerkzeuge.reduce((sum, w) => sum + (w.fields.anschaffungspreis ?? 0), 0);
    return { total, verfuegbar, ausgegeben, inWartung, defekt, totalWert };
  }, [enrichedWerkzeuge]);

  // Filtered tools
  const filteredTools = useMemo(() => {
    let result = enrichedWerkzeuge;
    if (filterStatus) result = result.filter(w => w.fields.status?.key === filterStatus);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(w =>
        (w.fields.werkzeugname ?? '').toLowerCase().includes(q) ||
        (w.fields.werkzeugnummer ?? '').toLowerCase().includes(q) ||
        (w.fields.hersteller ?? '').toLowerCase().includes(q) ||
        (w.fields.kategorie?.label ?? '').toLowerCase().includes(q) ||
        w.lagerortName.toLowerCase().includes(q)
      );
    }
    // Sort by status order
    return [...result].sort((a, b) => {
      const ai = STATUS_ORDER.indexOf(a.fields.status?.key ?? '');
      const bi = STATUS_ORDER.indexOf(b.fields.status?.key ?? '');
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [enrichedWerkzeuge, filterStatus, search]);

  // Active assignments for selected tool
  const toolAssignments = useMemo(() => {
    if (!selectedTool) return [];
    return enrichedWerkzeugzuweisungen.filter(z => {
      const wId = werkzeugeMap && selectedTool ? z.werkzeugName : null;
      return z.werkzeugName === (selectedTool.fields.werkzeugname ?? selectedTool.fields.werkzeugnummer ?? '');
    });
  }, [selectedTool, enrichedWerkzeugzuweisungen, werkzeugeMap]);

  // Wartung for selected tool
  const toolWartung = useMemo(() => {
    if (!selectedTool) return [];
    return enrichedWartung.filter(w => w.werkzeugName === (selectedTool.fields.werkzeugname ?? selectedTool.fields.werkzeugnummer ?? ''));
  }, [selectedTool, enrichedWartung]);

  // Upcoming maintenance (naechste_wartung in future or overdue)
  const upcomingWartung = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return enrichedWartung
      .filter(w => w.fields.naechste_wartung && w.fields.naechste_wartung >= today)
      .sort((a, b) => (a.fields.naechste_wartung ?? '').localeCompare(b.fields.naechste_wartung ?? ''))
      .slice(0, 5);
  }, [enrichedWartung]);

  const overdueWartung = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return enrichedWartung.filter(w => w.fields.naechste_wartung && w.fields.naechste_wartung < today);
  }, [enrichedWartung]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  // Handlers
  async function handleDeleteWerkzeug() {
    if (!deleteWerkzeugTarget) return;
    await LivingAppsService.deleteWerkzeugeEntry(deleteWerkzeugTarget.record_id);
    setDeleteWerkzeugTarget(null);
    if (selectedTool?.record_id === deleteWerkzeugTarget.record_id) setSelectedTool(null);
    fetchAll();
  }

  async function handleDeleteZuweisung() {
    if (!deleteZuweisungTarget) return;
    await LivingAppsService.deleteWerkzeugzuweisungenEntry(deleteZuweisungTarget.record_id);
    setDeleteZuweisungTarget(null);
    fetchAll();
  }

  const statusGroups = STATUS_ORDER.reduce((acc, key) => {
    acc[key] = filteredTools.filter(w => w.fields.status?.key === key);
    return acc;
  }, {} as Record<string, EnrichedWerkzeuge[]>);
  const noStatus = filteredTools.filter(w => !w.fields.status?.key);

  return (
    <div className="space-y-6">
      {/* ── KPI Row ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard
          title="Gesamt"
          value={String(stats.total)}
          description="Werkzeuge"
          icon={<Package size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Verfügbar"
          value={String(stats.verfuegbar)}
          description="Einsatzbereit"
          icon={<CheckCircle2 size={18} className="text-emerald-600" />}
        />
        <StatCard
          title="Ausgegeben"
          value={String(stats.ausgegeben)}
          description="Im Einsatz"
          icon={<ArrowRightLeft size={18} className="text-blue-600" />}
        />
        <StatCard
          title="In Wartung"
          value={String(stats.inWartung)}
          description={overdueWartung.length > 0 ? `${overdueWartung.length} überfällig` : 'Aktuell'}
          icon={<Wrench size={18} className="text-amber-600" />}
        />
        <StatCard
          title="Inventarwert"
          value={formatCurrency(stats.totalWert)}
          description="Anschaffungspreise"
          icon={<Package size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* ── Main Workspace ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: Tool List (2/3 width) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                placeholder="Werkzeug suchen..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_ORDER.map(key => {
                const cfg = STATUS_CONFIG[key];
                const count = enrichedWerkzeuge.filter(w => w.fields.status?.key === key).length;
                if (count === 0) return null;
                return (
                  <button
                    key={key}
                    onClick={() => setFilterStatus(filterStatus === key ? null : key)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                      filterStatus === key
                        ? `${cfg.bg} ${cfg.color} ring-2 ring-offset-1 ring-current`
                        : 'bg-background border-border text-muted-foreground hover:border-foreground/30'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} shrink-0`} />
                    {cfg.label} ({count})
                  </button>
                );
              })}
              {filterStatus && (
                <button
                  onClick={() => setFilterStatus(null)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border border-border text-muted-foreground hover:border-foreground/30 transition-all"
                >
                  <X size={10} /> Alle
                </button>
              )}
            </div>
            <Button size="sm" onClick={() => { setEditWerkzeug(null); setWerkzeugDialog(true); }} className="shrink-0 h-9">
              <Plus size={15} className="mr-1 shrink-0" />
              <span className="hidden sm:inline">Werkzeug</span>
            </Button>
          </div>

          {/* Tool Cards */}
          <div className="space-y-2">
            {filteredTools.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-xl border border-dashed border-border">
                <Package size={40} className="text-muted-foreground" />
                <div className="text-center">
                  <p className="font-medium text-foreground">Keine Werkzeuge</p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {search || filterStatus ? 'Keine Treffer für diesen Filter.' : 'Füge das erste Werkzeug hinzu.'}
                  </p>
                </div>
                {!search && !filterStatus && (
                  <Button size="sm" variant="outline" onClick={() => { setEditWerkzeug(null); setWerkzeugDialog(true); }}>
                    <Plus size={14} className="mr-1" /> Werkzeug hinzufügen
                  </Button>
                )}
              </div>
            )}
            {filteredTools.map(tool => {
              const statusKey = tool.fields.status?.key ?? '';
              const cfg = STATUS_CONFIG[statusKey] ?? {
                label: tool.fields.status?.label ?? '—', color: 'text-muted-foreground', bg: 'bg-muted/50 border-border', dot: 'bg-muted-foreground', icon: null
              };
              const isSelected = selectedTool?.record_id === tool.record_id;
              return (
                <div
                  key={tool.record_id}
                  onClick={() => setSelectedTool(isSelected ? null : tool)}
                  className={`group rounded-xl border p-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border bg-card hover:border-primary/40 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Status dot */}
                    <div className={`mt-0.5 w-2.5 h-2.5 rounded-full ${cfg.dot} shrink-0`} />

                    {/* Main info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-2 min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate flex-1 min-w-0">
                          {tool.fields.werkzeugname ?? tool.fields.werkzeugnummer ?? 'Unbenannt'}
                        </p>
                        <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color}`}>
                          {cfg.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1">
                        {tool.fields.werkzeugnummer && (
                          <span className="text-xs text-muted-foreground">Nr. {tool.fields.werkzeugnummer}</span>
                        )}
                        {tool.fields.kategorie?.label && (
                          <span className="text-xs text-muted-foreground">{tool.fields.kategorie.label}</span>
                        )}
                        {tool.fields.hersteller && (
                          <span className="text-xs text-muted-foreground">{tool.fields.hersteller}</span>
                        )}
                        {tool.lagerortName && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin size={10} className="shrink-0" /> {tool.lagerortName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                      {statusKey === 'verfuegbar' && (
                        <button
                          title="Ausgeben"
                          onClick={() => {
                            setQuickAssignToolId(tool.record_id);
                            setEditZuweisung(null);
                            setZuweisungDialog(true);
                          }}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          <ArrowRightLeft size={14} />
                        </button>
                      )}
                      <button
                        title="Wartung planen"
                        onClick={() => {
                          setQuickWartungToolId(tool.record_id);
                          setEditWartung(null);
                          setWartungDialog(true);
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-amber-600 hover:bg-amber-50 transition-colors"
                      >
                        <Wrench size={14} />
                      </button>
                      <button
                        title="Bearbeiten"
                        onClick={() => { setEditWerkzeug(tool); setWerkzeugDialog(true); }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        title="Löschen"
                        onClick={() => setDeleteWerkzeugTarget(tool)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <ChevronRight size={14} className={`shrink-0 text-muted-foreground transition-transform ${isSelected ? 'rotate-90' : ''}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Detail Panel + Upcoming Maintenance (1/3 width) */}
        <div className="space-y-4">
          {/* Detail Panel */}
          {selectedTool ? (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              {/* Header */}
              <div className="p-4 border-b border-border bg-muted/30">
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <h3 className="font-bold text-foreground truncate">
                      {selectedTool.fields.werkzeugname ?? selectedTool.fields.werkzeugnummer ?? 'Werkzeug'}
                    </h3>
                    {selectedTool.fields.werkzeugnummer && selectedTool.fields.werkzeugname && (
                      <p className="text-xs text-muted-foreground">Nr. {selectedTool.fields.werkzeugnummer}</p>
                    )}
                  </div>
                  <button onClick={() => setSelectedTool(null)} className="p-1 rounded hover:bg-accent text-muted-foreground shrink-0">
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Details */}
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  {selectedTool.fields.kategorie && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Kategorie</p>
                      <p className="text-sm font-medium">{selectedTool.fields.kategorie.label}</p>
                    </div>
                  )}
                  {selectedTool.fields.hersteller && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Hersteller</p>
                      <p className="text-sm font-medium truncate">{selectedTool.fields.hersteller}</p>
                    </div>
                  )}
                  {selectedTool.fields.seriennummer && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Seriennummer</p>
                      <p className="text-sm font-medium truncate">{selectedTool.fields.seriennummer}</p>
                    </div>
                  )}
                  {selectedTool.fields.anschaffungsdatum && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Anschaffung</p>
                      <p className="text-sm font-medium">{formatDate(selectedTool.fields.anschaffungsdatum)}</p>
                    </div>
                  )}
                  {selectedTool.fields.anschaffungspreis != null && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Wert</p>
                      <p className="text-sm font-medium">{formatCurrency(selectedTool.fields.anschaffungspreis)}</p>
                    </div>
                  )}
                  {selectedTool.lagerortName && (
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Lagerort</p>
                      <p className="text-sm font-medium truncate">{selectedTool.lagerortName}</p>
                    </div>
                  )}
                </div>
                {selectedTool.fields.bemerkungen && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-0.5">Bemerkungen</p>
                    <p className="text-sm text-foreground">{selectedTool.fields.bemerkungen}</p>
                  </div>
                )}

                {/* Quick actions */}
                <div className="flex gap-2 pt-1 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-8 text-xs"
                    onClick={() => {
                      setQuickAssignToolId(selectedTool.record_id);
                      setEditZuweisung(null);
                      setZuweisungDialog(true);
                    }}
                  >
                    <ArrowRightLeft size={12} className="mr-1 shrink-0" /> Ausgeben
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 h-8 text-xs"
                    onClick={() => {
                      setQuickWartungToolId(selectedTool.record_id);
                      setEditWartung(null);
                      setWartungDialog(true);
                    }}
                  >
                    <Wrench size={12} className="mr-1 shrink-0" /> Wartung
                  </Button>
                </div>
              </div>

              {/* Assignments for this tool */}
              <div className="border-t border-border">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Zuweisungen</p>
                  <button
                    onClick={() => {
                      setQuickAssignToolId(selectedTool.record_id);
                      setEditZuweisung(null);
                      setZuweisungDialog(true);
                    }}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus size={11} /> Neu
                  </button>
                </div>
                {toolAssignments.length === 0 ? (
                  <p className="px-4 pb-4 text-xs text-muted-foreground">Keine Zuweisungen</p>
                ) : (
                  <div className="space-y-1 px-4 pb-4">
                    {toolAssignments.map(z => (
                      <div key={z.record_id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/40 group">
                        <User size={13} className="text-muted-foreground mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{z.mitarbeiterName || '—'}</p>
                          <p className="text-xs text-muted-foreground">
                            {z.fields.ausgabedatum ? formatDate(z.fields.ausgabedatum) : '—'}
                            {z.fields.rueckgabedatum ? ` → ${formatDate(z.fields.rueckgabedatum)}` : z.fields.geplante_rueckgabe ? ` (gep. ${formatDate(z.fields.geplante_rueckgabe)})` : ''}
                          </p>
                        </div>
                        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button onClick={() => { setEditZuweisung(z); setQuickAssignToolId(null); setZuweisungDialog(true); }} className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background transition-colors">
                            <Pencil size={11} />
                          </button>
                          <button onClick={() => setDeleteZuweisungTarget(z)} className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors">
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Wartung for this tool */}
              <div className="border-t border-border">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Wartungshistorie</p>
                  <button
                    onClick={() => {
                      setQuickWartungToolId(selectedTool.record_id);
                      setEditWartung(null);
                      setWartungDialog(true);
                    }}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                  >
                    <Plus size={11} /> Neu
                  </button>
                </div>
                {toolWartung.length === 0 ? (
                  <p className="px-4 pb-4 text-xs text-muted-foreground">Keine Wartungseinträge</p>
                ) : (
                  <div className="space-y-1 px-4 pb-4">
                    {toolWartung.slice(0, 5).map(w => (
                      <div key={w.record_id} className="flex items-start gap-2 p-2 rounded-lg bg-muted/40">
                        <WrenchIcon size={13} className="text-amber-600 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{w.fields.wartungstyp?.label ?? '—'}</p>
                          <p className="text-xs text-muted-foreground">
                            {w.fields.wartungsdatum ? formatDate(w.fields.wartungsdatum) : '—'}
                            {w.fields.kosten != null ? ` · ${formatCurrency(w.fields.kosten)}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-muted/20 flex flex-col items-center justify-center py-12 gap-3 text-center px-4">
              <Package size={32} className="text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">Werkzeug auswählen</p>
                <p className="text-xs text-muted-foreground mt-0.5">Klicke auf ein Werkzeug für Details, Zuweisungen und Wartung</p>
              </div>
            </div>
          )}

          {/* Upcoming Maintenance */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2">
                <RotateCcw size={14} className="text-amber-600 shrink-0" />
                <p className="text-sm font-semibold">Nächste Wartungen</p>
              </div>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setQuickWartungToolId(null); setEditWartung(null); setWartungDialog(true); }}>
                <Plus size={12} className="mr-1" /> Neu
              </Button>
            </div>
            {overdueWartung.length > 0 && (
              <div className="px-4 py-2 bg-red-50 border-b border-red-100">
                <p className="text-xs font-medium text-red-700 flex items-center gap-1">
                  <AlertTriangle size={12} className="shrink-0" />
                  {overdueWartung.length} Wartung{overdueWartung.length !== 1 ? 'en' : ''} überfällig
                </p>
              </div>
            )}
            {upcomingWartung.length === 0 ? (
              <p className="px-4 py-6 text-xs text-muted-foreground text-center">Keine geplanten Wartungen</p>
            ) : (
              <div className="divide-y divide-border">
                {upcomingWartung.map(w => {
                  const daysUntil = w.fields.naechste_wartung
                    ? Math.ceil((new Date(w.fields.naechste_wartung).getTime() - Date.now()) / 86400000)
                    : null;
                  const isSoon = daysUntil !== null && daysUntil <= 7;
                  return (
                    <div key={w.record_id} className="flex items-start gap-3 px-4 py-3">
                      <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isSoon ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{w.werkzeugName || '—'}</p>
                        <p className="text-xs text-muted-foreground">{w.fields.wartungstyp?.label ?? '—'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-medium">{w.fields.naechste_wartung ? formatDate(w.fields.naechste_wartung) : '—'}</p>
                        {daysUntil !== null && (
                          <p className={`text-xs ${isSoon ? 'text-amber-600 font-semibold' : 'text-muted-foreground'}`}>
                            in {daysUntil}d
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Dialogs ─────────────────────────────────────────────────────── */}
      <WerkzeugeDialog
        open={werkzeugDialog}
        onClose={() => { setWerkzeugDialog(false); setEditWerkzeug(null); }}
        onSubmit={async (fields) => {
          if (editWerkzeug) {
            await LivingAppsService.updateWerkzeugeEntry(editWerkzeug.record_id, fields);
          } else {
            await LivingAppsService.createWerkzeugeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editWerkzeug?.fields}
        lagerorteList={lagerorte}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeuge']}
      />

      <WerkzeugzuweisungenDialog
        open={zuweisungDialog}
        onClose={() => { setZuweisungDialog(false); setEditZuweisung(null); setQuickAssignToolId(null); }}
        onSubmit={async (fields) => {
          const f = quickAssignToolId
            ? { ...fields, werkzeug: createRecordUrl(APP_IDS.WERKZEUGE, quickAssignToolId) }
            : fields;
          if (editZuweisung) {
            await LivingAppsService.updateWerkzeugzuweisungenEntry(editZuweisung.record_id, f);
          } else {
            await LivingAppsService.createWerkzeugzuweisungenEntry(f);
          }
          fetchAll();
        }}
        defaultValues={
          editZuweisung
            ? editZuweisung.fields
            : quickAssignToolId
              ? { werkzeug: createRecordUrl(APP_IDS.WERKZEUGE, quickAssignToolId) }
              : undefined
        }
        werkzeugeList={werkzeuge}
        mitarbeiterList={mitarbeiter}
        enablePhotoScan={AI_PHOTO_SCAN['Werkzeugzuweisungen']}
      />

      <WartungDialog
        open={wartungDialog}
        onClose={() => { setWartungDialog(false); setEditWartung(null); setQuickWartungToolId(null); }}
        onSubmit={async (fields) => {
          const f = quickWartungToolId
            ? { ...fields, werkzeug: createRecordUrl(APP_IDS.WERKZEUGE, quickWartungToolId) }
            : fields;
          if (editWartung) {
            await LivingAppsService.updateWartungEntry(editWartung.record_id, f);
          } else {
            await LivingAppsService.createWartungEntry(f);
          }
          fetchAll();
        }}
        defaultValues={
          editWartung
            ? editWartung.fields
            : quickWartungToolId
              ? { werkzeug: createRecordUrl(APP_IDS.WERKZEUGE, quickWartungToolId) }
              : undefined
        }
        werkzeugeList={werkzeuge}
        enablePhotoScan={AI_PHOTO_SCAN['Wartung']}
      />

      <ConfirmDialog
        open={!!deleteWerkzeugTarget}
        title="Werkzeug löschen"
        description={`"${deleteWerkzeugTarget?.fields.werkzeugname ?? deleteWerkzeugTarget?.fields.werkzeugnummer ?? 'Dieses Werkzeug'}" wirklich löschen?`}
        onConfirm={handleDeleteWerkzeug}
        onClose={() => setDeleteWerkzeugTarget(null)}
      />

      <ConfirmDialog
        open={!!deleteZuweisungTarget}
        title="Zuweisung löschen"
        description="Diese Zuweisung wirklich löschen?"
        onConfirm={handleDeleteZuweisung}
        onClose={() => setDeleteZuweisungTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <Skeleton className="h-10 rounded-lg" />
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
