import React, { useState, useMemo, useRef, useEffect } from 'react';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, onSnapshot, Timestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import {
  Search,
  Package,
  FlaskConical,
  Layers,
  ChevronRight,
  X,
  ShieldCheck,
  MapPin,
  AlertTriangle,
  Upload,
  FileSpreadsheet,
  Clock,
  AlertCircle,
  TrendingDown,
  Info,
  LayoutGrid,
  List as ListIcon,
  FileDown,
  ArrowRightLeft,
  ArrowUpRight,
  ArrowDownRight,
  PlusCircle,
  MinusCircle,
  UploadCloud,
  Lock,
  Unlock,
  Cloud,
  Factory,
  Database,
  Barcode,
  ThermometerSnowflake,
  Stethoscope,
  Box,
  Syringe,
  Pill,
  ArrowUpDown,
  ChevronUp,
  ChevronDown
} from 'lucide-react';

import { INFO_ADICIONAL } from './productInfo';

const appId = 'visor-stock-chile';

// --- UTILIDADES ---
const formatQty = (num) => {
  if (num === null || num === undefined) return "0";
  return Math.floor(num).toLocaleString('es-CL', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
};

const getMonthsUntil = (dateStr) => {
  if (!dateStr || dateStr === 'S/D') return 999;
  let parts = dateStr.includes('-') ? dateStr.split('-') : dateStr.split('/');
  let expiry;
  try {
    const year = parts[0].length === 4 ? parseInt(parts[0]) : parseInt(parts[2]);
    const month = parts[0].length === 4 ? parseInt(parts[1]) - 1 : parseInt(parts[1]) - 1;
    const day = parts[0].length === 4 ? parseInt(parts[2]) : parseInt(parts[0]);
    expiry = new Date(year, month, day);
    const now = new Date();
    if (isNaN(expiry.getTime())) return 999;
    return (expiry.getFullYear() - now.getFullYear()) * 12 + (expiry.getMonth() - now.getMonth());
  } catch (e) {
    return 999;
  }
};

const parseCSV = (text) => {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
  if (lines.length < 2) return { data: [], error: "El archivo está vacío." };
  const header = lines[0];
  const separator = header.includes(';') ? ';' : ',';
  const result = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const cols = line.split(new RegExp(`${separator}(?=(?:(?:[^"]*"){2})*[^"]*$)`));
    if (cols.length < 4) continue;
    const clean = (val) => val ? val.replace(/^["']|["']$/g, '').trim() : "";
    const rawQty = clean(cols[3]);
    const sanitizedQty = rawQty.replace(/\./g, '').replace(',', '.');

    const rawUbicacion = clean(cols[1]);
    const normalizedUbicacion = rawUbicacion === 'COMER/Stock' ? 'COMERCIAL' :
      rawUbicacion === 'CUARE/Stock' ? 'CUARENTENA' :
        rawUbicacion === 'CENAB/Stock' ? 'CENABAST' : rawUbicacion;

    result.push({
      productoRaw: clean(cols[0]),
      ubicacion: normalizedUbicacion,
      lote: clean(cols[2]),
      stock: parseFloat(sanitizedQty) || 0,
      vencimiento: clean(cols[4]),
      unidadMedida: clean(cols[5]) || 'Unidad(es)'
    });
  }
  return { data: result, error: null };
};

const Modal = ({ product, locFilter, onClose }) => {
  if (!product) return null;
  const [sortConfig, setSortConfig] = useState({ key: 'vencimiento', direction: 'asc' });

  const lotesFiltrados = useMemo(() => {
    let result = [...product.lotes];
    if (locFilter !== 'todas') {
      result = result.filter(l => l.ubicacion === locFilter);
    }

    result.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (sortConfig.key === 'vencimiento') {
        aVal = getMonthsUntil(aVal);
        bVal = getMonthsUntil(bVal);
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [product.lotes, locFilter, sortConfig]);

  const totalStockVistaDetalle = useMemo(() => lotesFiltrados.reduce((acc, l) => acc + l.stock, 0), [lotesFiltrados]);

  const infoExtra = INFO_ADICIONAL[product.id];

  const statsPorUbicacion = useMemo(() => {
    return product.lotes.reduce((acc, l) => {
      const loc = l.ubicacion;
      if (['COMERCIAL', 'CENABAST', 'CUARENTENA'].includes(loc)) {
        acc[loc] = (acc[loc] || 0) + l.stock;
      }
      return acc;
    }, { COMERCIAL: 0, CENABAST: 0, CUARENTENA: 0 });
  }, [product.lotes]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) return <ArrowUpDown size={12} className="opacity-30" />;
    return sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-indigo-600" /> : <ChevronDown size={12} className="text-indigo-600" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md transition-all">
      <div className="bg-white w-full max-w-5xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-300 max-h-[90vh] flex flex-col">
        <div className="relative bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 p-8 flex-shrink-0">
          <button onClick={onClose} className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all hover:rotate-90">
            <X size={20} />
          </button>
          <div className="flex items-center gap-6">
            <div className="bg-gradient-to-tr from-indigo-500 to-blue-400 p-5 rounded-3xl shadow-2xl text-white">
              <FlaskConical size={40} />
            </div>
            <div className="pr-12">
              <span className="text-indigo-400 font-black text-[10px] uppercase tracking-[0.3em] mb-1 block">Ficha Técnica Consolidada</span>
              <h2 className="text-3xl font-black text-white leading-tight break-words">{String(product.nombre)}</h2>
              <div className="flex flex-wrap gap-4 mt-3">
                <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Info size={16} /> ID: {String(product.id)}</div>
                <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Package size={14} /> {String(product.unidadMedida)}</div>
                <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Layers size={14} /> {lotesFiltrados.length} Lotes</div>
                {infoExtra?.bioequivalente === "BE" && (
                  <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold bg-emerald-500/20 px-3 py-1 rounded-full border border-emerald-500/30"><ShieldCheck size={14} /> Bioequivalente</div>
                )}
                {infoExtra?.refrigerado && (
                  <div className="flex items-center gap-2 text-blue-300 text-xs font-bold bg-blue-500/20 px-3 py-1 rounded-full border border-blue-500/30"><ThermometerSnowflake size={14} /> Cadena de Frío</div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="p-8 overflow-y-auto bg-slate-50/30">
          {infoExtra && (
            <div className="mb-10 animate-in slide-in-from-top-4 duration-500">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-1 h-4 bg-indigo-600 rounded-full"></div>
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-600">Especificaciones del Producto</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">Registro ISP</p>
                  <p className="text-sm font-bold text-slate-800 flex items-center gap-2"><Database size={14} className="text-indigo-500" /> {infoExtra.registro}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">Tipo / Envase</p>
                  <p className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    {infoExtra.tipo === "Inyectable" ? <Syringe size={14} className="text-indigo-500" /> :
                      infoExtra.tipo === "Oral" ? <Pill size={14} className="text-indigo-500" /> :
                        <Box size={14} className="text-indigo-500" />}
                    {infoExtra.tipo} {infoExtra.envase !== "NA" ? `(${infoExtra.envase})` : ''}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">Clase Terapéutica</p>
                  <p className="text-sm font-bold text-slate-800 flex items-center gap-2"><Stethoscope size={14} className="text-indigo-500" /> {infoExtra.claseTerapeutica}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">Origen / Planta</p>
                  <p className="text-sm font-bold text-slate-800 flex items-center gap-2"><Factory size={14} className="text-indigo-500" /> {infoExtra.planta}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">EAN13</p>
                  <p className="text-sm font-mono font-bold text-slate-800 flex items-center gap-2"><Barcode size={14} className="text-indigo-500" /> {infoExtra.ean13}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">DUN14 (Corrugado)</p>
                  <p className="text-sm font-mono font-bold text-slate-800 flex items-center gap-2"><Barcode size={14} className="text-indigo-500" /> {infoExtra.dun14}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-4 bg-indigo-600 rounded-full"></div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Resumen de Inventario</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className={`p-6 rounded-3xl border shadow-sm flex items-center gap-4 transition-all ${totalStockVistaDetalle < 100 ? 'bg-red-50 border-red-100' : 'bg-white border-slate-100'}`}>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${totalStockVistaDetalle < 100 ? 'bg-red-500 text-white animate-pulse' : 'bg-indigo-50 text-indigo-600'}`}>
                <TrendingDown size={24} />
              </div>
              <div>
                <p className={`text-[10px] font-black uppercase tracking-widest ${totalStockVistaDetalle < 100 ? 'text-red-500' : 'text-slate-600'}`}>Stock Total</p>
                <p className="text-2xl font-black text-slate-800">{formatQty(totalStockVistaDetalle)}</p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">COMERCIAL</p>
              <p className="text-xl font-black text-slate-800">{formatQty(statsPorUbicacion.COMERCIAL)}</p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">CENABAST</p>
              <p className="text-xl font-black text-slate-800">{formatQty(statsPorUbicacion.CENABAST)}</p>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1">CUARENTENA</p>
              <p className="text-xl font-black text-amber-600">{formatQty(statsPorUbicacion.CUARENTENA)}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-300 overflow-hidden bg-white shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-300">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors group" onClick={() => handleSort('lote')}>
                    <div className="flex items-center gap-2">Lote <SortIcon column="lote" /></div>
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('ubicacion')}>
                    <div className="flex items-center gap-2">Almacén <SortIcon column="ubicacion" /></div>
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest text-right cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('stock')}>
                    <div className="flex items-center justify-end gap-2">Cant. <SortIcon column="stock" /></div>
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest text-right cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('vencimiento')}>
                    <div className="flex items-center justify-end gap-2">Vencimiento <SortIcon column="vencimiento" /></div>
                  </th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {lotesFiltrados.map((l, i) => {
                  const months = getMonthsUntil(l.vencimiento);
                  const isQuarantine = l.ubicacion === 'CUARENTENA';
                  return (
                    <tr key={i} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-8 py-5 font-mono font-bold text-indigo-600">{String(l.lote)}</td>
                      <td className="px-8 py-5 text-xs text-slate-700 font-medium">{String(l.ubicacion)}</td>
                      <td className="px-8 py-5 text-right font-black text-slate-800">{formatQty(l.stock)}</td>
                      <td className="px-8 py-5 text-right text-xs font-black text-slate-700">{String(l.vencimiento || '---')}</td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center">
                          {isQuarantine ? (
                            <div className="flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase"><Lock size={12} /> Cuarentena</div>
                          ) : months <= 12 ? (
                            <div className="px-3 py-1 bg-red-50 text-red-600 rounded-full text-[10px] font-black uppercase animate-pulse">Vence en {months}M</div>
                          ) : (
                            <div className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-black uppercase">Vigente</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="p-8 bg-slate-100/50 border-t flex justify-end">
          <button className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all uppercase tracking-widest text-xs shadow-xl" onClick={onClose}>Cerrar ficha</button>
        </div>
      </div>
    </div>
  );
};

const ProductCard = ({ product, onOpen }) => {
  const isLowStock = product.totalStockVista < 100;
  const isQuarantine = product.lotes.some(l => l.ubicacion === 'CUARENTENA');
  const infoExtra = INFO_ADICIONAL[product.id];

  return (
    <div onClick={() => onOpen(product)} className={`bg-white rounded-[2rem] border-2 overflow-hidden cursor-pointer transition-all group flex flex-col h-full shadow-sm hover:shadow-2xl hover:-translate-y-2 ${isLowStock ? 'border-red-200' : 'border-slate-50'}`}>
      <div className="p-7 flex-grow">
        <div className="flex justify-between items-start mb-5">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">{String(product.id)}</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-black text-slate-600 uppercase">{product.lotes.length} LOTES</span>
              {infoExtra?.bioequivalente === "BE" && <div className="p-1 bg-emerald-500 rounded-md text-white" title="Bioequivalente"><ShieldCheck size={10} /></div>}
              {infoExtra?.refrigerado && <div className="p-1 bg-blue-500 rounded-md text-white" title="Refrigerado"><ThermometerSnowflake size={10} /></div>}
              {infoExtra?.tipo === "Inyectable" && <div className="p-1 bg-indigo-500 rounded-md text-white" title="Inyectable"><Syringe size={10} /></div>}
              {infoExtra?.tipo === "Oral" && <div className="p-1 bg-indigo-500 rounded-md text-white" title="Oral"><Pill size={10} /></div>}
            </div>
          </div>
          {isQuarantine && <div className="p-2 bg-amber-500 rounded-xl text-white shadow-lg" title="Hay lotes en cuarentena"><Lock size={16} /></div>}
        </div>
        <h4 className="font-black text-slate-800 text-lg leading-tight group-hover:text-indigo-600 transition-colors h-14 overflow-hidden line-clamp-2">{String(product.nombre)}</h4>
        <div className="mt-8 flex items-center justify-between border-t border-slate-50 pt-6">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Existencia</span>
            <span className={`text-2xl font-black tracking-tight ${isLowStock ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>{formatQty(product.totalStockVista)}</span>
          </div>
          <div className="flex flex-col text-right">
            <span className="text-[10px] text-slate-600 uppercase font-black tracking-widest">Vencimiento</span>
            <span className="text-xs font-bold text-slate-600">{String(product.nearestExpiry || 'S/D')}</span>
          </div>
        </div>
      </div>
      <div className="px-7 py-4 border-t bg-slate-50/50 flex justify-between items-center group-hover:bg-indigo-50/50 transition-all">
        <span className="text-[10px] font-black text-slate-600 group-hover:text-indigo-600 uppercase">Ver ficha técnica</span>
        <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-600" />
      </div>
    </div>
  );
};

const ProductRow = ({ product, onOpen }) => {
  const isLowStock = product.totalStockVista < 100;
  const isQuarantine = product.lotes.some(l => l.ubicacion === 'CUARENTENA');
  const isNearExpiry = getMonthsUntil(product.nearestExpiry) <= 12;
  const infoExtra = INFO_ADICIONAL[product.id];

  return (
    <tr onClick={() => onOpen(product)} className="hover:bg-indigo-50/30 cursor-pointer border-b border-slate-200 transition-colors group">
      <td className="px-6 py-4 font-mono text-xs font-bold text-slate-600">{String(product.id)}</td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors uppercase">{String(product.nombre)}</span>
          <div className="flex gap-1">
            {infoExtra?.bioequivalente === "BE" && <ShieldCheck size={14} className="text-emerald-500" title="Bioequivalente" />}
            {infoExtra?.refrigerado && <ThermometerSnowflake size={14} className="text-blue-500" title="Refrigerado" />}
            {infoExtra?.tipo === "Inyectable" && <Syringe size={14} className="text-indigo-500" title="Inyectable" />}
            {infoExtra?.tipo === "Oral" && <Pill size={14} className="text-indigo-500" title="Oral" />}
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-center font-black text-xs text-slate-600 uppercase">{product.lotes.length} Registros</td>
      <td className={`px-6 py-4 text-right font-black text-lg ${isLowStock ? 'text-red-600' : 'text-slate-800'}`}>{formatQty(product.totalStockVista)}</td>
      <td className="px-6 py-4 text-right text-xs font-black text-slate-700">{String(product.nearestExpiry || 'S/D')}</td>
      <td className="px-6 py-4">
        <div className="flex justify-center items-center gap-2">
          {isQuarantine && <Lock size={18} className="text-amber-500" title="En Cuarentena" />}
          {isNearExpiry && <AlertTriangle size={18} className="text-amber-500" title="Vencimiento Próximo (<12M)" />}
          {isLowStock && <AlertCircle size={18} className="text-red-600 animate-pulse" title="Stock Crítico (<100)" />}
        </div>
      </td>
    </tr>
  );
};

const DifferenceRow = ({ diff }) => {
  const isNew = diff.type === 'added';
  const isRemoved = diff.type === 'removed';
  const isChanged = diff.type === 'changed';
  const isLiberated = diff.type === 'liberated';
  const deltaColor = diff.delta > 0 ? 'text-emerald-600' : diff.delta < 0 ? 'text-red-600' : 'text-slate-400';
  const deltaIcon = diff.delta > 0 ? <ArrowUpRight size={14} /> : diff.delta < 0 ? <ArrowDownRight size={14} /> : <ArrowRightLeft size={14} />;
  return (
    <tr className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
      <td className="px-6 py-4 font-mono text-[10px] text-slate-400 italic">#{String(diff.id)}</td>
      <td className="px-6 py-4 font-bold text-slate-800 uppercase">{String(diff.nombre)} <span className="block text-[10px] font-mono text-slate-600 font-normal uppercase">Lote: {String(diff.lote)}</span></td>
      <td className="px-6 py-4">
        {isLiberated && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase">Liberado</span>}
        {isNew && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[10px] font-black uppercase">Nuevo</span>}
        {isRemoved && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-black uppercase">Agotado</span>}
        {isChanged && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-black uppercase">Ajuste</span>}
      </td>
      <td className="px-6 py-4 text-right font-bold text-slate-400 line-through text-xs">{isNew ? '0' : formatQty(diff.oldStock)}</td>
      <td className="px-6 py-4 text-right font-black text-slate-800">{isRemoved ? '0' : formatQty(diff.newStock)}</td>
      <td className={`px-6 py-4 text-center font-black ${deltaColor}`}>
        <div className="flex justify-center items-center gap-1">{deltaIcon} {formatQty(Math.abs(diff.delta))}</div>
      </td>
    </tr>
  );
};

export default function App() {
  const [user, setUser] = useState(null);
  const [rawData, setRawData] = useState([]);
  const [previousRawData, setPreviousRawData] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locFilter, setLocFilter] = useState('todas');
  const [expiryAlert, setExpiryAlert] = useState(false);
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [quarantineOnly, setQuarantineOnly] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [viewMode, setViewMode] = useState('list');
  const [sortConfig, setSortConfig] = useState({ key: 'totalStockVista', direction: 'desc' });
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
      } else {
        await signInAnonymously(auth).catch(e => console.error("Auth Error", e));
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const docRef = doc(db, 'artifacts', 'visor-stock-chile', 'public', 'data', 'inventory_collection', 'state_document');
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const currentStock = Array.isArray(data.currentStock) ? data.currentStock : [];
        const normalized = currentStock.map(row => ({
          ...row,
          ubicacion: row.ubicacion === 'COMER/Stock' ? 'COMERCIAL' :
            row.ubicacion === 'CUARE/Stock' ? 'CUARENTENA' :
              row.ubicacion === 'CENAB/Stock' ? 'CENABAST' : row.ubicacion
        }));
        setRawData(normalized);
        if (data.updatedAt?.toDate) setLastUpdate(data.updatedAt.toDate());
        setIsSaving(false);
      }
    }, (err) => {
      console.error("Snapshot error:", err);
      setIsSaving(false);
    });
  }, [user]);

  const handleFileUpload = (e) => {
    if (isSaving) return;
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError(null);
    setIsSaving(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const { data: newStock, error: parseError } = parseCSV(event.target.result);
        if (parseError) throw new Error(parseError);
        setPreviousRawData([...rawData]);
        const docRef = doc(db, 'artifacts', 'visor-stock-chile', 'public', 'data', 'inventory_collection', 'state_document');
        await setDoc(docRef, { currentStock: newStock, updatedAt: Timestamp.now() });
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err) {
        setError("Error al procesar o subir archivo.");
        console.error(err);
        setIsSaving(false);
      }
    };
    reader.readAsText(file, 'ISO-8859-1');
  };

  const groupedData = useMemo(() => {
    const map = new Map();
    rawData.forEach(row => {
      const match = String(row.productoRaw).match(/\[(.*?)\]\s*(.*)/);
      const id = match ? match[1] : 'S/D';
      const nombre = (match ? match[2] : row.productoRaw).toUpperCase();
      const key = `${id}-${nombre}`;
      if (!map.has(key)) map.set(key, { id, nombre, totalStockOriginal: 0, lotes: [], nearestExpiry: null, unidadMedida: row.unidadMedida });
      const p = map.get(key);
      p.totalStockOriginal += row.stock;
      p.lotes.push({ ...row });
      if (row.vencimiento && (!p.nearestExpiry || row.vencimiento < p.nearestExpiry)) p.nearestExpiry = row.vencimiento;
    });
    return Array.from(map.values());
  }, [rawData]);

  const stockDifferences = useMemo(() => {
    if (previousRawData.length === 0) return [];
    const diffs = [];
    const getBatchKey = (row) => `${String(row.productoRaw).match(/\[(.*?)\]/)?.[1] || 'SD'}-${row.lote}`;
    const oldMap = new Map(); const oldByBatch = new Map();
    previousRawData.forEach(r => {
      const key = `${getBatchKey(r)}-${r.ubicacion}`;
      oldMap.set(key, r);
      if (!oldByBatch.has(getBatchKey(r))) oldByBatch.set(getBatchKey(r), []);
      oldByBatch.get(getBatchKey(r)).push(r);
    });
    const newMap = new Map(); const newByBatch = new Map();
    rawData.forEach(r => {
      const key = `${getBatchKey(r)}-${r.ubicacion}`;
      newMap.set(key, r);
      if (!newByBatch.has(getBatchKey(r))) newByBatch.set(getBatchKey(r), []);
      newByBatch.get(getBatchKey(r)).push(r);
    });
    newMap.forEach((newVal, key) => {
      const bKey = getBatchKey(newVal);
      const oldValSameLoc = oldMap.get(key);
      const id = String(newVal.productoRaw).match(/\[(.*?)\]/)?.[1] || 'SD';
      const nombre = String(newVal.productoRaw).replace(/\[.*?\]\s*/, '');
      if (oldValSameLoc) {
        if (oldValSameLoc.stock !== newVal.stock) diffs.push({ type: 'changed', id, nombre, lote: newVal.lote, oldStock: oldValSameLoc.stock, newStock: newVal.stock, delta: newVal.stock - oldValSameLoc.stock });
      } else {
        const registrations = oldByBatch.get(bKey) || [];
        if (registrations.some(r => r.ubicacion === 'CUARENTENA') && (newVal.ubicacion === 'COMERCIAL' || newVal.ubicacion === 'CENABAST')) {
          diffs.push({ type: 'liberated', id, nombre, lote: newVal.lote, oldStock: registrations.find(r => r.ubicacion === 'CUARENTENA').stock, newStock: newVal.stock, delta: newVal.stock });
        } else {
          diffs.push({ type: 'added', id, nombre, lote: newVal.lote, oldStock: 0, newStock: newVal.stock, delta: newVal.stock });
        }
      }
    });
    oldMap.forEach((oldVal, key) => {
      if (!newMap.has(key)) {
        const bKey = getBatchKey(oldVal);
        const registrosNuevos = newByBatch.get(bKey) || [];
        if (!(oldVal.ubicacion === 'CUARENTENA' && registrosNuevos.some(r => r.ubicacion === 'COMERCIAL' || r.ubicacion === 'CENABAST'))) {
          const id = String(oldVal.productoRaw).match(/\[(.*?)\]/)?.[1] || 'SD';
          const nombre = String(oldVal.productoRaw).replace(/\[.*?\]\s*/, '');
          diffs.push({ type: 'removed', id, nombre, lote: oldVal.lote, oldStock: oldVal.stock, newStock: 0, delta: -oldVal.stock });
        }
      }
    });
    return diffs;
  }, [rawData, previousRawData]);

  const filteredProducts = useMemo(() => {
    if (viewMode === 'diff') return [];
    let result = groupedData.map(p => {
      let lotesVisibles = p.lotes;
      if (locFilter !== 'todas') lotesVisibles = lotesVisibles.filter(l => l.ubicacion === locFilter);
      if (expiryAlert) lotesVisibles = lotesVisibles.filter(l => getMonthsUntil(l.vencimiento) <= 12);
      if (quarantineOnly) lotesVisibles = lotesVisibles.filter(l => l.ubicacion === 'CUARENTENA');

      const currentNearestExpiry = lotesVisibles.reduce((earliest, lot) => {
        if (!lot.vencimiento || lot.vencimiento === 'S/D') return earliest;
        if (!earliest || lot.vencimiento < earliest) return lot.vencimiento;
        return earliest;
      }, null);

      return {
        ...p,
        lotes: lotesVisibles,
        totalStockVista: lotesVisibles.reduce((acc, l) => acc + l.stock, 0),
        nearestExpiry: currentNearestExpiry
      };
    }).filter(p => {
      const matchesSearch = String(p.nombre).toLowerCase().includes(searchTerm.toLowerCase()) || String(p.id).toLowerCase().includes(searchTerm.toLowerCase());
      const matchesLowStock = !lowStockFilter || p.totalStockOriginal < 100;
      return matchesSearch && matchesLowStock && p.lotes.length > 0;
    });

    result.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (sortConfig.key === 'nearestExpiry') {
        aVal = getMonthsUntil(aVal);
        bVal = getMonthsUntil(bVal);
      }

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [searchTerm, locFilter, expiryAlert, lowStockFilter, quarantineOnly, groupedData, viewMode, sortConfig]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) return <ArrowUpDown size={12} className="opacity-30" />;
    return sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-indigo-600" /> : <ChevronDown size={12} className="text-indigo-600" />;
  };

  const exportToExcel = () => {
    if (filteredProducts.length === 0) return;
    let csvContent = "\uFEFF";
    csvContent += "ID;Producto;Unidad;Lotes;Existencia;Prox Vencimiento\n";
    filteredProducts.forEach(p => { csvContent += `${p.id};${p.nombre};${p.unidadMedida};${p.lotes.length};${p.totalStockVista};${p.nearestExpiry || 'S/D'}\n`; });
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Inventario_Stock_${new Date().toLocaleDateString()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = {
    itemsUnicos: groupedData.length,
    enRiesgo: groupedData.filter(p => p.lotes.some(l => getMonthsUntil(l.vencimiento) <= 12)).length,
    stockCritico: groupedData.filter(p => p.totalStockOriginal < 100).length,
    enCuarentena: groupedData.filter(p => p.lotes.some(l => l.ubicacion === 'CUARENTENA')).length,
    cambios: stockDifferences.length
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-900 font-sans p-4 md:p-10">
      {selectedProduct && <Modal product={selectedProduct} locFilter={locFilter} onClose={() => setSelectedProduct(null)} />}

      <input
        type="file"
        accept=".csv"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileUpload}
      />

      <header className="max-w-7xl mx-auto mb-10 relative">
        {lastUpdate && (
          <div className="absolute top-0 right-0 flex items-center gap-2 px-4 py-2 bg-indigo-600/10 border border-indigo-200 rounded-2xl animate-in fade-in slide-in-from-top-2 duration-700">
            <Clock size={16} className="text-indigo-600" />
            <div className="flex flex-col">
              <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest leading-none mb-1">Última Carga</span>
              <span className="text-xs font-black text-indigo-900 leading-none">{lastUpdate.toLocaleString('es-CL')}</span>
            </div>
          </div>
        )}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div>
            <div className="mb-4">
              <img
                src="Public/logo-neo-negro.svg"
                alt="Neoethicals Inventory Suite"
                className="h-16 object-contain"
              />
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter leading-none mb-4">Visor <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">Stock</span></h1>
            <p className="text-slate-400 text-lg font-medium max-w-xl italic text-serif flex items-center gap-2"><Cloud size={18} className="text-indigo-400" /> Sincronizado en tiempo real.</p>
          </div>
          {rawData.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-12 w-full lg:w-auto">
              <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200">
                <p className="text-[9px] font-black text-slate-600 uppercase mb-1 text-center font-mono">PRODUCTOS</p>
                <p className="text-2xl font-black text-slate-800 text-center">{stats.itemsUnicos}</p>
              </div>
              <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200">
                <p className="text-[9px] font-black text-slate-600 uppercase mb-1 text-center font-mono">STOCK BAJO</p>
                <p className="text-2xl font-black text-red-500 text-center">{stats.stockCritico}</p>
              </div>
              <div className="bg-amber-500 p-5 rounded-[2rem] shadow-xl text-white">
                <p className="text-[9px] font-black uppercase mb-1 text-center font-mono text-white/80">VENCE &lt;= 12M</p>
                <p className="text-2xl font-black text-center">{stats.enRiesgo}</p>
              </div>
              <div className="bg-blue-600 p-5 rounded-[2rem] shadow-xl text-white">
                <p className="text-[9px] font-black uppercase mb-1 text-center font-mono text-blue-100">EN CUARENTENA</p>
                <p className="text-2xl font-black text-center">{stats.enCuarentena}</p>
              </div>
              <div className={`p-5 rounded-[2rem] shadow-xl transition-all ${stats.cambios > 0 ? 'bg-indigo-600 text-white animate-pulse' : 'bg-white text-slate-300'}`}>
                <p className="text-[9px] font-black uppercase mb-1 text-center font-mono">CAMBIOS</p>
                <p className="text-2xl font-black text-center">{stats.cambios}</p>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {error && (
          <div className="bg-red-50 border-2 border-red-200 p-5 rounded-3xl mb-8 flex items-center gap-4 text-red-600 font-bold animate-shake">
            <AlertCircle size={24} /> {String(error)}
            <button onClick={() => setError(null)} className="ml-auto opacity-50 hover:opacity-100"><X /></button>
          </div>
        )}

        {!user ? (
          <div className="flex flex-col items-center justify-center p-20 text-slate-400">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
            <p className="font-bold">Conectando con la nube...</p>
          </div>
        ) : rawData.length === 0 ? (
          <div className="bg-white rounded-[4rem] p-24 text-center border-2 border-dashed border-slate-200 flex flex-col items-center shadow-inner">
            <div className="w-28 h-28 bg-indigo-50 rounded-[2.5rem] flex items-center justify-center text-indigo-500 mb-10 shadow-lg">
              {isSaving ? <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div> : <Upload size={52} />}
            </div>
            <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tighter">Cargar Inventario</h2>
            <p className="text-slate-400 text-xl max-w-lg mx-auto mb-12 font-medium">Sube el primer reporte CSV para activar el visor compartido.</p>
            <button
              onClick={() => fileInputRef.current.click()}
              className="bg-slate-900 hover:bg-slate-800 text-white px-12 py-6 rounded-3xl font-black transition-all shadow-2xl flex items-center gap-4 text-lg"
              disabled={isSaving}
            >
              <FileSpreadsheet size={28} />
              {isSaving ? 'PROCESANDO...' : 'SELECCIONAR CSV'}
            </button>
          </div>
        ) : (
          <>
            <div className="bg-white/80 backdrop-blur-2xl rounded-[3rem] p-6 border border-white shadow-2xl mb-12 flex flex-col xl:flex-row gap-6 items-center">
              <div className="relative flex-grow w-full">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={24} />
                <input type="text" placeholder="Buscar fármaco o ID..." className="w-full pl-16 pr-14 py-5 bg-slate-50 border-none rounded-3xl focus:ring-4 focus:ring-indigo-100 transition-all text-slate-700 outline-none font-bold text-lg shadow-inner" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                {searchTerm && (
                  <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-all">
                    <X size={20} />
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 w-full xl:w-auto">
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Almacenes</span>
                  <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] border border-slate-200 shadow-inner overflow-x-auto no-scrollbar">
                    {['todas', 'COMERCIAL', 'CENABAST', 'CUARENTENA'].map(loc => (
                      <button key={loc} onClick={() => setLocFilter(loc)} className={`whitespace-nowrap px-5 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${locFilter === loc ? 'bg-white text-indigo-600 shadow-md scale-105 border border-slate-100' : 'text-slate-500 hover:text-slate-800'}`}>{loc === 'todas' ? 'Todos' : loc}</button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 w-full lg:flex-nowrap">
                  <button onClick={() => setExpiryAlert(!expiryAlert)} className={`flex-1 min-w-[140px] px-4 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center justify-center gap-3 transition-all border-2 ${expiryAlert ? 'bg-amber-500 border-amber-500 text-white shadow-lg' : 'bg-white border-amber-100 text-amber-500 hover:bg-amber-50'}`}><AlertTriangle size={18} /> VENCIMIENTO</button>
                  <button onClick={() => setLowStockFilter(!lowStockFilter)} className={`flex-1 min-w-[140px] px-4 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center justify-center gap-3 transition-all border-2 ${lowStockFilter ? 'bg-red-600 border-red-600 text-white shadow-lg' : 'bg-white border-red-100 text-red-600 hover:bg-red-50'}`}><AlertCircle size={18} /> STOCK BAJO</button>
                  <button onClick={() => setQuarantineOnly(!quarantineOnly)} className={`flex-1 min-w-[140px] px-4 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center justify-center gap-3 transition-all border-2 ${quarantineOnly ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-white border-blue-100 text-blue-600 hover:bg-blue-50'}`}><Lock size={18} /> CUARENTENA</button>
                  <button onClick={exportToExcel} className="flex-1 min-w-[140px] px-4 py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center justify-center gap-3 shadow-lg hover:bg-emerald-700 transition-all border-2 border-emerald-500"><FileDown size={18} /> EXPORTAR</button>
                  <button
                    onClick={() => fileInputRef.current.click()}
                    className={`flex-1 min-w-[160px] px-4 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase flex items-center justify-center gap-3 shadow-lg hover:bg-slate-800 transition-all border-2 border-slate-700 ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={isSaving}
                  >
                    {isSaving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <UploadCloud size={18} />}
                    ACTUALIZAR STOCK
                  </button>
                </div>
              </div>
            </div>

            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10 mb-20 animate-in fade-in">
                {filteredProducts.map((p, idx) => (<ProductCard key={idx} product={p} onOpen={setSelectedProduct} />))}
              </div>
            ) : (
              <div className="bg-white rounded-[2.5rem] border border-slate-300 shadow-xl overflow-hidden mb-20 overflow-x-auto animate-in fade-in">
                <table className="w-full text-left min-w-[800px]">
                  <thead className="bg-slate-100 border-b border-slate-300 font-mono">
                    <tr>
                      <th className="px-6 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('id')}>
                        <div className="flex items-center gap-2">ID <SortIcon column="id" /></div>
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-slate-900 uppercase tracking-widest cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('nombre')}>
                        <div className="flex items-center gap-2">Fármaco / Presentación <SortIcon column="nombre" /></div>
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-slate-900 uppercase text-center tracking-widest">Lotes</th>
                      <th className="px-6 py-5 text-[10px] font-black text-slate-900 uppercase text-right tracking-widest cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('totalStockVista')}>
                        <div className="flex items-center justify-end gap-2">Existencia <SortIcon column="totalStockVista" /></div>
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-slate-900 uppercase text-right tracking-widest cursor-pointer hover:bg-slate-200 transition-colors" onClick={() => handleSort('nearestExpiry')}>
                        <div className="flex items-center justify-end gap-2">Próx. Venc. <SortIcon column="nearestExpiry" /></div>
                      </th>
                      <th className="px-6 py-5 text-[10px] font-black text-slate-900 uppercase text-center tracking-widest">Alerta</th>
                    </tr>
                  </thead>
                  <tbody>{filteredProducts.map((p, idx) => (<ProductRow key={idx} product={p} onOpen={setSelectedProduct} />))}</tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
      <footer className="max-w-7xl mx-auto border-t border-slate-200 pt-12 pb-20 flex flex-col md:flex-row justify-between items-center gap-8 opacity-60">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg">RG</div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-900">Análisis de Stock V.Cloud</p>
            <p className="text-[9px] font-bold text-slate-400 italic font-mono uppercase tracking-tighter">Versión Sincronizada RG.2026</p>
          </div>
        </div>
        <div className="flex flex-col items-center md:items-start">
          <span className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Estado del Servidor</span>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${user ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
            <span className={`text-xs font-black uppercase tracking-widest ${user ? 'text-emerald-600' : 'text-slate-400'}`}>{user ? 'En línea / Sincronizado' : 'Conectando...'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}