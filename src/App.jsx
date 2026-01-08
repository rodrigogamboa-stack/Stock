import React, { useState, useMemo, useRef, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot, Timestamp } from 'firebase/firestore';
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
  Cloud
} from 'lucide-react';

// --- CONFIGURACIÓN FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyBUk2KA1ZQpZMxP1wykQ-TchtI2vMihi-g",
  authDomain: "stock-eb3e8.firebaseapp.com",
  projectId: "stock-eb3e8",
  storageBucket: "stock-eb3e8.firebasestorage.app",
  messagingSenderId: "732360841518",
  appId: "1:732360841518:web:bd8bb5e9c3ea47530182bf",
  measurementId: "G-Y0WFLF12M9"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const appId = "visor-stock-chile"; 

if (typeof window !== "undefined") {
  isSupported().then(yes => yes ? getAnalytics(firebaseApp) : null).catch(() => {});
}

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
    result.push({
      productoRaw: clean(cols[0]),
      ubicacion: clean(cols[1]),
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
  const lotesFiltrados = useMemo(() => {
    if (locFilter === 'todas') return product.lotes;
    return product.lotes.filter(l => l.ubicacion === locFilter);
  }, [product.lotes, locFilter]);
  const totalStockVistaDetalle = useMemo(() => lotesFiltrados.reduce((acc, l) => acc + l.stock, 0), [lotesFiltrados]);
  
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
              <h2 className="text-3xl font-black text-white leading-tight break-words">{String(product.nombre)}</h2>
              <div className="flex flex-wrap gap-4 mt-3">
                 <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Info size={16} /> ID: {String(product.id)}</div>
                 <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Package size={14} /> {String(product.unidadMedida)}</div>
                 <div className="flex items-center gap-2 text-indigo-200 text-xs font-bold bg-white/5 px-3 py-1 rounded-full"><Layers size={14} /> {lotesFiltrados.length} Lotes</div>
              </div>
            </div>
          </div>
        </div>
        <div className="p-8 overflow-y-auto bg-slate-50/30">
          <div className={`p-6 rounded-3xl border shadow-sm flex items-center gap-4 transition-all mb-6 ${totalStockVistaDetalle < 100 ? 'bg-red-50 border-red-100' : 'bg-white border-slate-100'}`}>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${totalStockVistaDetalle < 100 ? 'bg-red-500 text-white animate-pulse' : 'bg-indigo-50 text-indigo-600'}`}>
              <TrendingDown size={24} />
            </div>
            <div>
              <p className={`text-[10px] font-black uppercase tracking-widest ${totalStockVistaDetalle < 100 ? 'text-red-500' : 'text-slate-400'}`}>Existencia en Ubicación</p>
              <p className="text-3xl font-black text-slate-800">{formatQty(totalStockVistaDetalle)} <span className="text-sm font-medium text-slate-400 italic">{String(product.unidadMedida)}</span></p>
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 overflow-hidden bg-white shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Lote</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest">Almacén</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Cant.</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right">Vencimiento</th>
                  <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lotesFiltrados.map((l, i) => {
                  const months = getMonthsUntil(l.vencimiento);
                  const isQuarantine = l.ubicacion === 'CUARE/Stock';
                  return (
                    <tr key={i} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-8 py-5 font-mono font-bold text-indigo-600">{String(l.lote)}</td>
                      <td className="px-8 py-5 text-xs text-slate-500">{String(l.ubicacion)}</td>
                      <td className="px-8 py-5 text-right font-black text-slate-800">{formatQty(l.stock)}</td>
                      <td className="px-8 py-5 text-right text-xs font-bold text-slate-500">{String(l.vencimiento || '---')}</td>
                      <td className="px-8 py-5">
                        <div className="flex justify-center">
                          {isQuarantine ? (
                            <div className="flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-[10px] font-black uppercase"><Lock size={12} /> Cuarentena</div>
                          ) : months < 12 ? (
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
  const isQuarantine = product.lotes.some(l => l.ubicacion === 'CUARE/Stock');
  return (
    <div onClick={() => onOpen(product)} className={`bg-white rounded-[2rem] border-2 overflow-hidden cursor-pointer transition-all group flex flex-col h-full shadow-sm hover:shadow-2xl hover:-translate-y-2 ${isLowStock ? 'border-red-200' : 'border-slate-50'}`}>
      <div className="p-7 flex-grow">
        <div className="flex justify-between items-start mb-5">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">{String(product.id)}</span>
            <span className="text-[10px] font-black text-slate-500 uppercase">{product.lotes.length} LOTES</span>
          </div>
          {isQuarantine && <div className="p-2 bg-amber-500 rounded-xl text-white shadow-lg"><Lock size={16} /></div>}
        </div>
        <h4 className="font-black text-slate-800 text-lg leading-tight group-hover:text-indigo-600 transition-colors h-14 overflow-hidden line-clamp-2">{String(product.nombre)}</h4>
        <div className="mt-8 flex items-center justify-between border-t border-slate-50 pt-6">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Existencia</span>
            <span className={`text-2xl font-black tracking-tight ${isLowStock ? 'text-red-600 animate-pulse' : 'text-slate-800'}`}>{formatQty(product.totalStockVista)}</span>
          </div>
          <div className="flex flex-col text-right">
            <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Vencimiento</span>
            <span className="text-xs font-bold text-slate-600">{String(product.nearestExpiry || 'S/D')}</span>
          </div>
        </div>
      </div>
      <div className="px-7 py-4 border-t bg-slate-50/50 flex justify-between items-center group-hover:bg-indigo-50/50 transition-all">
        <span className="text-[10px] font-black text-slate-400 group-hover:text-indigo-600 uppercase">Ver detalle</span>
        <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-600" />
      </div>
    </div>
  );
};

const ProductRow = ({ product, onOpen }) => {
  const isLowStock = product.totalStockVista < 100;
  const isQuarantine = product.lotes.some(l => l.ubicacion === 'CUARE/Stock');
  return (
    <tr onClick={() => onOpen(product)} className="hover:bg-indigo-50/30 cursor-pointer border-b border-slate-100 transition-colors group">
      <td className="px-6 py-4 font-mono text-[10px] text-slate-400">{String(product.id)}</td>
      <td className="px-6 py-4 font-bold text-slate-800 group-hover:text-indigo-600">{String(product.nombre)}</td>
      <td className="px-6 py-4 text-center font-black text-[10px] text-slate-400 uppercase">{product.lotes.length} REGISTROS</td>
      <td className={`px-6 py-4 text-right font-black text-lg ${isLowStock ? 'text-red-600' : 'text-slate-800'}`}>{formatQty(product.totalStockVista)}</td>
      <td className="px-6 py-4 text-right text-xs font-bold text-slate-500">{String(product.nearestExpiry || 'S/D')}</td>
      <td className="px-6 py-4 text-center">{isQuarantine && <Lock size={18} className="text-amber-500 mx-auto" />}</td>
    </tr>
  );
};

const DifferenceRow = ({ diff }) => {
  const isNew = diff.type === 'added';
  const isRemoved = diff.type === 'removed';
  const isChanged = diff.type === 'changed';
  const isLiberated = diff.type === 'liberated';
  const deltaColor = diff.delta > 0 ? 'text-emerald-600' : diff.delta < 0 ? 'text-red-600' : 'text-slate-400';
  const deltaIcon = diff.delta > 0 ? <ArrowUpRight size={14}/> : diff.delta < 0 ? <ArrowDownRight size={14}/> : <ArrowRightLeft size={14}/>;
  return (
    <tr className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
      <td className="px-6 py-4 font-mono text-[10px] text-slate-400 italic">#{String(diff.id)}</td>
      <td className="px-6 py-4 font-bold text-slate-800">{String(diff.nombre)} <span className="block text-[10px] font-mono text-slate-400 font-normal">Lote: {String(diff.lote)}</span></td>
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
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [viewMode, setViewMode] = useState('list'); 
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef(null);

  // --- AUTENTICACIÓN ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      if (u) setUser(u);
      else signInAnonymously(auth).catch(e => console.error("Auth Error", e));
    });
    return () => unsubscribe();
  }, []);

  // --- ESCUCHA DE DATOS CON CONTROL REAL DE CARGA ---
  useEffect(() => {
    if (!user) return;
    const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'inventory_collection', 'state_document');
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();

        setRawData(Array.isArray(data.currentStock) ? data.currentStock : []);
        if (data.updatedAt?.toDate) {
          setLastUpdate(data.updatedAt.toDate());
        }

        // CORTE REAL DEL ESTADO DE CARGA: Se apaga solo cuando Firebase confirma recepción
        setIsSaving(false);
      }
    }, (err) => {
      console.error("Snapshot error:", err);
      setIsSaving(false);
    });
  }, [user]);

  // --- CARGA DE ARCHIVO ---
  const handleFileUpload = (e) => {
    // Evitar múltiples cargas simultáneas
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

        // Backup local para comparación
        setPreviousRawData([...rawData]);

        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'inventory_collection', 'state_document');
        await setDoc(docRef, { currentStock: newStock, updatedAt: Timestamp.now() });
        
        // Limpiamos el input
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err) {
        setError("Error al procesar o subir archivo.");
        console.error(err);
        setIsSaving(false);
      }
      // Se eliminó el finally{setIsSaving(false)} para que dependa de Firebase onSnapshot
    };
    reader.readAsText(file);
  };

  const groupedData = useMemo(() => {
    const map = new Map();
    rawData.forEach(row => {
      const match = String(row.productoRaw).match(/\[(.*?)\]\s*(.*)/);
      const id = match ? match[1] : 'S/D';
      const nombre = match ? match[2] : row.productoRaw;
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
            if (registrations.some(r => r.ubicacion === 'CUARE/Stock') && (newVal.ubicacion === 'COMER/Stock' || newVal.ubicacion === 'CENAB/Stock')) {
              diffs.push({ type: 'liberated', id, nombre, lote: newVal.lote, oldStock: registrations.find(r => r.ubicacion === 'CUARE/Stock').stock, newStock: newVal.stock, delta: newVal.stock });
            } else {
              diffs.push({ type: 'added', id, nombre, lote: newVal.lote, oldStock: 0, newStock: newVal.stock, delta: newVal.stock });
            }
        }
    });

    oldMap.forEach((oldVal, key) => {
        if (!newMap.has(key)) {
            const bKey = getBatchKey(oldVal);
            const registrosNuevos = newByBatch.get(bKey) || [];
            if (!(oldVal.ubicacion === 'CUARE/Stock' && registrosNuevos.some(r => r.ubicacion === 'COMER/Stock' || r.ubicacion === 'CENAB/Stock'))) {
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
    return groupedData.map(p => {
        let lotesVisibles = p.lotes;
        if (locFilter !== 'todas') lotesVisibles = lotesVisibles.filter(l => l.ubicacion === locFilter);
        if (expiryAlert) lotesVisibles = lotesVisibles.filter(l => getMonthsUntil(l.vencimiento) < 12);
        return { ...p, lotes: lotesVisibles, totalStockVista: lotesVisibles.reduce((acc, l) => acc + l.stock, 0) };
    }).filter(p => {
      const matchesSearch = String(p.nombre).toLowerCase().includes(searchTerm.toLowerCase()) || String(p.id).toLowerCase().includes(searchTerm.toLowerCase());
      const matchesLowStock = !lowStockFilter || p.totalStockOriginal < 100;
      return matchesSearch && matchesLowStock && p.lotes.length > 0;
    });
  }, [searchTerm, locFilter, expiryAlert, lowStockFilter, groupedData, viewMode]);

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

  const stats = { itemsUnicos: groupedData.length, enRiesgo: rawData.filter(r => getMonthsUntil(r.vencimiento) < 12).length, stockCritico: groupedData.filter(p => p.totalStockOriginal < 100).length, cambios: stockDifferences.length };

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-900 font-sans p-4 md:p-10">
      {selectedProduct && <Modal product={selectedProduct} locFilter={locFilter} onClose={() => setSelectedProduct(null)} />}
      
      {/* Input ÚNICO de archivo controlado por referencia */}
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
              <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest leading-none mb-1">Última Carga Global</span>
              <span className="text-xs font-black text-indigo-900 leading-none">{lastUpdate.toLocaleString('es-CL')}</span>
            </div>
          </div>
        )}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-slate-900 rounded-2xl text-white shadow-2xl"><ShieldCheck size={24} /></div>
              <div className="flex flex-col">
                <span className="text-2xl font-black tracking-tighter leading-none uppercase">Neoethicals</span>
                <span className="text-[10px] font-bold text-slate-400 tracking-[0.2em] leading-none uppercase">Inventory Suite</span>
              </div>
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-slate-900 tracking-tighter leading-none mb-4">Visor <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-500">Stock</span></h1>
            <p className="text-slate-400 text-lg font-medium max-w-xl italic text-serif flex items-center gap-2"><Cloud size={18} className="text-indigo-400" /> Sincronizado en tiempo real.</p>
          </div>
          {rawData.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200">
                <p className="text-[9px] font-black text-slate-400 uppercase mb-1 text-center font-mono">PRODUCTOS</p>
                <p className="text-2xl font-black text-slate-800 text-center">{stats.itemsUnicos}</p>
              </div>
              <div className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200">
                <p className="text-[9px] font-black text-slate-400 uppercase mb-1 text-center font-mono">STOCK BAJO</p>
                <p className="text-2xl font-black text-red-500 text-center">{stats.stockCritico}</p>
              </div>
              <div className="bg-amber-500 p-5 rounded-[2rem] shadow-xl text-white">
                <p className="text-[9px] font-black uppercase mb-1 text-center font-mono text-white/80">VENCE &lt; 12M</p>
                <p className="text-2xl font-black text-center">{stats.enRiesgo}</p>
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
            <button onClick={() => setError(null)} className="ml-auto opacity-50 hover:opacity-100"><X/></button>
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
                <input type="text" placeholder="Buscar fármaco o ID..." className="w-full pl-16 pr-8 py-5 bg-slate-50 border-none rounded-3xl focus:ring-4 focus:ring-indigo-100 transition-all text-slate-700 outline-none font-bold text-lg shadow-inner" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 w-full xl:w-auto">
                {previousRawData.length > 0 && (
                    <button onClick={() => setViewMode(viewMode === 'diff' ? 'list' : 'diff')} className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 transition-all border-2 ${viewMode === 'diff' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-indigo-100 text-indigo-600 hover:bg-indigo-50'}`}>
                        <ArrowRightLeft size={18} /> {viewMode === 'diff' ? 'CERRAR ANÁLISIS' : 'VER ANÁLISIS'}
                    </button>
                )}
                <div className="flex bg-slate-200 p-1 rounded-2xl gap-1 mr-2 border border-slate-300 shadow-inner">
                    <button onClick={() => setViewMode('grid')} className={`p-3 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`} title="Tarjetas"><LayoutGrid size={20} /></button>
                    <button onClick={() => setViewMode('list')} className={`p-3 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'}`} title="Lista"><ListIcon size={20} /></button>
                </div>
                <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] border border-slate-200 shadow-inner overflow-x-auto no-scrollbar">
                    {['todas', 'COMER/Stock', 'CENAB/Stock', 'CUARE/Stock'].map(loc => (
                    <button key={loc} onClick={() => setLocFilter(loc)} className={`whitespace-nowrap px-5 py-3 rounded-2xl text-[10px] font-black uppercase transition-all ${locFilter === loc ? 'bg-white text-indigo-600 shadow-md scale-105 border border-slate-100' : 'text-slate-500 hover:text-slate-800'}`}>{loc === 'todas' ? 'Todos' : loc.split('/')[0]}</button>
                    ))}
                </div>
                <div className="flex gap-2">
                    <button onClick={() => setExpiryAlert(!expiryAlert)} className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 transition-all border-2 ${expiryAlert ? 'bg-amber-500 border-amber-500 text-white shadow-lg' : 'bg-white border-amber-100 text-amber-500 hover:bg-amber-50'}`}><AlertTriangle size={18} /> VENCIMIENTO</button>
                    <button onClick={() => setLowStockFilter(!lowStockFilter)} className={`px-6 py-4 rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 transition-all border-2 ${lowStockFilter ? 'bg-red-600 border-red-600 text-white shadow-lg' : 'bg-white border-red-100 text-red-600 hover:bg-red-50'}`}><AlertCircle size={18} /> STOCK BAJO</button>
                    <button onClick={exportToExcel} className="px-6 py-4 bg-emerald-600 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 shadow-lg hover:bg-emerald-700 transition-all border-2 border-emerald-500"><FileDown size={18} /> EXPORTAR</button>
                    <button 
                        onClick={() => fileInputRef.current.click()} 
                        className={`px-6 py-4 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase flex items-center gap-3 shadow-lg hover:bg-slate-800 transition-all border-2 border-slate-700 ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`} 
                        disabled={isSaving}
                    >
                      {isSaving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <UploadCloud size={20} />} 
                      ACTUALIZAR STOCK
                    </button>
                </div>
              </div>
            </div>
            {viewMode === 'diff' ? (
                <div className="bg-white rounded-[2.5rem] border-4 border-indigo-100 shadow-2xl overflow-hidden mb-20 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="p-8 bg-indigo-50 border-b border-indigo-100 flex justify-between items-center">
                        <div>
                            <h3 className="text-xl font-black text-indigo-900 uppercase tracking-tighter">Comparador Operativo</h3>
                            <p className="text-sm text-indigo-600 font-medium italic">Análisis comparativo de lotes respecto a la carga anterior de esta sesión.</p>
                        </div>
                        <div className="flex gap-4">
                            <div className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-xl text-[10px] font-black uppercase">Liberados: {stats.cambios > 0 ? stockDifferences.filter(d => d.type==='liberated').length : 0}</div>
                            <div className="px-4 py-2 bg-blue-100 text-blue-700 rounded-xl text-[10px] font-black uppercase">Nuevos: {stats.cambios > 0 ? stockDifferences.filter(d => d.type==='added').length : 0}</div>
                            <div className="px-4 py-2 bg-red-100 text-red-700 rounded-xl text-[10px] font-black uppercase">Agotados: {stats.cambios > 0 ? stockDifferences.filter(d => d.type==='removed').length : 0}</div>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left min-w-[1000px]">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest font-mono">ID</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest font-mono">Producto / Lote</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase tracking-widest font-mono">Tipo de Movimiento</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest font-mono">Stock Anterior</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest font-mono">Stock Actual</th>
                                    <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-center tracking-widest font-mono">Variación</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stockDifferences.length > 0 ? stockDifferences.map((d, idx) => <DifferenceRow key={idx} diff={d} />) : <tr><td colSpan="6" className="px-6 py-20 text-center text-slate-400 font-medium italic">No se detectaron variaciones en el reporte comparativo.</td></tr>}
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
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest">Existencia</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-right tracking-widest">Próx. Venc.</th>
                                <th className="px-6 py-5 text-[10px] font-black text-slate-500 uppercase text-center tracking-widest">Alerta</th>
                            </tr>
                        </thead>
                        <tbody>{filteredProducts.map((p, idx) => ( <ProductRow key={idx} product={p} onOpen={setSelectedProduct} /> ))}</tbody>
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