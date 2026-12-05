import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  Mail,
  Palette,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { adminFetch } from '../../lib/api';
import {
  ADMIN_TEAM_ROLES,
  AdminTeamRole,
  formatDzd,
  getSaasConfig,
  saveSaasConfig,
} from '../../shared/domain';
import {
  CodBundleTierConfig,
  DEFAULT_COD_BUNDLES_CONFIG,
  DEFAULT_STORE_THEME_CONFIG,
  HomeSectionId,
  StoreThemeConfig,
} from '../../types';
import { BrandLogo } from '../BrandLogo';
import {
  HOME_THEME_PRESETS,
  mergeCodBundlesConfig,
  mergeStoreThemeConfig,
  STORE_ACCENT_COLORS,
  STORE_SURFACE_MODES,
} from '../store/StoreHome';

// ---------------------------------------------------------------------------
// 8 & 9. CARRIERS + 58-WILAYA SHIPPING RATES
// ---------------------------------------------------------------------------
export function AdminCarriersAndRates({
  carriers,
  shippingRates,
  onRefresh,
}: {
  carriers: any[];
  shippingRates: any[];
  onRefresh: () => void;
}) {
  const [selectedCarrierId, setSelectedCarrierId] = useState<number>(carriers[0]?.id || 0);
  const [wilayaSearch, setWilayaSearch] = useState('');
  const [rateEdits, setRateEdits] = useState<
    Record<number, { homePriceDzd: number; stopDeskPriceDzd: number; estimatedDays: string; isActive: boolean }>
  >({});
  const [savingRateId, setSavingRateId] = useState<number | null>(null);
  const [savedRateId, setSavedRateId] = useState<number | null>(null);
  const [shippingPricesEnabled, setShippingPricesEnabled] = useState<boolean>(
    () => getSaasConfig().shippingPricesEnabled !== false,
  );
  const [busyAction, setBusyAction] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Add carrier form
  const [carrierName, setCarrierName] = useState('');
  const [apiProvider, setApiProvider] = useState('manual');
  const [apiEndpoint, setApiEndpoint] = useState('');
  const [addingCarrier, setAddingCarrier] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCarrierId = selectedCarrierId || carriers[0]?.id || 0;
  const activeCarriersCount = carriers.filter((c) => c.isActive).length;

  const filteredRates = useMemo(() => {
    const q = wilayaSearch.trim().toLowerCase();
    return shippingRates
      .filter((r) => r.carrierId === activeCarrierId)
      .filter((r) => !q || `${r.wilayaCode} ${r.wilayaName}`.toLowerCase().includes(q));
  }, [shippingRates, activeCarrierId, wilayaSearch]);

  const handleToggleGlobalShippingPrices = () => {
    const nextVal = !shippingPricesEnabled;
    saveSaasConfig({ shippingPricesEnabled: nextVal });
    setShippingPricesEnabled(nextVal);
    setStatusMsg(
      nextVal
        ? 'Prix des transporteurs activés sur la boutique.'
        : 'Prix des transporteurs désactivés sur toute la boutique (0 DZD facturé).',
    );
  };

  const handleAddCarrier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!carrierName.trim()) return;
    setAddingCarrier(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch<any>('/api/admin/carriers', {
        method: 'POST',
        body: JSON.stringify({
          name: carrierName.trim(),
          apiProvider,
          apiEndpoint: apiEndpoint.trim() || null,
          supportsHome: true,
          supportsStopDesk: true,
          seedDefaultRates: true,
        }),
      });
      setCarrierName('');
      setApiEndpoint('');
      if (res.carrier?.id) setSelectedCarrierId(res.carrier.id);
      setStatusMsg(`Transporteur ${res.carrier?.name || ''} ajouté avec sa grille 58 wilayas.`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAddingCarrier(false);
    }
  };

  const handleSaveRate = async (r: any) => {
    const draft = rateEdits[r.id] || {
      homePriceDzd: r.homePriceDzd,
      stopDeskPriceDzd: r.stopDeskPriceDzd,
      estimatedDays: r.estimatedDays,
      isActive: r.isActive,
    };
    setSavingRateId(r.id);
    setError(null);
    try {
      await adminFetch(`/api/admin/shipping-rates/${r.id}`, {
        method: 'PATCH',
        body: JSON.stringify(draft),
      });
      setSavedRateId(r.id);
      setTimeout(() => setSavedRateId((cur) => (cur === r.id ? null : cur)), 1500);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingRateId(null);
    }
  };

  const toggleCarrierActive = async (c: any) => {
    setBusyAction(true);
    setError(null);
    setStatusMsg(null);
    try {
      const nextActive = !c.isActive;
      await adminFetch(`/api/admin/carriers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      setStatusMsg(
        nextActive
          ? `Transporteur ${c.name} activé.`
          : `Transporteur ${c.name} désactivé (ses prix ne sont plus appliqués).`,
      );
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleSetExclusiveCarrier = async (c: any) => {
    setBusyAction(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch<{ message: string }>(`/api/admin/carriers/${c.id}/set-exclusive`, {
        method: 'POST',
        body: JSON.stringify({ activateRates: true }),
      });
      setSelectedCarrierId(c.id);
      setStatusMsg(res.message || `${c.name} est désormais votre unique transporteur actif.`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleCarrierMode = async (c: any, field: 'supportsHome' | 'supportsStopDesk') => {
    setBusyAction(true);
    setError(null);
    setStatusMsg(null);
    try {
      const nextVal = !c[field];
      await adminFetch(`/api/admin/carriers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ [field]: nextVal }),
      });
      const label = field === 'supportsHome' ? 'Livraison à Domicile' : 'Bureau Stop Desk';
      setStatusMsg(`${c.name} : mode « ${label} » ${nextVal ? 'activé' : 'désactivé'}.`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleDeleteCarrier = async (c: any) => {
    setBusyAction(true);
    setError(null);
    setStatusMsg(null);
    try {
      await adminFetch(`/api/admin/carriers/${c.id}`, { method: 'DELETE' });
      setStatusMsg(`Transporteur ${c.name} supprimé.`);
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleBulkRatesAction = async (
    carrierId: number,
    action: 'deactivate_all' | 'activate_all' | 'zero_prices',
  ) => {
    if (!carrierId) return;
    setBusyAction(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch<{ message: string }>(
        `/api/admin/carriers/${carrierId}/bulk-rates`,
        {
          method: 'POST',
          body: JSON.stringify({ action }),
        },
      );
      setRateEdits({});
      setStatusMsg(res.message || 'Grille 58 wilayas mise à jour.');
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleGlobalBulkAction = async (
    action: 'deactivate_all_carriers' | 'deactivate_all_prices' | 'activate_all_prices',
  ) => {
    setBusyAction(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch<{ message: string }>('/api/admin/carriers/bulk-all', {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      if (action === 'deactivate_all_prices') {
        saveSaasConfig({ shippingPricesEnabled: false });
        setShippingPricesEnabled(false);
      } else if (action === 'activate_all_prices') {
        saveSaasConfig({ shippingPricesEnabled: true });
        setShippingPricesEnabled(true);
      }
      setRateEdits({});
      setStatusMsg(res.message || 'Opération globale effectuée.');
      onRefresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusyAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
      )}
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
          <span className="font-semibold">{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} className="underline font-bold">
            OK
          </button>
        </div>
      )}

      {/* Global Carrier Prices & Exclusive Mode Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
              2FP WilayaConnect · Contrôle des Transporteurs &amp; Tarifs
            </span>
            <span className="text-xs text-slate-300">
              {activeCarriersCount} transporteur(s) actif(s)
            </span>
          </div>
          <h3 className="font-display font-bold text-base">
            Activez uniquement votre société de livraison ou désactivez les prix des transporteurs
          </h3>
          <p className="text-xs text-slate-300">
            Cliquez sur <strong>« Activer uniquement »</strong> sur le transporteur avec lequel vous travaillez pour
            désactiver automatiquement les autres, activez/désactivez les modes <strong>Domicile</strong> et{' '}
            <strong>Stop Desk</strong>, ou désactivez tous les prix de livraison en un clic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleGlobalShippingPrices}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
              shippingPricesEnabled
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-red-600 hover:bg-red-700 text-white'
            }`}
          >
            {shippingPricesEnabled ? (
              <>
                <Power className="w-3.5 h-3.5" />
                <span>Prix Transporteurs : ACTIVÉS (Désactiver)</span>
              </>
            ) : (
              <>
                <PowerOff className="w-3.5 h-3.5" />
                <span>Prix Transporteurs : DÉSACTIVÉS (Réactiver)</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => handleGlobalBulkAction('deactivate_all_prices')}
            className="px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
          >
            Désactiver tous les prix (0 DZD)
          </button>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => handleGlobalBulkAction('deactivate_all_carriers')}
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold"
          >
            Désactiver tous les transporteurs
          </button>
        </div>
      </div>

      {/* Carriers section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddCarrier}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-blue-700" />
            <h3 className="font-display font-semibold text-base text-slate-900">
              Ajouter un transporteur
            </h3>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nom du transporteur *</label>
            <input
              required
              value={carrierName}
              onChange={(e) => setCarrierName(e.target.value)}
              placeholder="Ex. Yalidine, ZR Express, Kazitour..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mode de connexion</label>
            <select
              value={apiProvider}
              onChange={(e) => setApiProvider(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option value="manual">Manuel (Grille tarifaire gérée ici)</option>
              <option value="yalidine_future">Connecteur API Yalidine</option>
              <option value="zrexpress_future">Connecteur API ZR Express</option>
              <option value="custom_api">Connecteur API personnalisé</option>
            </select>
          </div>
          {apiProvider !== 'manual' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Endpoint API (optionnel)</label>
              <input
                value={apiEndpoint}
                onChange={(e) => setApiEndpoint(e.target.value)}
                placeholder="https://api.transporteur.dz/..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono"
              />
            </div>
          )}
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Les 58 wilayas sont générées à 0 DZD afin que vous saisissiez uniquement vos tarifs officiels vérifiés.
          </p>
          <button
            type="submit"
            disabled={addingCarrier}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{addingCarrier ? 'Création...' : 'Créer le transporteur'}</span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {carriers.map((c) => {
            const isExclusive = Boolean(c.isActive) && activeCarriersCount === 1;
            return (
              <div
                key={c.id}
                className={`bg-white border rounded-xl p-4 space-y-3 ${
                  activeCarrierId === c.id ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-display font-semibold text-sm text-slate-900">{c.name}</p>
                      <span className="text-[11px] font-mono text-slate-500">({c.code})</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isExclusive
                            ? 'bg-emerald-700 text-white'
                            : c.isActive
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {isExclusive ? 'UNIQUE ACTIF ★' : c.isActive ? 'ACTIF' : 'DÉSACTIVÉ'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Cliquez sur les modes ci-dessous pour activer ou désactiver Domicile / Stop Desk pour ce transporteur.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!isExclusive && (
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={() => handleSetExclusiveCarrier(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                        title="Active uniquement ce transporteur et désactive tous les autres"
                      >
                        <Star className="w-3.5 h-3.5 fill-white" />
                        <span>Activer uniquement</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedCarrierId(c.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        activeCarrierId === c.id
                          ? 'bg-blue-700 text-white'
                          : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Grille 58 wilayas
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => toggleCarrierActive(c)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        c.isActive
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {c.isActive ? 'Désactiver' : 'Activer'}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleDeleteCarrier(c)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50"
                      title="Supprimer ce transporteur"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Delivery Mode Switches: Domicile & Stop Desk + Quick Rate Deactivation */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600">Modes de transport :</span>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleToggleCarrierMode(c, 'supportsHome')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        c.supportsHome !== false
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                      }`}
                    >
                      Livraison à Domicile : {c.supportsHome !== false ? 'Activé' : 'Désactivé'}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleToggleCarrierMode(c, 'supportsStopDesk')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                        c.supportsStopDesk !== false
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                      }`}
                    >
                      Bureau Stop Desk : {c.supportsStopDesk !== false ? 'Activé' : 'Désactivé'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleBulkRatesAction(c.id, 'deactivate_all')}
                      className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold"
                    >
                      Désactiver prix 58 wilayas
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handleBulkRatesAction(c.id, 'activate_all')}
                      className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[11px] font-bold"
                    >
                      Réactiver prix 58 wilayas
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 58-Wilaya Editable Rates Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-semibold text-base text-slate-900">
              Tarifs de livraison — {carriers.find((c) => c.id === activeCarrierId)?.name || 'Transporteur'}
            </h3>
            <p className="text-xs text-slate-500">
              Modifiez directement vos tarifs À domicile et STOP DESK en DZD ou désactivez tous les prix en 1 clic.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCarrierId > 0 && (
              <>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleBulkRatesAction(activeCarrierId, 'deactivate_all')}
                  className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold"
                >
                  Tout désactiver (58 Wilayas)
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleBulkRatesAction(activeCarrierId, 'zero_prices')}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Mettre tous les prix à 0 DZD
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => handleBulkRatesAction(activeCarrierId, 'activate_all')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold"
                >
                  Tout réactiver (58 Wilayas)
                </button>
              </>
            )}
            <div className="relative w-56">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={wilayaSearch}
                onChange={(e) => setWilayaSearch(e.target.value)}
                placeholder="Rechercher une wilaya..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 sticky top-0">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Wilaya</th>
                <th className="py-2.5 px-4 font-semibold">À domicile (DZD)</th>
                <th className="py-2.5 px-4 font-semibold">STOP DESK (DZD)</th>
                <th className="py-2.5 px-4 font-semibold">Délai estimé</th>
                <th className="py-2.5 px-4 font-semibold">Actif</th>
                <th className="py-2.5 px-4 font-semibold text-right">Enregistrer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRates.map((r) => {
                const draft = rateEdits[r.id] || {
                  homePriceDzd: r.homePriceDzd,
                  stopDeskPriceDzd: r.stopDeskPriceDzd,
                  estimatedDays: r.estimatedDays,
                  isActive: r.isActive,
                };
                return (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2 px-4 text-xs font-medium text-slate-900">
                      <span className="font-mono text-slate-400 mr-1.5">{r.wilayaCode}</span>
                      {r.wilayaName}
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="number"
                        min={0}
                        value={draft.homePriceDzd}
                        onChange={(e) =>
                          setRateEdits((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, homePriceDzd: Number(e.target.value) },
                          }))
                        }
                        className="w-28 px-2.5 py-1 text-xs rounded border border-slate-300 font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="number"
                        min={0}
                        value={draft.stopDeskPriceDzd}
                        onChange={(e) =>
                          setRateEdits((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, stopDeskPriceDzd: Number(e.target.value) },
                          }))
                        }
                        className="w-28 px-2.5 py-1 text-xs rounded border border-slate-300 font-mono tabular-nums"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        value={draft.estimatedDays}
                        onChange={(e) =>
                          setRateEdits((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, estimatedDays: e.target.value },
                          }))
                        }
                        className="w-24 px-2.5 py-1 text-xs rounded border border-slate-300"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(e) =>
                          setRateEdits((prev) => ({
                            ...prev,
                            [r.id]: { ...draft, isActive: e.target.checked },
                          }))
                        }
                      />
                    </td>
                    <td className="py-2 px-4 text-right">
                      <button
                        type="button"
                        disabled={savingRateId === r.id}
                        onClick={() => handleSaveRate(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        {savedRateId === r.id ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>OK</span>
                          </>
                        ) : (
                          <>
                            <Save className="w-3.5 h-3.5" />
                            <span>Enregistrer</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 13. SOCIAL LINKS (ADD + EDIT + TOGGLE + DELETE)
// ---------------------------------------------------------------------------
export function AdminSocialLinks({
  socialLinks,
  onRefresh,
}: {
  socialLinks: any[];
  onRefresh: () => void;
}) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [platform, setPlatform] = useState('instagram');
  const [label, setLabel] = useState('');
  const [urlOrHandle, setUrlOrHandle] = useState('');
  const [pixelId, setPixelId] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const formRef = React.useRef<HTMLFormElement | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setPlatform('instagram');
    setLabel('');
    setUrlOrHandle('');
    setPixelId('');
  };

  const startEdit = (s: any) => {
    setEditingId(s.id);
    setPlatform(s.platform || 'instagram');
    setLabel(s.label || '');
    setUrlOrHandle(s.urlOrHandle || '');
    setPixelId(s.pixelId || '');
    setFeedback(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !urlOrHandle.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      if (editingId !== null) {
        await adminFetch(`/api/admin/social-links/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            platform,
            label: label.trim(),
            urlOrHandle: urlOrHandle.trim(),
            pixelId: pixelId.trim() || null,
          }),
        });
        setFeedback({ type: 'ok', msg: 'Lien du réseau social modifié avec succès.' });
      } else {
        await adminFetch('/api/admin/social-links', {
          method: 'POST',
          body: JSON.stringify({
            platform,
            label: label.trim(),
            urlOrHandle: urlOrHandle.trim(),
            pixelId: pixelId.trim() || null,
          }),
        });
        setFeedback({ type: 'ok', msg: 'Réseau social ajouté avec succès.' });
      }
      resetForm();
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err?.message || 'Erreur lors de l’enregistrement.' });
    } finally {
      setSaving(false);
    }
  };

  const toggleLink = async (s: any) => {
    setFeedback(null);
    try {
      await adminFetch(`/api/admin/social-links/${s.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !s.isActive }),
      });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err?.message || 'Erreur de mise à jour.' });
    }
  };

  const deleteLink = async (id: number) => {
    setFeedback(null);
    try {
      await adminFetch(`/api/admin/social-links/${id}`, { method: 'DELETE' });
      if (editingId === id) resetForm();
      setFeedback({ type: 'ok', msg: 'Lien supprimé.' });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err?.message || 'Erreur lors de la suppression.' });
    }
  };

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className={`lg:col-span-4 bg-white border rounded-xl p-5 space-y-4 h-fit ${
            editingId !== null ? 'border-blue-400 ring-2 ring-blue-100' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-700" />
              <h3 className="font-display font-semibold text-base text-slate-900">
                {editingId !== null ? 'Modifier le réseau social' : 'Ajouter un réseau social'}
              </h3>
            </div>
            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-slate-500 hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" />
                <span>Annuler</span>
              </button>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Plateforme</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
            >
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="tiktok">TikTok</option>
              <option value="snapchat">Snapchat</option>
              <option value="telegram">Telegram</option>
              <option value="youtube">YouTube</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Libellé affiché *</label>
            <input
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ex. Instagram @2freresphone"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">URL ou lien direct *</label>
            <input
              required
              value={urlOrHandle}
              onChange={(e) => setUrlOrHandle(e.target.value)}
              placeholder="https://instagram.com/2freresphone"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pixel ID (optionnel)</label>
            <input
              value={pixelId}
              onChange={(e) => setPixelId(e.target.value)}
              placeholder="Meta Pixel / TikTok Pixel ID"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 font-mono"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className={`flex-1 py-2.5 px-4 rounded-lg text-white text-xs font-semibold ${
                editingId !== null
                  ? 'bg-blue-700 hover:bg-blue-800'
                  : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {saving
                ? 'Enregistrement...'
                : editingId !== null
                  ? 'Enregistrer les modifications'
                  : 'Enregistrer le réseau'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {socialLinks.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Aucun réseau social configuré pour le moment.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-slate-100 md:hidden">
                {socialLinks.map((s) => (
                  <div
                    key={s.id}
                    className={`p-4 space-y-2.5 ${editingId === s.id ? 'bg-blue-50/50' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-slate-900">{s.label}</p>
                        <p className="text-[11px] font-semibold text-slate-400 uppercase">{s.platform}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleLink(s)}
                        className={`px-2.5 py-1 rounded text-xs font-semibold ${
                          s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {s.isActive ? 'Visible' : 'Masqué'}
                      </button>
                    </div>
                    <p className="text-xs text-blue-700 break-all">{s.urlOrHandle}</p>
                    {s.pixelId && (
                      <p className="text-[11px] font-mono text-slate-500">Pixel : {s.pixelId}</p>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => startEdit(s)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Modifier</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLink(s.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Plateforme</th>
                      <th className="py-3 px-4 font-semibold">Lien / Identifiant</th>
                      <th className="py-3 px-4 font-semibold">Pixel</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {socialLinks.map((s) => (
                      <tr
                        key={s.id}
                        className={`hover:bg-slate-50 ${editingId === s.id ? 'bg-blue-50/50' : ''}`}
                      >
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{s.label}</p>
                          <p className="text-xs text-slate-400 uppercase">{s.platform}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-blue-700 break-all">{s.urlOrHandle}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500">{s.pixelId || '—'}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(s)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Modifier</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleLink(s)}
                              className={`px-2.5 py-1 rounded text-xs font-semibold ${
                                s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {s.isActive ? 'Visible' : 'Masqué'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLink(s.id)}
                              className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                              aria-label="Supprimer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 14. GENERAL SETTINGS + DIRECT PLATFORM LOGO UPLOAD + LOW STOCK ALERT CONFIG
// ---------------------------------------------------------------------------
export function AdminSettings({
  settings,
  emailProviderConfigured,
  onRefresh,
}: {
  settings: any;
  emailProviderConfigured: boolean;
  onRefresh: () => void;
}) {
  const [form, setForm] = useState<any>(settings || {});
  const [themeDraft, setThemeDraft] = useState<StoreThemeConfig>(() =>
    mergeStoreThemeConfig(settings?.themeConfig),
  );
  const [savingTheme, setSavingTheme] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [adminsList, setAdminsList] = useState<any[]>([]);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminTeamRole>('confirmateur');
  const [savingAdmin, setSavingAdmin] = useState(false);

  const loadAdmins = React.useCallback(async () => {
    try {
      const res = await adminFetch<{ admins: any[] }>('/api/admin/admins');
      setAdminsList(res.admins || []);
    } catch {
      // ignore initial load error if unauthenticated
    }
  }, []);

  React.useEffect(() => {
    if (settings) {
      setForm(settings);
      setThemeDraft(mergeStoreThemeConfig(settings.themeConfig));
    }
  }, [settings]);

  React.useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    setSavingAdmin(true);
    setFeedback(null);
    try {
      await adminFetch('/api/admin/admins', {
        method: 'POST',
        body: JSON.stringify({
          email: newAdminEmail.trim().toLowerCase(),
          fullName: newAdminName.trim() || 'Membre Équipe 2Frères Phone',
          role: newAdminRole,
        }),
      });
      setNewAdminEmail('');
      setNewAdminName('');
      setFeedback({
        type: 'ok',
        msg: 'Nouveau membre d’équipe (2FP TeamGuard) ajouté avec ses permissions dédiées.',
      });
      await loadAdmins();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message || 'Erreur lors de l’ajout du compte administrateur.' });
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleChangeAdminRole = async (adm: any, role: AdminTeamRole) => {
    setFeedback(null);
    try {
      await adminFetch(`/api/admin/admins/${adm.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setFeedback({ type: 'ok', msg: `Rôle mis à jour pour ${adm.email}.` });
      await loadAdmins();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message });
    }
  };

  const handleToggleAdmin = async (adm: any) => {
    setFeedback(null);
    try {
      await adminFetch(`/api/admin/admins/${adm.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !adm.isActive }),
      });
      await loadAdmins();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message });
    }
  };

  const handleDeleteAdmin = async (adm: any) => {
    setFeedback(null);
    try {
      await adminFetch(`/api/admin/admins/${adm.id}`, { method: 'DELETE' });
      setFeedback({ type: 'ok', msg: `Accès supprimé pour ${adm.email}.` });
      await loadAdmins();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message });
    }
  };

  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    setUploadingLogo(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', 'logo');
      const res = await adminFetch<{ url: string }>('/api/admin/media/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((prev: any) => ({ ...prev, logoUrl: res.url }));
      setFeedback({
        type: 'ok',
        msg: 'Logo de la plateforme téléversé et appliqué sur toute la boutique et l’administration.',
      });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message || 'Erreur lors du téléversement du logo.' });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ logoUrl: null }),
      });
      setForm((prev: any) => ({ ...prev, logoUrl: null }));
      setFeedback({ type: 'ok', msg: 'Logo retiré. Le nom texte 2Frères Phone est affiché par défaut.' });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message });
    } finally {
      setSaving(false);
    }
  };

  const [uploadingHomeSlot, setUploadingHomeSlot] = useState<string | null>(null);

  const handleUploadHomeVisual = async (
    slotKind: 'home_hero' | 'home_cat_accessories' | 'home_cat_gaming' | 'home_cat_digital',
    file: File | undefined,
  ) => {
    if (!file) return;
    setUploadingHomeSlot(slotKind);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('kind', slotKind);
      const res = await adminFetch<{ url: string; homeVisuals?: any }>('/api/admin/media/upload', {
        method: 'POST',
        body: fd,
      });
      if (res.homeVisuals) {
        setForm((prev: any) => ({ ...prev, homeVisuals: res.homeVisuals }));
      }
      setFeedback({
        type: 'ok',
        msg: 'Photo de la page d’accueil téléversée et mise à jour en direct.',
      });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message || 'Erreur lors du téléversement de la photo.' });
    } finally {
      setUploadingHomeSlot(null);
    }
  };

  const handleSetHomeVisualUrl = async (
    slotKind: 'home_hero' | 'home_cat_accessories' | 'home_cat_gaming' | 'home_cat_digital',
    url: string | null,
  ) => {
    setUploadingHomeSlot(slotKind);
    setFeedback(null);
    try {
      const res = await adminFetch<{ homeVisuals: any }>('/api/admin/home-visuals', {
        method: 'POST',
        body: JSON.stringify({ kind: slotKind, url }),
      });
      setForm((prev: any) => ({ ...prev, homeVisuals: res.homeVisuals }));
      setFeedback({
        type: 'ok',
        msg: url
          ? 'Photo de la page d’accueil mise à jour.'
          : 'Photo de la page d’accueil réinitialisée par défaut.',
      });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message || 'Erreur lors de la mise à jour.' });
    } finally {
      setUploadingHomeSlot(null);
    }
  };

  const homeVisualSlots: {
    kind: 'home_hero' | 'home_cat_accessories' | 'home_cat_gaming' | 'home_cat_digital';
    label: string;
    subtitle: string;
    currentUrl: string | null;
    defaultUrl: string;
  }[] = [
    {
      kind: 'home_hero',
      label: '1. Bannière Principale (Hero Accueil)',
      subtitle: 'Grande photo affichée à droite du titre principal en haut de la page d’accueil',
      currentUrl: form.homeVisuals?.heroImageUrl || null,
      defaultUrl: '/src/assets/images/hero_2freres_tech_1795096637447.jpg',
    },
    {
      kind: 'home_cat_accessories',
      label: '2. Rayon : Accessoires téléphoniques',
      subtitle: 'Carte n°1 de la section « Nos rayons » (Coques, chargeurs, écouteurs...)',
      currentUrl: form.homeVisuals?.catAccessoriesImageUrl || null,
      defaultUrl: '/src/assets/images/cat_phone_accessories_1795096637386.jpg',
    },
    {
      kind: 'home_cat_gaming',
      label: '3. Rayon : Jeux vidéo & Gaming',
      subtitle: 'Carte n°2 de la section « Nos rayons » (PlayStation, Xbox, manettes...)',
      currentUrl: form.homeVisuals?.catGamingImageUrl || null,
      defaultUrl: '/src/assets/images/cat_gaming_console_1795096637263.jpg',
    },
    {
      kind: 'home_cat_digital',
      label: '4. Rayon : Abonnements numériques',
      subtitle: 'Carte n°3 de la section « Nos rayons » (Netflix 4K, Snapchat+, cartes...)',
      currentUrl: form.homeVisuals?.catDigitalImageUrl || null,
      defaultUrl: '/src/assets/images/cat_digital_cards_1795096637686.jpg',
    },
  ];

  const studioPresetOptions = [
    { label: 'Pack High-Tech & Manette (Défaut Hero)', url: '/src/assets/images/hero_2freres_tech_1795096637447.jpg' },
    { label: 'Accessoires Téléphonie (Défaut Rayon 1)', url: '/src/assets/images/cat_phone_accessories_1795096637386.jpg' },
    { label: 'Gaming & Manettes Console (Défaut Rayon 2)', url: '/src/assets/images/cat_gaming_console_1795096637263.jpg' },
    { label: 'Cartes & Abonnements Numériques (Défaut Rayon 3)', url: '/src/assets/images/cat_digital_cards_1795096637686.jpg' },
    { label: 'Coques MagSafe & Silicone Studio', url: '/src/assets/images/real_phone_case_studio_1796241460116.jpg' },
    { label: 'Verre Trempé 9H Studio', url: '/src/assets/images/real_tempered_glass_studio_1796241462678.jpg' },
    { label: 'Chargeur Rapide USB-C PD Studio', url: '/src/assets/images/real_fast_charger_studio_1796241464184.jpg' },
    { label: 'Câble USB-C Tressé Studio', url: '/src/assets/images/real_usbc_cable_studio_1796241464157.jpg' },
    { label: 'Écouteurs Bluetooth & PowerBank Studio', url: '/src/assets/images/prod_earbuds_powerbank_1795096637141.jpg' },
    { label: 'Écouteurs Filaires Studio', url: '/src/assets/images/real_wired_earphones_studio_1796241464427.jpg' },
    { label: 'Support Smartphone Magnétique Studio', url: '/src/assets/images/real_phone_holder_watch_studio_1796241465850.jpg' },
  ];

  const handleSaveThemeConfig = async (
    customNext?: StoreThemeConfig,
    customFeedbackMsg?: string,
  ) => {
    const payload = customNext || themeDraft;
    setSavingTheme(true);
    setFeedback(null);
    try {
      const res = await adminFetch<{ themeConfig: StoreThemeConfig }>('/api/admin/store-theme', {
        method: 'POST',
        body: JSON.stringify({ themeConfig: payload }),
      });
      const merged = mergeStoreThemeConfig(res.themeConfig || payload);
      setThemeDraft(merged);
      setForm((prev: any) => ({ ...prev, themeConfig: merged }));
      saveSaasConfig({ quantityBundlesEnabled: merged.codBundles.enabled });
      setFeedback({
        type: 'ok',
        msg:
          customFeedbackMsg ||
          'Thème de la page d’accueil, remises spéciales COD, couleurs globales et étages enregistrés avec succès.',
      });
      onRefresh();
    } catch (err: any) {
      setFeedback({
        type: 'err',
        msg: err?.message || 'Erreur lors de la sauvegarde de la configuration.',
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const handleUpdateBundleTier = (
    tierId: 1 | 2 | 3,
    patch: Partial<CodBundleTierConfig>,
  ) => {
    setThemeDraft((prev) => {
      const currentBundles = mergeCodBundlesConfig(prev.codBundles);
      return {
        ...prev,
        codBundles: {
          ...currentBundles,
          tiers: currentBundles.tiers.map((t) =>
            t.id === tierId ? { ...t, ...patch } : t,
          ) as [CodBundleTierConfig, CodBundleTierConfig, CodBundleTierConfig],
        },
      };
    });
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const order = [...themeDraft.sectionOrder];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= order.length) return;
    const temp = order[index];
    order[index] = order[targetIdx];
    order[targetIdx] = temp;
    setThemeDraft((prev) => ({ ...prev, sectionOrder: order }));
  };

  const handleToggleSection = (sectionId: HomeSectionId) => {
    setThemeDraft((prev) => ({
      ...prev,
      enabledSections: {
        ...prev.enabledSections,
        [sectionId]: prev.enabledSections[sectionId] === false,
      },
    }));
  };

  const sectionMetaLabels: Record<HomeSectionId, { title: string; subtitle: string }> = {
    promo_bar: {
      title: 'Bandeau d’annonce supérieur (Livraison 58 Wilayas & Offres)',
      subtitle: 'Barre colorée tout en haut de la page d’accueil',
    },
    hero: {
      title: 'Bannière Principale (Hero Accueil)',
      subtitle: 'Grand bloc de présentation avec titre, recherche et photo principale',
    },
    collections: {
      title: 'Nos 3 Rayons (Accessoires, Gaming, Abonnements)',
      subtitle: 'Les 3 grandes cartes visuelles des pôles de la boutique',
    },
    featured_strip: {
      title: 'Sélection Vedette & Meilleures Ventes',
      subtitle: 'Mise en avant directe des produits vedettes en haut du catalogue',
    },
    catalog_grid: {
      title: 'Grille Catalogue Complète Paginée',
      subtitle: 'Tous les produits de la boutique avec pagination par page',
    },
    trust_banner: {
      title: 'Bloc Garanties Paiement à la livraison (COD) & Contact WhatsApp',
      subtitle: 'Cartes de réassurance client et bouton WhatsApp en bas de page',
    },
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          storeName: form.storeName,
          tagline: form.tagline,
          whatsappPhone: form.whatsappPhone,
          supportEmail: form.supportEmail,
          adminAlertEmail: form.adminAlertEmail,
          defaultLowStockThreshold: Number(form.defaultLowStockThreshold ?? 10),
          storeAddress: form.storeAddress,
          codEnabled: Boolean(form.codEnabled),
          digitalOrderNote: form.digitalOrderNote,
        }),
      });
      setFeedback({ type: 'ok', msg: 'Paramètres généraux enregistrés avec succès.' });
      onRefresh();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message || 'Erreur lors de la sauvegarde.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* OFFRES PACKS & REMISES SPÉCIALES QUANTITÉ (COD) — ACTIVER / DÉSACTIVER & MODIFIER LES % */}
      <div className="bg-white border-2 border-blue-200 rounded-xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Star className="w-5 h-5 text-blue-700" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Offres Packs &amp; Remises Spéciales Quantité (COD)
              </h3>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  themeDraft.codBundles.enabled
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                <Power className="w-3 h-3" />
                <span>{themeDraft.codBundles.enabled ? 'ACTIVÉES' : 'DÉSACTIVÉES'}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Activez ou désactivez les remises spéciales par quantité sur les fiches produits en 1 clic, et personnalisez librement les pourcentages (<strong>-10%</strong>, <strong>-15%</strong>...), les libellés, les badges et l’option <strong>Livraison Offerte (0 DZD)</strong> de chaque pack.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingTheme}
              onClick={() => {
                const nextEnabled = !themeDraft.codBundles.enabled;
                const nextDraft: StoreThemeConfig = {
                  ...themeDraft,
                  codBundles: {
                    ...themeDraft.codBundles,
                    enabled: nextEnabled,
                  },
                };
                handleSaveThemeConfig(
                  nextDraft,
                  nextEnabled
                    ? 'Remises spéciales Packs COD réactivées sur toutes les fiches produits.'
                    : 'Remises spéciales Packs COD désactivées sur toutes les fiches produits.',
                );
              }}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold shadow-xs transition-colors ${
                themeDraft.codBundles.enabled
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {themeDraft.codBundles.enabled ? (
                <>
                  <PowerOff className="w-4 h-4" />
                  <span>Désactiver les remises spéciales</span>
                </>
              ) : (
                <>
                  <Power className="w-4 h-4" />
                  <span>Réactiver les remises spéciales</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={savingTheme}
              onClick={() =>
                handleSaveThemeConfig(
                  {
                    ...themeDraft,
                    codBundles: DEFAULT_COD_BUNDLES_CONFIG,
                  },
                  'Offres Packs & Remises Quantité COD réinitialisées par défaut (1x Standard, 2x -10%, 3x -15% + Livraison Offerte).',
                )
              }
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Par défaut</span>
            </button>

            <button
              type="button"
              disabled={savingTheme}
              onClick={() =>
                handleSaveThemeConfig(
                  undefined,
                  'Modifications des Offres Packs & Remises Quantité COD enregistrées avec succès.',
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>{savingTheme ? 'Enregistrement...' : 'Enregistrer les remises'}</span>
            </button>
          </div>
        </div>

        {/* Section Titles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Titre de la section sur la fiche produit
            </label>
            <input
              value={themeDraft.codBundles.sectionTitle}
              onChange={(e) =>
                setThemeDraft((prev) => ({
                  ...prev,
                  codBundles: {
                    ...prev.codBundles,
                    sectionTitle: e.target.value,
                  },
                }))
              }
              placeholder="Offres Packs & Remises Quantité (COD)"
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Sous-titre affiché à droite
            </label>
            <input
              value={themeDraft.codBundles.sectionSubtitle}
              onChange={(e) =>
                setThemeDraft((prev) => ({
                  ...prev,
                  codBundles: {
                    ...prev.codBundles,
                    sectionSubtitle: e.target.value,
                  },
                }))
              }
              placeholder="Achetez plus, économisez plus"
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300"
            />
          </div>
        </div>

        {/* 3 Editable Pack Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {themeDraft.codBundles.tiers.map((tier) => {
            const samplePriceDzd = 3500;
            const previewUnitDzd = Math.round(
              (samplePriceDzd * (100 - tier.discountPercent)) / 100,
            );
            const headingPreview =
              tier.discountPercent > 0 && !tier.title.includes('%')
                ? `${tier.title} (-${tier.discountPercent}%)`
                : tier.title;
            return (
              <div
                key={tier.id}
                className={`p-4 rounded-xl border-2 space-y-3 transition-all ${
                  tier.enabled && themeDraft.codBundles.enabled
                    ? 'border-blue-200 bg-slate-50/70'
                    : 'border-slate-200 bg-slate-100/60 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <span className="font-display font-bold text-xs text-slate-900">
                    Palier Pack #{tier.id}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateBundleTier(tier.id, { enabled: !tier.enabled })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                      tier.enabled
                        ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    <span>{tier.enabled ? 'Palier Activé' : 'Palier Désactivé'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Quantité (unités)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={tier.quantity}
                      onChange={(e) =>
                        handleUpdateBundleTier(tier.id, {
                          quantity: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Remise spéciale (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={tier.discountPercent}
                        onChange={(e) =>
                          handleUpdateBundleTier(tier.id, {
                            discountPercent: Math.max(
                              0,
                              Math.min(90, Number(e.target.value) || 0),
                            ),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border border-slate-300 bg-white pr-6"
                      />
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        %
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Titre du palier
                  </label>
                  <input
                    value={tier.title}
                    onChange={(e) =>
                      handleUpdateBundleTier(tier.id, { title: e.target.value })
                    }
                    placeholder="Ex: 2 Unités"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Badge affiché à droite
                  </label>
                  <input
                    value={tier.badge}
                    onChange={(e) =>
                      handleUpdateBundleTier(tier.id, { badge: e.target.value })
                    }
                    placeholder="Ex: Standard, Populaire, Livraison Offerte"
                    className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tier.freeShipping}
                    onChange={(e) =>
                      handleUpdateBundleTier(tier.id, { freeShipping: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Livraison Offerte (0 DZD) sur ce pack</span>
                </label>

                {/* Live Card Preview (example 3 500 DZD) */}
                <div className="pt-2 border-t border-slate-200">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
                    Aperçu client (ex. article à 3 500 DZD)
                  </p>
                  <div className="p-2.5 rounded-xl border-2 border-blue-600/70 bg-white">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-slate-900">{headingPreview}</span>
                      {tier.badge && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            tier.freeShipping || tier.id === 3
                              ? 'bg-emerald-600 text-white'
                              : tier.id === 2
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {tier.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-xs font-semibold text-slate-700">
                      {tier.quantity > 1 || tier.discountPercent > 0
                        ? `${formatDzd(previewUnitDzd)} / u.`
                        : formatDzd(previewUnitDzd)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PLATFORM LOGO UPLOADER CARD */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-700" />
              <h3 className="font-display font-bold text-base text-slate-900">
                Logo officiel de la plateforme
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Téléversez directement votre logo depuis votre PC ou téléphone. Il est stocké en base de données et affiché automatiquement dans l’en-tête boutique, le pied de page et le back-office.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{uploadingLogo ? 'Téléversement...' : 'Choisir / Téléverser le logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                disabled={uploadingLogo}
                className="hidden"
                onChange={(e) => handleUploadLogo(e.target.files?.[0])}
              />
            </label>
            {form.logoUrl && (
              <button
                type="button"
                disabled={saving}
                onClick={handleRemoveLogo}
                className="px-3 py-2 rounded-lg border border-slate-300 hover:bg-red-50 hover:text-red-600 text-xs font-semibold text-slate-600"
              >
                Retirer
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-xl p-5 bg-white">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-3">
              Aperçu en-tête boutique (fond clair)
            </p>
            <BrandLogo logoUrl={form.logoUrl} storeName={form.storeName || '2Frères Phone'} variant="light" size="lg" />
          </div>
          <div className="border border-slate-800 rounded-xl p-5 bg-slate-900">
            <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-3">
              Aperçu back-office (fond sombre)
            </p>
            <BrandLogo logoUrl={form.logoUrl} storeName={form.storeName || '2Frères Phone'} variant="dark" size="lg" />
          </div>
        </div>
      </div>

      {/* HOMEPAGE PHOTOS CUSTOMIZER (HERO + 3 RAYONS) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-blue-700" />
            <h3 className="font-display font-bold text-base text-slate-900">
              Photos de la page d’accueil (Bannière principale &amp; 3 Rayons)
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Remplacez facilement la grande photo de bannière d’accueil ainsi que les 3 photos des rayons (
            <strong>Accessoires téléphoniques</strong>, <strong>Jeux vidéo &amp; Gaming</strong>,{' '}
            <strong>Abonnements numériques</strong>) en téléversant vos propres photos depuis votre PC ou téléphone.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {homeVisualSlots.map((slot) => {
            const displayUrl = slot.currentUrl || slot.defaultUrl;
            const isUploading = uploadingHomeSlot === slot.kind;
            return (
              <div
                key={slot.kind}
                className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-200 relative overflow-hidden">
                  <img
                    src={displayUrl}
                    alt={slot.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow ${
                      slot.currentUrl
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900/80 text-white'
                    }`}
                  >
                    {slot.currentUrl ? 'Photo personnalisée' : 'Photo par défaut'}
                  </span>
                </div>
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="font-display font-bold text-xs text-slate-900">{slot.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{slot.subtitle}</p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{isUploading ? 'Téléversement...' : 'Téléverser une photo'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploadingHomeSlot !== null}
                          className="hidden"
                          onChange={(e) => {
                            handleUploadHomeVisual(slot.kind, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {slot.currentUrl && (
                        <button
                          type="button"
                          disabled={uploadingHomeSlot !== null}
                          onClick={() => handleSetHomeVisualUrl(slot.kind, null)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-red-50 hover:text-red-600 text-xs font-semibold text-slate-600"
                        >
                          Réinitialiser
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Ou choisir une photo studio 2FP :
                      </label>
                      <select
                        value={displayUrl}
                        disabled={uploadingHomeSlot !== null}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          handleSetHomeVisualUrl(
                            slot.kind,
                            nextVal === slot.defaultUrl ? null : nextVal,
                          );
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800"
                      >
                        {studioPresetOptions.map((opt) => (
                          <option key={opt.url} value={opt.url}>
                            {opt.label}
                          </option>
                        ))}
                        {slot.currentUrl &&
                          !studioPresetOptions.some((o) => o.url === slot.currentUrl) && (
                            <option value={slot.currentUrl}>Photo personnalisée actuelle</option>
                          )}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2FP THEMESTUDIO & PAGEBUILDER: HOMEPAGE THEMES, GLOBAL COLORS, SECTIONS ORDER ("ÉTAGES") & TEXTS */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5 text-blue-700" />
              <h3 className="font-display font-bold text-base text-slate-900">
                2FP ThemeStudio &amp; PageBuilder — Thèmes d’Accueil, Couleurs Globales &amp; Étages du Site
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Personnalisez le thème de la page d’accueil, la couleur globale de toute l’interface client, le mode de fond, l’ordre d’affichage des étages (sections) ainsi que tous les textes d’accueil.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={savingTheme}
              onClick={() => handleSaveThemeConfig(DEFAULT_STORE_THEME_CONFIG)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser par défaut</span>
            </button>
            <button
              type="button"
              disabled={savingTheme}
              onClick={() => handleSaveThemeConfig()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{savingTheme ? 'Enregistrement...' : 'Enregistrer le thème & les étages'}</span>
            </button>
          </div>
        </div>

        {/* 1. 6 Homepage Themes Selector */}
        <div className="space-y-3">
          <h4 className="font-display font-bold text-sm text-slate-900">
            1. Thème de la Page d’Accueil (6 mises en page au choix)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {HOME_THEME_PRESETS.map((preset) => {
              const active = themeDraft.homeTheme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setThemeDraft((prev) => ({ ...prev, homeTheme: preset.id }))}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    active
                      ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-xs text-slate-900">
                      {preset.label}
                    </span>
                    {active && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-700 text-white text-[10px] font-bold">
                        Actif
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{preset.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Global Storefront Accent Color Palettes */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h4 className="font-display font-bold text-sm text-slate-900">
            2. Couleur Principale Globale de l’Interface Client (8 palettes)
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {STORE_ACCENT_COLORS.map((c) => {
              const active = themeDraft.accentColor === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setThemeDraft((prev) => ({ ...prev, accentColor: c.id }))}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border border-white/40 shadow-sm"
                    style={{ backgroundColor: c.hex }}
                  />
                  <span className="text-xs font-bold truncate">{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Global Surface Mode, Button Radius & Catalog Grid Layout */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Fond de l’interface client
            </label>
            <select
              value={themeDraft.surfaceMode}
              onChange={(e) =>
                setThemeDraft((prev) => ({
                  ...prev,
                  surfaceMode: e.target.value as StoreThemeConfig['surfaceMode'],
                }))
              }
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              {STORE_SURFACE_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Style des boutons &amp; cartes
            </label>
            <select
              value={themeDraft.buttonRadius}
              onChange={(e) =>
                setThemeDraft((prev) => ({
                  ...prev,
                  buttonRadius: e.target.value as StoreThemeConfig['buttonRadius'],
                }))
              }
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value="rounded">Arrondi Moderne (Standard)</option>
              <option value="pill">Capsule / Sport (Arrondi complet)</option>
              <option value="sharp">Carré &amp; Technique</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Colonnes grille produits (PC)
            </label>
            <select
              value={themeDraft.catalogColumns}
              onChange={(e) =>
                setThemeDraft((prev) => ({
                  ...prev,
                  catalogColumns: Number(e.target.value) === 4 ? 4 : 3,
                }))
              }
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value={3}>3 produits par ligne (Grandes cartes)</option>
              <option value={4}>4 produits par ligne (Catalogue dense)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Produits par page (Accueil)
            </label>
            <select
              value={themeDraft.defaultPageSize}
              onChange={(e) =>
                setThemeDraft((prev) => ({
                  ...prev,
                  defaultPageSize: Number(e.target.value) as 6 | 8 | 9 | 12,
                }))
              }
              className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
            >
              <option value={6}>6 produits par page</option>
              <option value={8}>8 produits par page</option>
              <option value={9}>9 produits par page</option>
              <option value={12}>12 produits par page</option>
            </select>
          </div>
        </div>

        {/* 4. Homepage Sections Order & Visibility ("Modifier l'étage de la page du site") */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-blue-700" />
                <span>3. Étages de la Page d’Accueil (Ordre d’affichage &amp; Visibilité)</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Utilisez les flèches <strong>Monter (↑)</strong> et <strong>Descendre (↓)</strong> pour changer l’ordre des étages de votre page d’accueil, ou masquez un étage en un clic.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {themeDraft.sectionOrder.map((secId, idx) => {
              const meta = sectionMetaLabels[secId] || { title: secId, subtitle: '' };
              const enabled = themeDraft.enabledSections[secId] !== false;
              return (
                <div
                  key={secId}
                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    enabled
                      ? 'bg-slate-50 border-slate-200'
                      : 'bg-slate-100/60 border-slate-200 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{meta.title}</p>
                      <p className="text-[11px] text-slate-500">{meta.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, -1)}
                      title="Monter cet étage"
                      className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5 text-slate-700" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === themeDraft.sectionOrder.length - 1}
                      onClick={() => handleMoveSection(idx, 1)}
                      title="Descendre cet étage"
                      className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-slate-700" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSection(secId)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold ${
                        enabled
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {enabled ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Affiché</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Masqué</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. Customizable Texts for Homepage Sections */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <h4 className="font-display font-bold text-sm text-slate-900">
            4. Textes personnalisés de la Page d’Accueil (Bannière, Rayons &amp; Catalogue)
          </h4>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Texte du Bandeau d’annonce supérieur
            </label>
            <input
              value={themeDraft.promoBarText}
              onChange={(e) =>
                setThemeDraft((prev) => ({ ...prev, promoBarText: e.target.value }))
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Surtitre Bannière Hero
              </label>
              <input
                value={themeDraft.heroBadge}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, heroBadge: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Texte du bouton Bannière Hero
              </label>
              <input
                value={themeDraft.heroCtaLabel}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, heroCtaLabel: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Grand Titre Principal (Hero Accueil)
            </label>
            <input
              value={themeDraft.heroTitle}
              onChange={(e) =>
                setThemeDraft((prev) => ({ ...prev, heroTitle: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm font-semibold rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Sous-titre de la Bannière Principale
            </label>
            <textarea
              rows={2}
              value={themeDraft.heroSubtitle}
              onChange={(e) =>
                setThemeDraft((prev) => ({ ...prev, heroSubtitle: e.target.value }))
              }
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-[11px] font-bold text-slate-700">
                Rayon 1 — Titre &amp; Description
              </label>
              <input
                value={themeDraft.catAccessoriesTitle}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catAccessoriesTitle: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white"
              />
              <textarea
                rows={2}
                value={themeDraft.catAccessoriesDesc}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catAccessoriesDesc: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-[11px] rounded border border-slate-300 bg-white"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-[11px] font-bold text-slate-700">
                Rayon 2 — Titre &amp; Description
              </label>
              <input
                value={themeDraft.catGamingTitle}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catGamingTitle: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white"
              />
              <textarea
                rows={2}
                value={themeDraft.catGamingDesc}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catGamingDesc: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-[11px] rounded border border-slate-300 bg-white"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-[11px] font-bold text-slate-700">
                Rayon 3 — Titre &amp; Description
              </label>
              <input
                value={themeDraft.catDigitalTitle}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catDigitalTitle: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white"
              />
              <textarea
                rows={2}
                value={themeDraft.catDigitalDesc}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catDigitalDesc: e.target.value }))
                }
                className="w-full px-2.5 py-1.5 text-[11px] rounded border border-slate-300 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Titre Étage Sélection Vedette
              </label>
              <input
                value={themeDraft.featuredStripTitle}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, featuredStripTitle: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Titre Étage Grille Catalogue
              </label>
              <input
                value={themeDraft.catalogTitle}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, catalogTitle: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Titre Étage Garanties COD
              </label>
              <input
                value={themeDraft.trustBannerTitle}
                onChange={(e) =>
                  setThemeDraft((prev) => ({ ...prev, trustBannerTitle: e.target.value }))
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              disabled={savingTheme}
              onClick={() => handleSaveThemeConfig()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>
                {savingTheme
                  ? 'Enregistrement...'
                  : 'Enregistrer le thème, les couleurs et les étages'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* GENERAL SETTINGS & LOW STOCK ALERTS FORM */}
      <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h3 className="font-display font-bold text-base text-slate-900">
          Identité boutique, WhatsApp &amp; Alertes stock faible
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nom de la boutique</label>
            <input
              value={form.storeName || ''}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Téléphone WhatsApp commandes</label>
            <input
              value={form.whatsappPhone || ''}
              onChange={(e) => setForm({ ...form, whatsappPhone: e.target.value })}
              placeholder="213550000000"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Slogan / Sous-titre</label>
          <input
            value={form.tagline || ''}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Adresse magasin</label>
            <input
              value={form.storeAddress || ''}
              onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail support client</label>
            <input
              type="email"
              value={form.supportEmail || ''}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>
        </div>

        {/* Low Stock Alert Settings */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-700" />
            <h4 className="font-semibold text-sm text-slate-900">Alertes de stock faible</h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Seuil global par défaut (unités)
              </label>
              <input
                type="number"
                min={0}
                value={form.defaultLowStockThreshold ?? 10}
                onChange={(e) => setForm({ ...form, defaultLowStockThreshold: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Chaque produit peut aussi avoir son propre seuil personnalisé dans sa fiche.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                E-mail destinataire des alertes stock
              </label>
              <input
                type="email"
                value={form.adminAlertEmail || ''}
                onChange={(e) => setForm({ ...form, adminAlertEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              />
            </div>
          </div>

          <div
            className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
              emailProviderConfigured
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {emailProviderConfigured
                ? 'Serveur e-mail configuré : les alertes stock faible sont envoyées automatiquement par e-mail à chaque passage sous le seuil.'
                : 'Envoi e-mail en attente de configuration SMTP/Resend : les alertes apparaissent immédiatement dans le tableau de bord. Ajoutez RESEND_API_KEY ou SMTP_HOST/SMTP_USER/SMTP_PASS dans vos variables d’environnement Vercel pour activer l’envoi réel par e-mail.'}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Message informatif produits numériques (affiché sur la boutique)
          </label>
          <textarea
            rows={2}
            value={form.digitalOrderNote || ''}
            onChange={(e) => setForm({ ...form, digitalOrderNote: e.target.value })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(form.codEnabled)}
            onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })}
          />
          <span>Activer le Paiement à la livraison (COD) comme mode principal</span>
        </label>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}</span>
          </button>
        </div>
      </form>

      {/* Authorized Admin & Team Sub-Accounts Card (2FP TeamGuard) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-700" />
              <span>2FP TeamGuard — Équipe, Co-gérants &amp; Sous-Comptes avec Permissions</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Ajoutez des comptes Google avec des rôles précis : <strong>Super Admin</strong> (accès total + compta),{' '}
              <strong>Confirmateur Centre d’Appel</strong> (uniquement commandes &amp; clients sans accès à la compta) ou{' '}
              <strong>Préparateur / Logistique</strong> (uniquement colis, transporteurs &amp; imprimante).
            </p>
          </div>
        </div>

        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="email"
            required
            value={newAdminEmail}
            onChange={(e) => setNewAdminEmail(e.target.value)}
            placeholder="membre.equipe@gmail.com"
            className="sm:col-span-4 px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
          <input
            type="text"
            value={newAdminName}
            onChange={(e) => setNewAdminName(e.target.value)}
            placeholder="Nom (ex. Confirmateur 1)"
            className="sm:col-span-3 px-3 py-2 text-sm rounded-lg border border-slate-300"
          />
          <select
            value={newAdminRole}
            onChange={(e) => setNewAdminRole(e.target.value as AdminTeamRole)}
            className="sm:col-span-3 px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
          >
            {ADMIN_TEAM_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={savingAdmin}
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{savingAdmin ? 'Ajout...' : 'Ajouter'}</span>
          </button>
        </form>

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Compte Google</th>
                <th className="py-2.5 px-4 font-semibold">Nom</th>
                <th className="py-2.5 px-4 font-semibold">Rôle &amp; Permissions</th>
                <th className="py-2.5 px-4 font-semibold">Statut</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminsList.map((adm) => (
                <tr key={adm.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-900">{adm.email}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{adm.fullName}</td>
                  <td className="py-2.5 px-4">
                    <select
                      value={adm.role || 'super_admin'}
                      onChange={(e) => handleChangeAdminRole(adm, e.target.value as AdminTeamRole)}
                      className="px-2 py-1 text-xs font-semibold rounded border border-slate-300 bg-white"
                    >
                      {ADMIN_TEAM_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                        adm.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {adm.isActive ? 'Actif' : 'Désactivé'}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleAdmin(adm)}
                        className="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
                      >
                        {adm.isActive ? 'Désactiver' : 'Réactiver'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAdmin(adm)}
                        className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                        aria-label="Supprimer cet administrateur"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
