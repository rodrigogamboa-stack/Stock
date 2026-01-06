import React, { useState, useMemo, useRef } from 'react';
import { 
  Search, 
  Package, 
  FlaskConical, 
  Layers, 
  ChevronRight, 
  X, 
  ShieldCheck, 
  Calendar, 
  MapPin, 
  AlertTriangle,
  Upload,
  FileSpreadsheet,
  Trash2,
  Clock,
  AlertCircle,
  TrendingDown,
  Info,
  Download,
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
  Unlock
} from 'lucide-react';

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
  if (parts[0].length === 4) { 
    expiry = new Date(parts[0], parts[1] - 1, parts[2]);
  } else { 
    expiry = new Date(parts[2], parts[1] - 1, parts[0]);
  }
  const now = new Date();
  if (isNaN(expiry.getTime())) return 999;
  // Cálculo de diferencia en meses
  return (expiry.getFullYear() - now.getFullYear()) * 12 + (expiry.getMonth() - now.getMonth());
};

const parseCSV = (text) => {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
  if (lines.length < 2) return { data: [], error: "El archivo está vacío o no tiene datos válidos." };
  const header = lines[0];
  const separator = header.includes(';') ? ';' : ',';
  const result = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const cols = line.split(new RegExp(`${separator}(?=(?:(?:[^"]*"){2})*[^"]*$)`));
    if (cols.length < 4) continue;
    const clean = (val) => {
      if (!val) return "";
      return val.replace(/^["']|["']$/g, '').replace(/\ufffd/g, 'Ó').trim();
    };
    const rawQty = clean(cols[3]);
    const sanitizedQty = rawQty.replace(/\./g, '').replace(',', '.');
    const stockValue = parseFloat(sanitizedQty) || 0;
    result.push({
      productoRaw: clean(cols[0]),
      ubicacion: clean(cols[1]),
      lote: clean(cols[2]),
      stock: stockValue,
      vencimiento: clean(cols[4]),
      unidadMedida: clean(cols[5]) || 'Unidad(es)' 
    });
  }
  return { data: result, error: null };
};

// --- COMPONENTES ---

const Modal = ({ product, onClose }) => {
  if (!product) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md transition-all">
      <div className="bg-white w-full max-w-5xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200 max-h-[90vh] flex flex-col">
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
              <h2 className="text-3xl font-black text-white leading-tight break-words">{product.nombre}</h2>
              <div className="flex flex-wrap gap-4 mt-3">
                 <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Info size={14} /> ID: {product.id}</div>
                 <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Package size={14} /> {product.unidadMedida}</div>
                 <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Layers size={14} /> {product.lotes.length} Lotes</div>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 overflow-y-auto bg-slate-50/30">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-6">
            <div className={`p-6 rounded-3xl border shadow-sm flex items-center gap-4 transition-all ${product.totalStockVista < 100 ? 'bg-red-50 border-red-100' : 'bg-white border-slate-100'}`}>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${product.totalStockVista < 100 ? 'bg-red-500 text-white animate-pulse' : 'bg-indigo-50 text-indigo-600'}`}>
                {product.totalStockVista < 100 ? <AlertTriangle size={24} /> : <TrendingDown size={24} />}
              </div>
              <div>
                <p className={`text-[10px] font-black uppercase tracking-widest ${product.totalStockVista < 100 ? 'text-red-500' : 'text-slate-400'}`}>
                    {product.totalStockVista < 100 ? 'ALERTA: Existencia Crítica' : 'Existencia en Vista'}
                </p>
                <p className="text-3xl font-black text-slate-800">{formatQty(product.totalStockVista)} <span className="text-sm font-medium text-slate-400 italic">{product.unidadMedida}</span></p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 overflow-hidden bg-white shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Lote / Serie</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Almacén</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Cant.</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Vencimiento</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {product.lotes.map((l, i) => {
                  const months = getMonthsUntil(l.vencimiento);
                  return (
                    <tr key={i} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-8 py-5 font-mono font-bold text-indigo-600">{l.lote}</td>
                      <td className="px-8 py-5">
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-600 rounded-xl text-[10px] font-black">
                          <MapPin size={12} className="text-indigo-400" /> {l.ubicacion}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-right font-black text-slate-800">{formatQty(l.stock)}</td>
                      <td className="px-8 py-5 text-right font-bold text-slate-500 italic">
                        {l.vencimiento || '---'}
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center">
                          {months < 12 ? (
                            <div className="flex items-center gap-2 px-4 py-1.5 bg-red-50 text-red-600 rounded-full text-[9px] font-black border border-red-100 shadow-sm animate-pulse">
                              <AlertTriangle size={12} /> VENCE ({months} {months === 1 ? 'mes' : 'meses'})
                            </div>
                          ) : (
                            <div className="px-4 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-[9px] font-black border border-emerald-100">
                              VIGENTE
                            </div>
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
          <button 
            className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl active:scale-95 flex items-center gap-3 uppercase tracking-widest text-xs"
            onClick={onClose}
          >
            Cerrar ficha
          </button>
        </div>
      </div>
    </div>
  );
};

const ProductCard = ({ product, onOpen }) => {
  const isLowStock = product.totalStockVista < 100;
  const hasExpiryRisk = product.lotes.some(l => getMonthsUntil(l.vencimiento) < 12);

  return (
    <div 
      onClick={() => onOpen(product)}
      className={`bg-white rounded-[2rem] border-2 overflow-hidden cursor-pointer transition-all group flex flex-col h-full shadow-sm hover:shadow-2xl hover:-translate-y-2 ${isLowStock ? 'border-red-200' : hasExpiryRisk ? 'border-amber-100' : 'border-slate-50'}`}
    >
      <div className="p-7 flex-grow">
        <div className="flex justify-between items-start mb-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">{product.id}</span>
            <div className="flex items-center gap-2">
              <div className={`w-1.5 h-1.5 rounded-full ${isLowStock ? 'bg-red-500 animate-ping' : 'bg-indigo-500'}`}></div>
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-tight">{product.lotes.length} LOTES</span>
            </div>
          </div>
          <div className="flex gap-2">
              {isLowStock && (
                <div className="p-2 bg-red-600 rounded-xl text-white shadow-lg shadow-red-100">
                  <AlertCircle size={16} />
                </div>
              )}
              {hasExpiryRisk && !isLowStock && (
                <div className="p-2 bg-amber-500 rounded-xl text-white shadow-lg shadow-amber-200 animate-bounce-slow">
                  <AlertTriangle size={16} />
                </div>
              )}
          </div>
        </div>
        
        <h4 className="font-black text-slate-800 text-lg leading-tight group-hover:text-indigo-600 transition-colors h-14 overflow-hidden line-clamp-2">
          {product.nombre}
        </h4>
        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md mt-2 inline-block italic">
            {product.unidadMedida}
        </span>
        
        <div className="mt-8 flex items-center justify-between border-t border-slate-50 pt-6">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Existencia</span>
            <span className={`text-2xl font-black tracking-tight ${isLowStock ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
              {formatQty(product.totalStockVista)}
            </span>
          </div>
          <div className="flex flex-col text-right">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Próx. Venc.</span>
            <span className={`text-sm font-bold ${hasExpiryRisk ? 'text-amber-600' : 'text-slate-600'}`}>
              {product.nearestExpiry || 'S/D'}
            </span>
          </div>
        </div>
      </div>
      
      <div className={`px-7 py-4 border-t flex justify-between items-center transition-all ${isLowStock ? 'bg-red-50/50' : 'bg-slate-50/50 group-hover:bg-indigo-50/50'}`}>
        <span className="text-[10px] font-black text-slate-400 group-hover:text-indigo-600 uppercase tracking-widest">Ver detalle</span>
        <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-600 transition-all translate-x-1" />
      </div>
    </div>
  );
};

const ProductRow = ({ product, onOpen }) => {
    const isLowStock = product.totalStockVista < 100;
    const hasExpiryRisk = product.lotes.some(l => getMonthsUntil(l.vencimiento) < 12);

    return (
        <tr 
            onClick={() => onOpen(product)}
            className="hover:bg-indigo-50/30 cursor-pointer border-b border-slate-100 transition-colors group"
        >
            <td className="px-6 py-4 font-mono text-[10px] text-slate-400">{product.id}</td>
            <td className="px-6 py-4">
                <div className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">{product.nombre}</div>
                <div className="text-[9px] text-slate-400 uppercase font-bold tracking-widest italic">{product.unidadMedida}</div>
            </td>
            <td className="px-6 py-4 text-center">
                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter">
                    {product.lotes.length} Registros
                </span>
            </td>
            <td className="px-6 py-4 text-right">
                <div className={`text-lg font-black ${isLowStock ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>
                    {formatQty(product.totalStockVista)}
                </div>
            </td>
            <td className="px-6 py-4 text-right font-bold text-slate-500 text-sm italic">
                {product.nearestExpiry || 'S/D'}
            </td>
            <td className="px-6 py-4">
                <div className="flex justify-center gap-2">
                    {isLowStock && <AlertCircle size={18} className="text-red-500" title="Stock Bajo" />}
                    {hasExpiryRisk && <AlertTriangle size={18} className="text-amber-500" title="Próximo Vencimiento" />}
                    {!isLowStock && !hasExpiryRisk && <ShieldCheck size={18} className="text-emerald-500" />}
                </div>
            </td>
        </tr>
    );
};

const DifferenceRow = ({ diff }) => {
  const isNew = diff.type === 'added';
  const isRemoved = diff.type === 'removed';
  const isChanged = diff.type === 'changed';
  
  const deltaColor = diff.delta > 0 ? 'text-emerald-600' : 'text-red-600';
  const deltaIcon = diff.delta > 0 ? <ArrowUpRight size={14}/> : <ArrowDownRight size={14}/>;

  const isQuarantine = diff.ubicacion === 'CUARE/Stock';
  const isReleased = diff.ubicacion === 'COMER/Stock' || diff.ubicacion === 'CENAB/Stock';
  const statusLabel = isQuarantine ? 'Cuarentena' : isReleased ? 'Liberado' : diff.ubicacion;
  const statusClass = isQuarantine ? 'bg-amber-100 text-amber-700' : 'bg-blue-50 text-blue-700';
  const StatusIcon = isQuarantine ? Lock : Unlock;

  return (
    <tr className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
      <td className="px-6 py-4 font-mono text-[10px] text-slate-400 italic">#{diff.id}</td>
      <td className="px-6 py-4">
        <div className="font-bold text-slate-800">{diff.nombre}</div>
        <div className="text-[10px] font-mono text-slate-400 uppercase tracking-tighter">Lote: {diff.lote}</div>
      </td>
      <td className="px-6 py-4">
        <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[9px] font-black uppercase border ${statusClass} border-current`}>
            <StatusIcon size={10} />
            {statusLabel}
        </div>
      </td>
      <td className="px-6 py-4">
        {isNew && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase"><PlusCircle size={12}/> Nuevo</span>}
        {isRemoved && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-100 text-red-700 rounded-full text-[10px] font-black uppercase"><MinusCircle size={12}/> Agotado</span>}
        {isChanged && <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-[10px] font-black uppercase"><ArrowRightLeft size={12}/> Ajuste</span>}
      </td>
      <td className="px-6 py-4 text-right font-bold text-slate-400 line-through text-xs">
        {isNew ? '0' : formatQty(diff.oldStock)}
      </td>
      <td className="px-6 py-4 text-right font-black text-slate-800">
        {isRemoved ? '0' : formatQty(diff.newStock)}
      </td>
      <td className={`px-6 py-4 text-right font-black flex justify-end items-center gap-1 ${deltaColor}`}>
        {deltaIcon} {formatQty(Math.abs(diff.delta))}
      </td>
    </tr>
  );
};

export default function App() {
  const [rawData, setRawData] = useState([]);
  const [previousRawData, setPreviousRawData] = useState([]);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locFilter, setLocFilter] = useState('todas');
  const [expiryAlert, setExpiryAlert] = useState(false);
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [viewMode, setViewMode] = useState('list'); 
  
  const fileInputRef = useRef(null);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setError(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      const { data, error: parseError } = parseCSV(event.target.result);
      if (parseError) {
        setError(parseError);
      } else {
        if (rawData.length > 0) {
          setPreviousRawData(rawData);
        }
        setRawData(data);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const groupedData = useMemo(() => {
    const map = new Map();
    rawData.forEach(row => {
      const match = row.productoRaw.match(/\[(.*?)\]\s*(.*)/);
      const id = match ? match[1] : 'S/D';
      const nombre = match ? match[2] : row.productoRaw;
      const key = `${id}-${nombre}`;
      if (!map.has(key)) { 
          map.set(key, { 
              id, 
              nombre, 
              totalStockOriginal: 0, 
              lotes: [], 
              nearestExpiry: null,
              unidadMedida: row.unidadMedida 
          }); 
      }
      const p = map.get(key);
      p.totalStockOriginal += row.stock;
      p.lotes.push({ lote: row.lote, stock: row.stock, vencimiento: row.vencimiento, ubicacion: row.ubicacion });
      
      if (row.vencimiento && row.vencimiento !== 'S/D') {
          if (!p.nearestExpiry || row.vencimiento < p.nearestExpiry) {
              p.nearestExpiry = row.vencimiento;
          }
      }
    });
    return Array.from(map.values());
  }, [rawData]);

  const stockDifferences = useMemo(() => {
    if (previousRawData.length === 0) return [];

    const diffs = [];
    const oldMap = new Map();
    const newMap = new Map();

    const getKey = (row) => {
        const id = row.productoRaw.match(/\[(.*?)\]/)?.[1] || 'SD';
        return `${id}-${row.lote}`;
    };

    previousRawData.forEach(r => oldMap.set(getKey(r), r));
    rawData.forEach(r => newMap.set(getKey(r), r));

    oldMap.forEach((oldVal, key) => {
      const newVal = newMap.get(key);
      const id = oldVal.productoRaw.match(/\[(.*?)\]/)?.[1] || 'SD';
      const nombre = oldVal.productoRaw.replace(/\[.*?\]\s*/, '');

      if (!newVal) {
        diffs.push({
          type: 'removed',
          id, nombre, lote: oldVal.lote,
          ubicacion: oldVal.ubicacion,
          oldStock: oldVal.stock,
          newStock: 0,
          delta: -oldVal.stock
        });
      } else if (oldVal.stock !== newVal.stock) {
        diffs.push({
          type: 'changed',
          id, nombre, lote: oldVal.lote,
          ubicacion: newVal.ubicacion,
          oldStock: oldVal.stock,
          newStock: newVal.stock,
          delta: newVal.stock - oldVal.stock
        });
      }
    });

    newMap.forEach((newVal, key) => {
      if (!oldMap.has(key)) {
        const id = newVal.productoRaw.match(/\[(.*?)\]/)?.[1] || 'SD';
        const nombre = newVal.productoRaw.replace(/\[.*?\]\s*/, '');
        diffs.push({
          type: 'added',
          id, nombre, lote: newVal.lote,
          ubicacion: newVal.ubicacion,
          oldStock: 0,
          newStock: newVal.stock,
          delta: newVal.stock
        });
      }
    });

    return diffs;
  }, [rawData, previousRawData]);

  const filteredProducts = useMemo(() => {
    if (viewMode === 'diff') return [];

    return groupedData.map(p => {
        let lotesVisibles = p.lotes;
        if (expiryAlert) {
            lotesVisibles = lotesVisibles.filter(l => getMonthsUntil(l.vencimiento) < 12);
        }
        return { 
            ...p, 
            lotes: lotesVisibles, 
            totalStockVista: lotesVisibles.reduce((acc, l) => acc + l.stock, 0) 
        };
    }).filter(p => {
      const matchesSearch = p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || p.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesLoc = locFilter === 'todas' || p.lotes.some(l => l.ubicacion === locFilter);
      const matchesLowStock = !lowStockFilter || p.totalStockOriginal < 100;
      return matchesSearch && matchesLoc && matchesLowStock && p.lotes.length > 0;
    });
  }, [searchTerm, locFilter, expiryAlert, lowStockFilter, groupedData, viewMode]);

  const exportToExcel = () => {
    if (filteredProducts.length === 0) return;
    let csvContent = "\uFEFF"; 
    csvContent += "ID;Producto;Unidad;Lotes;Existencia;Prox Vencimiento\n";
    filteredProducts.forEach(p => {
      csvContent += `${p.id};${p.nombre};${p.unidadMedida};${p.lotes.length};${p.totalStockVista};${p.nearestExpiry || 'S/D'}\n`;
    });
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
    enRiesgo: rawData.filter(r => getMonthsUntil(r.vencimiento) < 12).length,
    stockCritico: groupedData.filter(p => p.totalStockOriginal < 100).length,
    cambios: stockDifferences.length
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-900 font-sans p-4 md:p-10">
      {selectedProduct && <Modal product={selectedProduct} onClose={() => setSelectedProduct(null)} />}
      
      <input 
        type="file" 
        accept=".csv" 
        className="hidden" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
      />

      <header className="max-w-7xl mx-auto mb-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-slate-900 rounded-2xl text-white shadow-2xl">
                <ShieldCheck size={24} />
              </div>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">Inventory Intelligence v3.5 - Auditoría Operativa</span>
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter leading-none mb-4">
              Monitor <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">Multilote</span>
            </h1>
            <p className="text-slate-400 text-lg font-medium max-w-xl italic text-serif">Control de estado de liberación y seguimiento de variaciones entre cargas.</p>
          </div>
          {rawData.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 text-center font-mono">PRODUCTOS</p>
                <p className="text-2xl font-black text-slate-800 text-center">{stats.itemsUnicos}</p>
              </div>
              <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 text-center font-mono">STOCK BAJO</p>
                <p className="text-2xl font-black text-red-500 text-center">{stats.stockCritico}</p>
              </div>
              <div className="bg-amber-500 p-5 rounded-[2rem] shadow-xl shadow-amber-100 text-white">
                <p className="text-[9px] font-black text-white/80 uppercase tracking-widest mb-1 text-center font-mono">VENCE &lt; 12M</p>
                <p className="text-2xl font-black text-center">{stats.enRiesgo}</p>
              </div>
              <div className={`p-5 rounded-[2rem] shadow-xl transition-all ${stats.cambios > 0 ? 'bg-indigo-600 text-white animate-pulse' : 'bg-white text-slate-300'}`}>
                <p className="text-[9px] font-black uppercase tracking-widest mb-1 text-center font-mono">CAMBIOS</p>
                <p className="text-2xl font-black text-center">{stats.cambios}</p>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto">
        {error && (
          <div className="bg-red-50 border-2 border-red-200 p-5 rounded-3xl mb-8 flex items-center gap-4 text-red-600 font-bold animate-shake">
            <AlertCircle size={24} /> {error}
            <button onClick={() => setError(null)} className="ml-auto opacity-50 hover:opacity-100"><X/></button>
          </div>
        )}

        {rawData.length === 0 ? (
          <div className="bg-white rounded-[4rem] p-24 text-center border-2 border-dashed border-slate-200 flex flex-col items-center shadow-inner">
            <div className="w-28 h-28 bg-indigo-50 rounded-[2.5rem] flex items-center justify-center text-indigo-500 mb-10 shadow-lg">
              <Upload size={52} />
            </div>
            <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tighter">Preparado para Auditoría</h2>
            <p className="text-slate-400 text-xl max-w-lg mx-auto mb-12 font-medium">Sube el archivo CSV del stock para comenzar el análisis operativo.</p>
            <label className="bg-slate-900 hover:bg-slate-800 text-white px-12 py-6 rounded-3xl font-black cursor-pointer transition-all shadow-2xl flex items-center gap-4 text-lg">
              <FileSpreadsheet size={28} />
              CARGAR ARCHIVO CSV
              <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        ) : (
          <>
            <div className="bg-white/80 backdrop-blur-2xl rounded-[3rem] p-6 border border-white shadow-2xl mb-12 flex flex-col xl:flex-row gap-6 items-center">
              <div className="relative flex-grow w-full">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={24} />
                <input 
                  type="text" 
                  placeholder="Buscar fármaco o ID..." 
                  className="w-full pl-16 pr-8 py-5 bg-slate-50 border-none rounded-3xl focus:ring-4 focus:ring-indigo-100 transition-all text-slate-700 outline-none font-bold text-lg shadow-inner" 
                  value={searchTerm} 
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 w-full xl:w-auto">
                
                {previousRawData.length > 0 && (
                    <button 
                        onClick={() => setViewMode(viewMode === 'diff' ? 'list' : 'diff')}
                        className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 transition-all border-2 ${viewMode === 'diff' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-indigo-100 text-indigo-600 hover:bg-indigo-50'}`}
                    >
                        <ArrowRightLeft size={18} /> {viewMode === 'diff' ? 'CERRAR CAMBIOS' : 'VER CAMBIOS'}
                    </button>
                )}

                <div className="flex bg-slate-200 p-1 rounded-2xl gap-1 mr-2 border border-slate-300 shadow-inner">
                    <button onClick={() => setViewMode('grid')} className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`} title="Tarjetas">
                      <LayoutGrid size={20} />
                    </button>
                    <button onClick={() => setViewMode('list')} className={`p-3 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`} title="Lista">
                      <ListIcon size={20} />
                    </button>
                </div>

                <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] border border-slate-200 shadow-inner overflow-x-auto no-scrollbar">
                    {['todas', 'COMER/Stock', 'CENAB/Stock', 'CUARE/Stock'].map(loc => (
                    <button 
                      key={loc} 
                      onClick={() => setLocFilter(loc)} 
                      className={`whitespace-nowrap px-5 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${locFilter === loc ? 'bg-white text-indigo-600 shadow-md scale-105 border border-slate-100' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      {loc === 'todas' ? 'Todos' : loc.split('/')[0]}
                    </button>
                    ))}
                </div>

                <div className="flex gap-2">
                    <button onClick={() => setExpiryAlert(!expiryAlert)} className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 transition-all border-2 ${expiryAlert ? 'bg-amber-500 border-amber-500 text-white shadow-lg' : 'bg-white border-amber-100 text-amber-500 hover:bg-amber-50'}`}>
                      <AlertTriangle size={18} /> VENCIMIENTO
                    </button>
                    <button onClick={() => setLowStockFilter(!lowStockFilter)} className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 transition-all border-2 ${lowStockFilter ? 'bg-red-600 border-red-600 text-white shadow-lg' : 'bg-white border-red-100 text-red-600 hover:bg-red-50'}`}>
                      <AlertCircle size={18} /> STOCK BAJO
                    </button>
                    <button onClick={exportToExcel} className="px-6 py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 shadow-lg hover:bg-emerald-700 transition-all border-2 border-emerald-500">
                      <FileDown size={18} /> EXPORTAR
                    </button>
                    
                    <button 
                        onClick={() => fileInputRef.current.click()} 
                        className="px-6 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 shadow-lg hover:bg-slate-800 transition-all border-2 border-slate-700"
                    >
                        <UploadCloud size={20} /> NUEVA CARGA
                    </button>
                </div>
              </div>
            </div>

            {viewMode === 'diff' ? (
                <div className="bg-white rounded-[2.5rem] border-4 border-indigo-100 shadow-2xl overflow-hidden mb-20 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="p-8 bg-indigo-50 border-b border-indigo-100 flex justify-between items-center">
                        <div>
                            <h3 className="text-xl font-black text-indigo-900 uppercase tracking-tighter">Comparador de Auditoría Operativa</h3>
                            <p className="text-sm text-indigo-600 font-medium italic">Indicadores de liberación y variaciones cuantitativas de stock.</p>
                        </div>
                        <div className="flex gap-4">
                            <div className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-xl text-[10px] font-black uppercase">Agregados: {stockDifferences.filter(d => d.type==='added').length}</div>
                            <div className="px-4 py-2 bg-red-100 text-red-700 rounded-xl text-[10px] font-black uppercase">Eliminados: {stockDifferences.filter(d => d.type==='removed').length}</div>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">ID</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Producto / Lote</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-center tracking-widest">Estado Operativo</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Movimiento</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest font-mono">Anterior</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest font-mono">Actual</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest font-mono">Variación</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stockDifferences.length > 0 ? (
                                    stockDifferences.map((d, idx) => <DifferenceRow key={idx} diff={d} />)
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-20 text-center text-slate-400 font-medium italic">No se detectaron variaciones en el reporte comparativo.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10 mb-20 animate-in fade-in">
                    {filteredProducts.map((p, idx) => ( <ProductCard key={idx} product={p} onOpen={setSelectedProduct} /> ))}
                </div>
            ) : (
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden mb-20 overflow-x-auto animate-in fade-in">
                    <table className="w-full text-left min-w-[800px]">
                        <thead className="bg-slate-50 border-b border-slate-200 font-mono">
                            <tr>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">ID</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Fármaco / Presentación</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-center tracking-widest">Registros</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest">Existencia {expiryAlert ? '(Lotes Vence)' : ''}</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest">Próx. Venc.</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-center tracking-widest">Alerta</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map((p, idx) => ( <ProductRow key={idx} product={p} onOpen={setSelectedProduct} /> ))}
                        </tbody>
                    </table>
                </div>
            )}
            
            {filteredProducts.length === 0 && viewMode !== 'diff' && (
              <div className="text-center p-32 bg-white rounded-[4rem] border-2 border-dashed border-slate-200 shadow-inner">
                <div className="mb-6 opacity-20 flex justify-center"><Search size={64}/></div>
                <h3 className="text-2xl font-black text-slate-800 mb-2 tracking-tighter uppercase">Sin coincidencias de inventario</h3>
                <p className="text-slate-400 font-medium italic">Intenta ajustar los filtros de búsqueda o ubicación.</p>
              </div>
            )}
          </>
        )}
      </main>
      <footer className="max-w-7xl mx-auto border-t border-slate-200 pt-12 pb-20 flex flex-col md:flex-row justify-between items-center gap-8 opacity-60">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-slate-800 rounded-xl flex items-center justify-center text-white font-black text-xs shadow-lg">FS</div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-900">Health Analytics Beta v3.5</p>
            <p className="text-[9px] font-bold text-slate-400 italic font-mono uppercase tracking-tighter">Motor de auditoría de liberación activado</p>
          </div>
        </div>
        <div className="flex flex-col items-center md:items-start">
          <span className="text-[9px] font-black text-slate-400 uppercase mb-2 tracking-widest">Logística Farmacéutica</span>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-black text-emerald-600 uppercase tracking-widest">Procesamiento Activo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}