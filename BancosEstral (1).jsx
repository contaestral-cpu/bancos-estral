import React, { useState, useEffect } from 'react';
import { ChevronRight, X, Download, AlertCircle, CheckCircle, Clock, DollarSign, TrendingUp, BarChart3, Upload, FileText, Plus, Wallet } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const BancosEstral = () => {
  const [facturas, setFacturas] = useState([]);
  const [facturasEmitidas, setFacturasEmitidas] = useState([]);
  const [proyectos, setProyectos] = useState([]);
  const [proyectoSeleccionado, setProyectoSeleccionado] = useState(null);
  const [mostrarDialogoNueveProyecto, setMostrarDialogoNueveProyecto] = useState(false);
  const [datosNueveProyecto, setDatosNueveProyecto] = useState({ 
    nombre: '', 
    cliente: '',
    anticipoMonto: 0, 
    fechaProyecto: '',
    tipoFolio: '',
    folioCEM: '',
    numeroPedidoPlanta: '',
    kilosVendidos: 0,
    montoNeto: 0,
    fechaEntregaEstimada: ''
  });
  const [mostrarDialogoEditarProyecto, setMostrarDialogoEditarProyecto] = useState(false);
  const [datosEditarProyecto, setDatosEditarProyecto] = useState(null);
  const [mostrarDialogoAgregarFacturaProyecto, setMostrarDialogoAgregarFacturaProyecto] = useState(false);
  const [datosNuevaFacturaProyecto, setDatosNuevaFacturaProyecto] = useState({ id: '', monto: 0 });
  const [filtroEstado, setFiltroEstado] = useState('todas');
  const [busqueda, setBusqueda] = useState('');
  const [facturaSeleccionada, setFacturaSeleccionada] = useState(null);
  const [vistaActual, setVistaActual] = useState('dashboard');
  const [mostrarDialogoSaldo, setMostrarDialogoSaldo] = useState(false);
  const [mostrarDialogoBanco, setMostrarDialogoBanco] = useState(false);
  const [mostrarDialogoCobranza, setMostrarDialogoCobranza] = useState(false);
  const [fechaPago, setFechaPago] = useState('');
  const [bancoSeleccionado, setBancoSeleccionado] = useState('');
  const [notaPago, setNotaPago] = useState('');
  const [fechaSaldoInicial, setFechaSaldoInicial] = useState('2026-09-01');
  const [mostrarDialogoCargaCxP, setMostrarDialogoCargaCxP] = useState(false);
  const [datosNuevaFactura, setDatosNuevaFactura] = useState({ id: '', proveedor: '', monto: 0, formaPago: 'PPD', estado: 'pendiente', fechaProgramacion: '' });
  const [filtroFechaInicio, setFiltroFechaInicio] = useState('');
  const [filtroFechaFin, setFiltroFechaFin] = useState('');

  const [bancos, setBancos] = useState({
    'banorte-pesos': { nombre: 'Banorte Pesos', saldo: 150000, moneda: 'MXN', color: '#1e40af' },
    'banorte-inversion': { nombre: 'Banorte Inversión', saldo: 500000, moneda: 'MXN', color: '#0369a1' },
    'banorte-dolares': { nombre: 'Banorte Dólares', saldo: 25000, moneda: 'USD', color: '#7c3aed' },
    'banregio': { nombre: 'Banregio', saldo: 200000, moneda: 'MXN', color: '#059669' },
    'caja-chica': { nombre: 'Caja Chica', saldo: 5000, moneda: 'MXN', color: '#b45309' },
    'tarjeta-banregio': { nombre: 'Tarjeta Crédito Banregio', saldo: 0, moneda: 'MXN', color: '#dc2626' }
  });

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    try {
      const resCxP = await window.storage.get('bancos-cxp');
      if (resCxP?.value) setFacturas(JSON.parse(resCxP.value));
      
      const resCxC = await window.storage.get('bancos-cxc');
      if (resCxC?.value) setFacturasEmitidas(JSON.parse(resCxC.value));
      
      const resProyectos = await window.storage.get('bancos-proyectos');
      if (resProyectos?.value) setProyectos(JSON.parse(resProyectos.value));
      
      const resBancos = await window.storage.get('bancos-estral');
      if (resBancos?.value) setBancos(JSON.parse(resBancos.value));
      
      const resFecha = await window.storage.get('bancos-fecha-inicial');
      if (resFecha?.value) setFechaSaldoInicial(resFecha.value);
    } catch (e) {
      console.log('Storage no disponible');
    }
  };

  const guardarDatos = async () => {
    try {
      await window.storage.set('bancos-cxp', JSON.stringify(facturas));
      await window.storage.set('bancos-cxc', JSON.stringify(facturasEmitidas));
      await window.storage.set('bancos-proyectos', JSON.stringify(proyectos));
      await window.storage.set('bancos-estral', JSON.stringify(bancos));
      await window.storage.set('bancos-fecha-inicial', fechaSaldoInicial);
    } catch (e) {}
  };

  const procesarPago = (factura, banco, fecha) => {
    const nuevasFacturas = facturas.map(f => {
      if (f.id === factura.id) {
        setBancos(prev => ({
          ...prev,
          [banco]: { ...prev[banco], saldo: prev[banco].saldo - f.monto }
        }));
        return {
          ...f,
          estado: 'pagada',
          fechaPago: fecha,
          metodoPago: banco,
          historial: [...(f.historial || []), {
            fecha: fecha,
            usuario: 'Sistema',
            accion: 'Pagada',
            nota: `Pagado desde ${bancos[banco].nombre}`
          }]
        };
      }
      return f;
    });
    setFacturas(nuevasFacturas);
    guardarDatos();
  };

  const procesarCobranza = (factura, banco) => {
    const nuevasFacturas = facturasEmitidas.map(f => {
      if (f.id === factura.id) {
        setBancos(prev => ({
          ...prev,
          [banco]: { ...prev[banco], saldo: prev[banco].saldo + f.monto }
        }));
        return {
          ...f,
          estado: 'cobrada',
          fechaCobranza: new Date().toISOString().split('T')[0],
          bancoCobranza: banco,
          historial: [...(f.historial || []), {
            fecha: new Date().toISOString().split('T')[0],
            usuario: 'Sistema',
            accion: 'Cobrada',
            nota: `Depositado en ${bancos[banco].nombre}`
          }]
        };
      }
      return f;
    });
    setFacturasEmitidas(nuevasFacturas);
    guardarDatos();
  };

  const agregarFacturaCxP = () => {
    if (!datosNuevaFactura.id || !datosNuevaFactura.proveedor || datosNuevaFactura.monto <= 0) {
      alert('Por favor completa todos los campos');
      return;
    }
    const nuevaFactura = {
      ...datosNuevaFactura,
      monto: parseFloat(datosNuevaFactura.monto),
      estado: 'pendiente',
      historial: []
    };
    setFacturas([...facturas, nuevaFactura]);
    setDatosNuevaFactura({ id: '', proveedor: '', monto: 0, formaPago: 'PPD', estado: 'pendiente', fechaProgramacion: '' });
    setMostrarDialogoCargaCxP(false);
    guardarDatos();
  };

  const crearNueveProyecto = () => {
    if (!datosNueveProyecto.nombre || !datosNueveProyecto.cliente || !datosNueveProyecto.fechaProyecto) {
      alert('Por favor completa los campos obligatorios (Nombre, Cliente, Fecha)');
      return;
    }
    const nuevoProyecto = {
      id: Date.now().toString(),
      nombre: datosNueveProyecto.nombre,
      cliente: datosNueveProyecto.cliente,
      anticipoMonto: parseFloat(datosNueveProyecto.anticipoMonto) || 0,
      anticipoCobrado: 0,
      fechaProyecto: datosNueveProyecto.fechaProyecto,
      tipoFolio: datosNueveProyecto.tipoFolio,
      folioCEM: datosNueveProyecto.folioCEM,
      numeroPedidoPlanta: datosNueveProyecto.numeroPedidoPlanta,
      kilosVendidos: parseFloat(datosNueveProyecto.kilosVendidos) || 0,
      montoNeto: parseFloat(datosNueveProyecto.montoNeto) || 0,
      fechaEntregaEstimada: datosNueveProyecto.fechaEntregaEstimada,
      facturas: [],
      fechaCreacion: new Date().toISOString().split('T')[0]
    };
    setProyectos([...proyectos, nuevoProyecto]);
    setDatosNueveProyecto({ 
      nombre: '', 
      cliente: '',
      anticipoMonto: 0, 
      fechaProyecto: '',
      tipoFolio: '',
      folioCEM: '',
      numeroPedidoPlanta: '',
      kilosVendidos: 0,
      montoNeto: 0,
      fechaEntregaEstimada: ''
    });
    setMostrarDialogoNueveProyecto(false);
    guardarDatos();
  };

  const agregarFacturaAProyecto = (proyectoId, factura) => {
    const nuevosProyectos = proyectos.map(p => {
      if (p.id === proyectoId) {
        return {
          ...p,
          facturas: [...(p.facturas || []), { ...factura, id: Date.now().toString(), estado: 'pendiente' }]
        };
      }
      return p;
    });
    setProyectos(nuevosProyectos);
    guardarDatos();
  };

  const marcarFacturaComoCobraDA = (proyectoId, facturaId) => {
    const nuevosProyectos = proyectos.map(p => {
      if (p.id === proyectoId) {
        return {
          ...p,
          facturas: (p.facturas || []).map(f => 
            f.id === facturaId ? { ...f, estado: 'cobrada' } : f
          )
        };
      }
      return p;
    });
    setProyectos(nuevosProyectos);
    guardarDatos();
  };

  const obtenerEstadisticasProyecto = (proyecto) => {
    const facturas = proyecto.facturas || [];
    const totalFacturado = facturas.reduce((s, f) => s + f.monto, 0);
    const totalCobrado = facturas.filter(f => f.estado === 'cobrada').reduce((s, f) => s + f.monto, 0);
    const pendientePorCobrar = totalFacturado - totalCobrado;
    const pendientePorFacturar = (proyecto.anticipoMonto + totalFacturado) > totalFacturado ? 0 : Math.max(0, proyecto.anticipoMonto - totalFacturado);
    
    return {
      totalFacturado,
      totalCobrado,
      pendientePorCobrar,
      pendientePorFacturar
    };
  };

  const agregarFacturaAlProyecto = () => {
    if (!datosNuevaFacturaProyecto.id || datosNuevaFacturaProyecto.monto <= 0) {
      alert('Por favor completa todos los campos');
      return;
    }
    agregarFacturaAProyecto(proyectoSeleccionado.id, {
      id: datosNuevaFacturaProyecto.id,
      monto: parseFloat(datosNuevaFacturaProyecto.monto)
    });
    setDatosNuevaFacturaProyecto({ id: '', monto: 0 });
    setMostrarDialogoAgregarFacturaProyecto(false);
    setProyectoSeleccionado(null);
    setTimeout(() => {
      const proyectoActualizado = proyectos.find(p => p.id === proyectoSeleccionado.id);
      setProyectoSeleccionado(proyectoActualizado);
    }, 100);
  };

  const abrirEditarProyecto = () => {
    setDatosEditarProyecto({ ...proyectoSeleccionado });
    setMostrarDialogoEditarProyecto(true);
  };

  const guardarEdicionProyecto = () => {
    if (!datosEditarProyecto.nombre || !datosEditarProyecto.cliente || !datosEditarProyecto.fechaProyecto) {
      alert('Por favor completa los campos obligatorios (Nombre, Cliente, Fecha)');
      return;
    }
    const proyectosActualizados = proyectos.map(p => 
      p.id === datosEditarProyecto.id ? datosEditarProyecto : p
    );
    setProyectos(proyectosActualizados);
    setProyectoSeleccionado(datosEditarProyecto);
    setMostrarDialogoEditarProyecto(false);
    guardarDatos();
  };

  const descargarFacturasAPago = () => {
    let facturasADescargar = facturas;
    
    // Filtrar por fechas de programación si están especificadas
    if (filtroFechaInicio || filtroFechaFin) {
      facturasADescargar = facturas.filter(f => {
        if (!f.fechaProgramacion) return false;
        if (filtroFechaInicio && f.fechaProgramacion < filtroFechaInicio) return false;
        if (filtroFechaFin && f.fechaProgramacion > filtroFechaFin) return false;
        return true;
      });
    }

    // Crear CSV
    let csv = 'Folio,Proveedor,Monto (MXN),Forma de Pago,Estado,Fecha Programación,Monto Formateado\n';
    
    facturasADescargar.forEach(f => {
      csv += `${f.id},"${f.proveedor}",${f.monto},"${f.formaPago || 'N/A'}","${f.estado}","${f.fechaProgramacion || 'N/A'}","${formatearMoneda(f.monto)}"\n`;
    });

    // Crear blob y descargar
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `facturas-a-pago-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatearMoneda = (monto, moneda = 'MXN') => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: moneda
    }).format(monto);
  };

  const stats = {
    totalCxP: facturas.reduce((s, f) => s + f.monto, 0),
    pendienteCxP: facturas.filter(f => f.estado !== 'pagada').reduce((s, f) => s + f.monto, 0),
    totalCxC: facturasEmitidas.reduce((s, f) => s + f.monto, 0),
    pendienteCxC: facturasEmitidas.filter(f => f.estado !== 'cobrada').reduce((s, f) => s + f.monto, 0),
    cobradoCxC: facturasEmitidas.filter(f => f.estado === 'cobrada').reduce((s, f) => s + f.monto, 0)
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b-4 border-orange-500 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex items-center gap-4 mb-4">
            <img src="estral-logo.png" alt="Estral Solutions" className="h-14 w-auto" onError={(e) => {e.target.style.display = 'none'}} />
            <div>
              <h1 className="text-3xl font-bold text-blue-900">BANCOS ESTRAL</h1>
              <p className="text-sm text-gray-600">Sistema de Gestión de Saldos • Facturas • Proyectos</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold">Saldo Inicial</p>
              <p className="text-lg font-mono font-bold text-blue-900">{new Date(fechaSaldoInicial).toLocaleDateString('es-MX')}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex gap-2 mb-8 flex-wrap">
          <button onClick={() => setVistaActual('dashboard')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vistaActual === 'dashboard' ? 'bg-blue-900 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-orange-500'}`}>📊 Dashboard</button>
          <button onClick={() => setVistaActual('bancos')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vistaActual === 'bancos' ? 'bg-blue-900 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-orange-500'}`}>🏦 Bancos</button>
          <button onClick={() => setVistaActual('cxp')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vistaActual === 'cxp' ? 'bg-blue-900 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-orange-500'}`}>📥 Por Pagar</button>
          <button onClick={() => setVistaActual('cxc')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vistaActual === 'cxc' ? 'bg-blue-900 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-orange-500'}`}>📤 Por Cobrar</button>
          <button onClick={() => setVistaActual('reportes')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${vistaActual === 'reportes' ? 'bg-blue-900 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:border-orange-500'}`}>📋 Reportes</button>
          <button onClick={() => setMostrarDialogoSaldo(true)} className="px-4 py-2 rounded-lg text-sm font-medium bg-orange-500 hover:bg-orange-600 text-white ml-auto transition-colors">⚙️ Saldos</button>
        </div>

        {vistaActual === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                <h3 className="font-semibold text-blue-900 mb-6">Saldos por Cuenta</h3>
                <div className="space-y-3">
                  {Object.entries(bancos).map(([key, b]) => (
                    <div key={key} className="flex justify-between items-center p-3 bg-gray-50 rounded border border-gray-200">
                      <span className="text-sm font-medium text-gray-700">{b.nombre}</span>
                      <span className="text-sm font-mono font-semibold text-blue-900">{formatearMoneda(b.saldo, b.moneda)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                <h3 className="font-semibold text-blue-900 mb-6">Resumen Financiero</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                    <span className="text-sm text-gray-600">Total Saldos</span>
                    <span className="font-mono font-semibold text-blue-900">{formatearMoneda(Object.values(bancos).reduce((s, b) => s + b.saldo, 0))}</span>
                  </div>
                  <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                    <span className="text-sm text-gray-600">Por Cobrar</span>
                    <span className="font-mono font-semibold text-green-600">{formatearMoneda(stats.pendienteCxC)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Por Pagar</span>
                    <span className="font-mono font-semibold text-red-600">{formatearMoneda(stats.pendienteCxP)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left font-semibold">Folio</th>
                    <th className="px-6 py-3 text-left font-semibold">Proveedor</th>
                    <th className="px-6 py-3 text-right font-semibold">Monto</th>
                    <th className="px-6 py-3 text-center font-semibold">Pago</th>
                    <th className="px-6 py-3 text-center font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {facturas.length === 0 ? (
                    <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Sin facturas</td></tr>
                  ) : (
                    facturas.map(f => (
                      <tr key={f.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setFacturaSeleccionada(f)}>
                        <td className="px-6 py-4 font-mono font-semibold">{f.id}</td>
                        <td className="px-6 py-4">{f.proveedor}</td>
                        <td className="px-6 py-4 text-right font-mono font-semibold">{formatearMoneda(f.monto)}</td>
                        <td className="px-6 py-4 text-center text-xs">{f.formaPago || 'PPD'}</td>
                        <td className="px-6 py-4 text-center"><span className={`px-2 py-1 rounded text-xs font-semibold ${f.estado === 'pagada' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>{f.estado}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {vistaActual === 'bancos' && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-blue-900 mb-6">Saldos Actuales por Cuenta</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.entries(bancos).map(([key, b]) => (
                  <div key={key} className="p-4 bg-gray-50 rounded border border-gray-200">
                    <p className="text-sm font-medium text-gray-600 mb-1">{b.nombre}</p>
                    <p className="text-lg font-mono font-semibold text-blue-900">{formatearMoneda(b.saldo, b.moneda)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {vistaActual === 'cxp' && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
              <div className="flex gap-4">
                <input type="text" placeholder="Buscar..." className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm" />
                <button onClick={() => setMostrarDialogoCargaCxP(true)} className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium">+ Agregar Factura</button>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left font-semibold">Folio</th>
                    <th className="px-6 py-3 text-left font-semibold">Proveedor</th>
                    <th className="px-6 py-3 text-right font-semibold">Monto</th>
                    <th className="px-6 py-3 text-center font-semibold">Pago</th>
                    <th className="px-6 py-3 text-center font-semibold">Fecha Programación</th>
                    <th className="px-6 py-3 text-center font-semibold">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {facturas.length === 0 ? (
                    <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Sin facturas por pagar</td></tr>
                  ) : (
                    facturas.map(f => (
                      <tr key={f.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setFacturaSeleccionada(f)}>
                        <td className="px-6 py-4 font-mono font-semibold">{f.id}</td>
                        <td className="px-6 py-4">{f.proveedor}</td>
                        <td className="px-6 py-4 text-right font-mono font-semibold">{formatearMoneda(f.monto)}</td>
                        <td className="px-6 py-4 text-center text-xs">{f.formaPago || 'PPD'}</td>
                        <td className="px-6 py-4 text-center text-xs">{f.fechaProgramacion ? new Date(f.fechaProgramacion).toLocaleDateString('es-MX') : '-'}</td>
                        <td className="px-6 py-4 text-center"><span className={`px-2 py-1 rounded text-xs font-semibold ${f.estado === 'pagada' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>{f.estado}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {vistaActual === 'cxc' && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
              <div className="flex gap-4">
                <input type="text" placeholder="Buscar proyecto..." className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm" />
                <button onClick={() => setMostrarDialogoNueveProyecto(true)} className="px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium">+ Nuevo Proyecto</button>
              </div>
            </div>

            {proyectoSeleccionado ? (
              <div className="space-y-6">
                <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
                  <button onClick={() => setProyectoSeleccionado(null)} className="text-blue-600 text-sm mb-4">← Volver a proyectos</button>
                  
                  <div className="mb-6 flex justify-between items-start">
                    <h3 className="font-semibold text-blue-900 text-lg">{proyectoSeleccionado.nombre}</h3>
                    <button onClick={abrirEditarProyecto} className="px-3 py-1 bg-blue-900 text-white rounded text-sm font-medium">✏️ Editar</button>
                  </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 pb-6 border-b">
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Nombre de Cliente</p>
                          <p className="text-sm font-medium text-blue-900 mt-1">{proyectoSeleccionado.cliente || '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Fecha de Proyecto</p>
                          <p className="text-sm font-medium text-blue-900 mt-1">{proyectoSeleccionado.fechaProyecto ? new Date(proyectoSeleccionado.fechaProyecto).toLocaleDateString('es-MX') : '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Tipo de Folio</p>
                          <p className="text-sm font-mono font-medium text-blue-900 mt-1">{proyectoSeleccionado.tipoFolio || '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Folio CEM</p>
                          <p className="text-sm font-mono font-medium text-blue-900 mt-1">{proyectoSeleccionado.folioCEM || '-'}</p>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase"># Pedido Planta</p>
                          <p className="text-sm font-mono font-medium text-blue-900 mt-1">{proyectoSeleccionado.numeroPedidoPlanta || '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Kilos Vendidos</p>
                          <p className="text-sm font-medium text-blue-900 mt-1">{proyectoSeleccionado.kilosVendidos ? proyectoSeleccionado.kilosVendidos.toLocaleString('es-MX') : '-'} kg</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Monto Neto</p>
                          <p className="text-sm font-mono font-semibold text-blue-700 mt-1">{proyectoSeleccionado.montoNeto ? formatearMoneda(proyectoSeleccionado.montoNeto) : '-'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 font-semibold uppercase">Fecha Estimada de Entrega</p>
                          <p className="text-sm font-medium text-blue-900 mt-1">{proyectoSeleccionado.fechaEntregaEstimada ? new Date(proyectoSeleccionado.fechaEntregaEstimada).toLocaleDateString('es-MX') : '-'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border-2 border-blue-900">
                      <p className="text-xs text-blue-900 mb-1 font-bold font-semibold">ANTICIPO RECIBIDO</p>
                      <p className="text-lg font-mono font-semibold text-blue-900">{formatearMoneda(proyectoSeleccionado.anticipoMonto)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded p-4 border border-purple-200">
                      <p className="text-xs text-purple-600 mb-1 font-semibold">FACTURADO</p>
                      <p className="text-lg font-mono font-semibold text-purple-900">{formatearMoneda(obtenerEstadisticasProyecto(proyectoSeleccionado).totalFacturado)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded p-4 border border-green-200">
                      <p className="text-xs text-green-600 mb-1 font-semibold">COBRADO</p>
                      <p className="text-lg font-mono font-semibold text-green-900">{formatearMoneda(obtenerEstadisticasProyecto(proyectoSeleccionado).totalCobrado)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-4 border-2 border-orange-300">
                      <p className="text-xs text-yellow-600 mb-1 font-semibold">PENDIENTE POR COBRAR</p>
                      <p className="text-lg font-mono font-semibold text-yellow-900">{formatearMoneda(obtenerEstadisticasProyecto(proyectoSeleccionado).pendientePorCobrar)}</p>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-semibold text-blue-900">Facturas del Proyecto</h4>
                      <button onClick={() => setMostrarDialogoAgregarFacturaProyecto(true)} className="px-3 py-2 bg-blue-900 text-white rounded text-sm font-medium">+ Agregar Factura</button>
                    </div>

                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left font-semibold">Folio</th>
                          <th className="px-4 py-3 text-right font-semibold">Monto</th>
                          <th className="px-4 py-3 text-center font-semibold">Estado</th>
                          <th className="px-4 py-3 text-center font-semibold">Acción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(!proyectoSeleccionado.facturas || proyectoSeleccionado.facturas.length === 0) ? (
                          <tr><td colSpan="4" className="px-4 py-8 text-center text-gray-500">Sin facturas en este proyecto</td></tr>
                        ) : (
                          proyectoSeleccionado.facturas.map(f => (
                            <tr key={f.id} className="border-b hover:bg-gray-50">
                              <td className="px-4 py-4 font-mono font-semibold text-sm">{f.id}</td>
                              <td className="px-4 py-4 text-right font-mono font-semibold text-sm">{formatearMoneda(f.monto)}</td>
                              <td className="px-4 py-4 text-center"><span className={`px-2 py-1 rounded text-xs font-semibold ${f.estado === 'cobrada' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>{f.estado}</span></td>
                              <td className="px-4 py-4 text-center">
                                {f.estado === 'pendiente' && (
                                  <button onClick={() => marcarFacturaComoCobraDA(proyectoSeleccionado.id, f.id)} className="px-3 py-1 bg-orange-500 text-white rounded text-xs font-medium">Cobrada</button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-lg overflow-x-auto shadow-sm">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Fecha</th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Proyecto</th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Cliente</th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Tipo</th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Folio CEM</th>
                      <th className="px-4 py-3 text-left font-semibold whitespace-nowrap">Pedido</th>
                      <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Kilos</th>
                      <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Monto Neto</th>
                      <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Anticipo</th>
                      <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Facturado</th>
                      <th className="px-4 py-3 text-right font-semibold whitespace-nowrap">Cobrado</th>
                      <th className="px-4 py-3 text-center font-semibold whitespace-nowrap">Entrega</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proyectos.length === 0 ? (
                      <tr><td colSpan="12" className="px-4 py-8 text-center text-gray-500">Sin proyectos creados</td></tr>
                    ) : (
                      proyectos.map(p => {
                        const stats = obtenerEstadisticasProyecto(p);
                        return (
                          <tr key={p.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setProyectoSeleccionado(p)}>
                            <td className="px-4 py-4 text-sm whitespace-nowrap">{p.fechaProyecto ? new Date(p.fechaProyecto).toLocaleDateString('es-MX') : '-'}</td>
                            <td className="px-4 py-4 font-medium text-blue-900">{p.nombre}</td>
                            <td className="px-4 py-4 text-sm">{p.cliente || '-'}</td>
                            <td className="px-4 py-4 text-sm font-mono">{p.tipoFolio || '-'}</td>
                            <td className="px-4 py-4 text-sm font-mono">{p.folioCEM || '-'}</td>
                            <td className="px-4 py-4 text-sm font-mono">{p.numeroPedidoPlanta || '-'}</td>
                            <td className="px-4 py-4 text-right font-mono text-sm">{p.kilosVendidos ? p.kilosVendidos.toLocaleString('es-MX') : '-'}</td>
                            <td className="px-4 py-4 text-right font-mono text-sm font-semibold text-blue-600">{p.montoNeto ? formatearMoneda(p.montoNeto) : '-'}</td>
                            <td className="px-4 py-4 text-right font-mono text-sm">{formatearMoneda(p.anticipoMonto)}</td>
                            <td className="px-4 py-4 text-right font-mono text-sm font-semibold text-purple-600">{formatearMoneda(stats.totalFacturado)}</td>
                            <td className="px-4 py-4 text-right font-mono text-sm font-semibold text-green-600">{formatearMoneda(stats.totalCobrado)}</td>
                            <td className="px-4 py-4 text-center text-sm whitespace-nowrap">{p.fechaEntregaEstimada ? new Date(p.fechaEntregaEstimada).toLocaleDateString('es-MX') : '-'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {vistaActual === 'reportes' && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-blue-900 mb-4">Descargar Facturas a Pago por Fecha</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-semibold mb-2 block">Fecha Inicio Programación:</label>
                  <input type="date" value={filtroFechaInicio} onChange={(e) => setFiltroFechaInicio(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
                </div>
                <div>
                  <label className="text-sm font-semibold mb-2 block">Fecha Fin Programación:</label>
                  <input type="date" value={filtroFechaFin} onChange={(e) => setFiltroFechaFin(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
                </div>
                <div className="flex items-end">
                  <button onClick={descargarFacturasAPago} className="w-full px-4 py-2 bg-blue-900 text-white rounded-lg text-sm font-medium">📥 Descargar CSV</button>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-blue-900 mb-4">Facturas Programadas para Pago</h3>
              <div className="bg-gray-50 rounded p-4 mb-4">
                <p className="text-sm text-gray-700">
                  <span className="font-semibold">{facturas.filter(f => f.fechaProgramacion && (!filtroFechaInicio || f.fechaProgramacion >= filtroFechaInicio) && (!filtroFechaFin || f.fechaProgramacion <= filtroFechaFin)).length}</span> facturas encontradas
                </p>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-6 py-3 text-left font-semibold">Folio</th>
                      <th className="px-6 py-3 text-left font-semibold">Proveedor</th>
                      <th className="px-6 py-3 text-right font-semibold">Monto</th>
                      <th className="px-6 py-3 text-center font-semibold">Forma de Pago</th>
                      <th className="px-6 py-3 text-center font-semibold">Fecha Programación</th>
                      <th className="px-6 py-3 text-center font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facturas.filter(f => f.fechaProgramacion && (!filtroFechaInicio || f.fechaProgramacion >= filtroFechaInicio) && (!filtroFechaFin || f.fechaProgramacion <= filtroFechaFin)).length === 0 ? (
                      <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Sin facturas programadas en este rango</td></tr>
                    ) : (
                      facturas.filter(f => f.fechaProgramacion && (!filtroFechaInicio || f.fechaProgramacion >= filtroFechaInicio) && (!filtroFechaFin || f.fechaProgramacion <= filtroFechaFin)).map(f => (
                        <tr key={f.id} className="border-b hover:bg-gray-50">
                          <td className="px-6 py-4 font-mono font-semibold">{f.id}</td>
                          <td className="px-6 py-4">{f.proveedor}</td>
                          <td className="px-6 py-4 text-right font-mono font-semibold">{formatearMoneda(f.monto)}</td>
                          <td className="px-6 py-4 text-center text-xs">{f.formaPago || 'N/A'}</td>
                          <td className="px-6 py-4 text-center text-sm">{f.fechaProgramacion ? new Date(f.fechaProgramacion).toLocaleDateString('es-MX') : 'N/A'}</td>
                          <td className="px-6 py-4 text-center"><span className={`px-2 py-1 rounded text-xs font-semibold ${f.estado === 'pagada' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>{f.estado}</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-50 to-slate-50 border border-blue-200 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-blue-900 mb-2">Resumen de Pagos Programados</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded p-4 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1">Total a Pagar</p>
                  <p className="text-xl font-mono font-semibold text-blue-900">{formatearMoneda(facturas.filter(f => f.fechaProgramacion && (!filtroFechaInicio || f.fechaProgramacion >= filtroFechaInicio) && (!filtroFechaFin || f.fechaProgramacion <= filtroFechaFin)).reduce((s, f) => s + f.monto, 0))}</p>
                </div>
                <div className="bg-white rounded p-4 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1">Pendientes de Pagar</p>
                  <p className="text-xl font-mono font-semibold text-yellow-600">{formatearMoneda(facturas.filter(f => f.estado === 'pendiente' && f.fechaProgramacion && (!filtroFechaInicio || f.fechaProgramacion >= filtroFechaInicio) && (!filtroFechaFin || f.fechaProgramacion <= filtroFechaFin)).reduce((s, f) => s + f.monto, 0))}</p>
                </div>
                <div className="bg-white rounded p-4 border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1">Pagadas</p>
                  <p className="text-xl font-mono font-semibold text-green-600">{formatearMoneda(facturas.filter(f => f.estado === 'pagada' && f.fechaProgramacion && (!filtroFechaInicio || f.fechaProgramacion >= filtroFechaInicio) && (!filtroFechaFin || f.fechaProgramacion <= filtroFechaFin)).reduce((s, f) => s + f.monto, 0))}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {mostrarDialogoSaldo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-96 overflow-y-auto">
            <div className="border-b p-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold">Configurar Saldos</h2>
              <button onClick={() => setMostrarDialogoSaldo(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="pb-4 border-b border-gray-200">
                <label className="text-sm font-semibold mb-1 block">Fecha de Saldo Inicial</label>
                <input type="date" value={fechaSaldoInicial} onChange={(e) => setFechaSaldoInicial(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              {Object.entries(bancos).map(([key, b]) => (
                <div key={key}>
                  <label className="text-sm font-semibold mb-1 block">{b.nombre}</label>
                  <input type="number" defaultValue={b.saldo} onChange={(e) => setBancos(prev => ({ ...prev, [key]: { ...prev[key], saldo: parseFloat(e.target.value) || 0 } }))} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
                </div>
              ))}
            </div>
            <div className="border-t p-4 flex gap-3">
              <button onClick={() => setMostrarDialogoSaldo(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Cancelar</button>
              <button onClick={() => { guardarDatos(); setMostrarDialogoSaldo(false); }} className="flex-1 px-4 py-2 bg-blue-900 text-white rounded-lg font-medium">Guardar</button>
            </div>
          </div>
        </div>
      )}

      {mostrarDialogoNueveProyecto && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-96 overflow-y-auto">
            <div className="border-b p-4 flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-lg font-semibold">Crear Nuevo Proyecto</h2>
              <button onClick={() => setMostrarDialogoNueveProyecto(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold mb-2 block">Nombre del Proyecto: *</label>
                <input type="text" value={datosNueveProyecto.nombre} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, nombre: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ej: Proyecto XYZ" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Nombre de Cliente: *</label>
                <input type="text" value={datosNueveProyecto.cliente} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, cliente: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ej: Cliente ABC" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Fecha de Proyecto: *</label>
                <input type="date" value={datosNueveProyecto.fechaProyecto} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, fechaProyecto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Tipo de Folio (OES/OSM/OHD):</label>
                <select value={datosNueveProyecto.tipoFolio} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, tipoFolio: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm">
                  <option value="">Seleccionar...</option>
                  <option value="OES">OES</option>
                  <option value="OSM">OSM</option>
                  <option value="OHD">OHD</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Folio CEM:</label>
                <input type="text" value={datosNueveProyecto.folioCEM} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, folioCEM: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ej: CEM-12345" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block"># Pedido Planta:</label>
                <input type="text" value={datosNueveProyecto.numeroPedidoPlanta} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, numeroPedidoPlanta: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ej: PED-001" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Kilos Vendidos:</label>
                <input type="number" value={datosNueveProyecto.kilosVendidos} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, kilosVendidos: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.00" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Monto Neto:</label>
                <input type="number" value={datosNueveProyecto.montoNeto} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, montoNeto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.00" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Anticipo Recibido:</label>
                <input type="number" value={datosNueveProyecto.anticipoMonto} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, anticipoMonto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.00" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Fecha Estimada de Entrega:</label>
                <input type="date" value={datosNueveProyecto.fechaEntregaEstimada} onChange={(e) => setDatosNueveProyecto({...datosNueveProyecto, fechaEntregaEstimada: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <p className="text-xs text-gray-500">* Campos obligatorios</p>
            </div>
            <div className="border-t p-4 flex gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setMostrarDialogoNueveProyecto(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Cancelar</button>
              <button onClick={crearNueveProyecto} className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg font-medium">Crear Proyecto</button>
            </div>
          </div>
        </div>
      )}

      {mostrarDialogoEditarProyecto && datosEditarProyecto && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-96 overflow-y-auto">
            <div className="border-b p-4 flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-lg font-semibold">Editar Proyecto</h2>
              <button onClick={() => setMostrarDialogoEditarProyecto(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold mb-2 block">Nombre del Proyecto: *</label>
                <input type="text" value={datosEditarProyecto.nombre} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, nombre: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Nombre de Cliente: *</label>
                <input type="text" value={datosEditarProyecto.cliente} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, cliente: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Fecha de Proyecto: *</label>
                <input type="date" value={datosEditarProyecto.fechaProyecto} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, fechaProyecto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Tipo de Folio (OES/OSM/OHD):</label>
                <select value={datosEditarProyecto.tipoFolio} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, tipoFolio: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm">
                  <option value="">Seleccionar...</option>
                  <option value="OES">OES</option>
                  <option value="OSM">OSM</option>
                  <option value="OHD">OHD</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Folio CEM:</label>
                <input type="text" value={datosEditarProyecto.folioCEM} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, folioCEM: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block"># Pedido Planta:</label>
                <input type="text" value={datosEditarProyecto.numeroPedidoPlanta} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, numeroPedidoPlanta: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Kilos Vendidos:</label>
                <input type="number" value={datosEditarProyecto.kilosVendidos} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, kilosVendidos: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Monto Neto:</label>
                <input type="number" value={datosEditarProyecto.montoNeto} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, montoNeto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Anticipo Recibido:</label>
                <input type="number" value={datosEditarProyecto.anticipoMonto} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, anticipoMonto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Fecha Estimada de Entrega:</label>
                <input type="date" value={datosEditarProyecto.fechaEntregaEstimada} onChange={(e) => setDatosEditarProyecto({...datosEditarProyecto, fechaEntregaEstimada: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
              <p className="text-xs text-gray-500">* Campos obligatorios</p>
            </div>
            <div className="border-t p-4 flex gap-3 sticky bottom-0 bg-white">
              <button onClick={() => setMostrarDialogoEditarProyecto(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Cancelar</button>
              <button onClick={guardarEdicionProyecto} className="flex-1 px-4 py-2 bg-blue-900 text-white rounded-lg font-medium">Guardar Cambios</button>
            </div>
          </div>
        </div>
      )}

      {mostrarDialogoAgregarFacturaProyecto && proyectoSeleccionado && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="border-b p-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold">Agregar Factura - {proyectoSeleccionado.nombre}</h2>
              <button onClick={() => setMostrarDialogoAgregarFacturaProyecto(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold mb-2 block">Número de Factura:</label>
                <input type="text" value={datosNuevaFacturaProyecto.id} onChange={(e) => setDatosNuevaFacturaProyecto({...datosNuevaFacturaProyecto, id: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ej: FAC-001" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Monto de Factura:</label>
                <input type="number" value={datosNuevaFacturaProyecto.monto} onChange={(e) => setDatosNuevaFacturaProyecto({...datosNuevaFacturaProyecto, monto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.00" />
              </div>
            </div>
            <div className="border-t p-4 flex gap-3">
              <button onClick={() => setMostrarDialogoAgregarFacturaProyecto(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Cancelar</button>
              <button onClick={agregarFacturaAlProyecto} className="flex-1 px-4 py-2 bg-blue-900 text-white rounded-lg font-medium">Agregar</button>
            </div>
          </div>
        </div>
      )}

      {mostrarDialogoCargaCxP && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="border-b p-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold">Agregar Factura por Pagar</h2>
              <button onClick={() => setMostrarDialogoCargaCxP(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold mb-2 block">Folio:</label>
                <input type="text" value={datosNuevaFactura.id} onChange={(e) => setDatosNuevaFactura({...datosNuevaFactura, id: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Ej: INV-001" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Proveedor:</label>
                <input type="text" value={datosNuevaFactura.proveedor} onChange={(e) => setDatosNuevaFactura({...datosNuevaFactura, proveedor: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="Nombre del proveedor" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Monto:</label>
                <input type="number" value={datosNuevaFactura.monto} onChange={(e) => setDatosNuevaFactura({...datosNuevaFactura, monto: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" placeholder="0.00" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Forma de Pago:</label>
                <select value={datosNuevaFactura.formaPago} onChange={(e) => setDatosNuevaFactura({...datosNuevaFactura, formaPago: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm">
                  <option value="PPD">PPD (Pago Posterior a la Entrega)</option>
                  <option value="PUE">PUE (Pago Único en Efectivo)</option>
                  <option value="TRANSF">Transferencia</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Fecha Programación de Pago:</label>
                <input type="date" value={datosNuevaFactura.fechaProgramacion} onChange={(e) => setDatosNuevaFactura({...datosNuevaFactura, fechaProgramacion: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm" />
              </div>
            </div>
            <div className="border-t p-4 flex gap-3">
              <button onClick={() => setMostrarDialogoCargaCxP(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Cancelar</button>
              <button onClick={agregarFacturaCxP} className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg font-medium">Agregar</button>
            </div>
          </div>
        </div>
      )}

      

      {facturaSeleccionada && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-end">
          <div className="bg-white w-full max-w-md shadow-xl overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between">
              <h2 className="text-xl font-semibold">Detalles</h2>
              <button onClick={() => setFacturaSeleccionada(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <p className="text-xs text-gray-600 uppercase font-semibold">Folio</p>
                <p className="font-bold text-lg mt-1">{facturaSeleccionada.id}</p>
              </div>
              <div>
                <p className="text-xs text-gray-600 uppercase font-semibold">Monto</p>
                <p style={{ fontFamily: 'IBM Plex Mono' }} className="font-bold text-lg mt-1">{formatearMoneda(facturaSeleccionada.monto)}</p>
              </div>
              {facturaSeleccionada.estado !== 'pagada' && (
                <button onClick={() => setMostrarDialogoBanco(true)} className="w-full bg-orange-500 text-white py-2 rounded-lg font-medium">Registrar Pago</button>
              )}
            </div>
          </div>
        </div>
      )}

      {mostrarDialogoBanco && facturaSeleccionada && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="border-b p-4 flex justify-between">
              <h2 className="text-lg font-semibold">Seleccionar Banco</h2>
              <button onClick={() => setMostrarDialogoBanco(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-semibold mb-2 block">Banco:</label>
                <select value={bancoSeleccionado} onChange={(e) => setBancoSeleccionado(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">Seleccionar...</option>
                  {Object.entries(bancos).map(([key, b]) => (<option key={key} value={key}>{b.nombre}</option>))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold mb-2 block">Fecha:</label>
                <input type="date" value={fechaPago} onChange={(e) => setFechaPago(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
              </div>
            </div>
            <div className="border-t p-4 flex gap-3">
              <button onClick={() => setMostrarDialogoBanco(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg">Cancelar</button>
              <button onClick={() => { procesarPago(facturaSeleccionada, bancoSeleccionado, fechaPago); setMostrarDialogoBanco(false); setFacturaSeleccionada(null); }} className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg font-medium">Confirmar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BancosEstral;
