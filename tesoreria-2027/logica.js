// Cálculos de tesorería. Sin acceso a la pantalla ni a la base, para poder probarlos.
const T = {};
T.r2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
T.hoy = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
T.ms = f => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d); };
T.masDias = (f, n) => new Date(T.ms(f) + n * 864e5).toISOString().slice(0, 10);
T.masMeses = (f, n) => {
  const [a, m, d] = f.split('-').map(Number), fin = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 + n, Math.min(d, fin))).toISOString().slice(0, 10);
};
T.dias = (a, b) => Math.round((T.ms(b) - T.ms(a)) / 864e5);
T.lunes = f => T.masDias(f, -((new Date(T.ms(f)).getUTCDay() + 6) % 7));

// Efecto de un movimiento en una cuenta. Las notas de crédito no tocan bancos.
T.efecto = (m, id) => {
  let e = 0;
  if (m.cuenta === id) {
    if (m.tipo === 'cobro' || m.tipo === 'ingreso') e += m.monto;
    if (m.tipo === 'pago' || m.tipo === 'egreso' || m.tipo === 'traspaso') e -= m.monto;
  }
  if (m.tipo === 'traspaso' && m.destino === id) e += m.montoDestino;
  return e;
};
T.saldoCuenta = (c, movs, filtro) => T.r2(movs.reduce((s, m) => !filtro || filtro(m) ? s + T.efecto(m, c.id) : s, c.saldoInicial || 0));

// Agrega a cada factura lo aplicado, su saldo y su estado.
T.facturas = (fs, movs, hoy) => {
  const ap = {}, nc = {};
  for (const m of movs) if (m.factura) {
    ap[m.factura] = (ap[m.factura] || 0) + m.aplicado;
    if (m.tipo === 'nota') nc[m.factura] = (nc[m.factura] || 0) + m.aplicado;
  }
  return fs.map(f => {
    const aplicado = T.r2(ap[f.id] || 0), saldo = T.r2(f.total - (f.previo || 0) - aplicado);
    const cuando = f.programada || f.vence;
    const estado = saldo <= 0 ? 'liquidada' : f.vence < hoy ? 'vencida' : aplicado || f.previo ? 'parcial' : 'pendiente';
    return { ...f, aplicado, notas: T.r2(nc[f.id] || 0), saldo, cuando, estado, atraso: saldo > 0 ? Math.max(0, T.dias(f.vence, hoy)) : 0 };
  });
};
T.TRAMOS = ['Por vencer', '1 a 30 días', '31 a 60', '61 a 90', 'Más de 90'];
T.tramo = d => d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4;

// Convierte a pesos; null si es dólar y no hay tipo de cambio.
T.mxn = (n, moneda, tc) => moneda === 'MXN' ? n : tc > 0 ? n * tc : null;
// Suma por moneda y en pesos.
T.sumar = (xs, tc) => {
  const s = { MXN: 0, USD: 0 };
  for (const [n, mon] of xs) s[mon] += n;
  s.MXN = T.r2(s.MXN); s.USD = T.r2(s.USD);
  s.total = T.r2(s.MXN + (tc > 0 ? s.USD * tc : 0));
  s.faltaTC = s.USD !== 0 && !(tc > 0);
  return s;
};

// Flujo a 13 semanas. Lo vencido por pagar cae en la primera semana;
// lo vencido por cobrar no se cuenta hasta que tenga nueva fecha programada.
T.flujo = (disponible, facturas, tc, base, n = 13) => {
  const ini = T.lunes(base);
  const sem = Array.from({ length: n }, (_, i) => ({ ini: T.masDias(ini, i * 7), fin: T.masDias(ini, i * 7 + 6), entra: 0, sale: 0, items: [] }));
  const fuera = { cobroVencido: [], sinTC: [], despues: 0 };
  for (const f of facturas) {
    if (f.saldo <= 0) continue;
    const v = T.mxn(f.saldo, f.moneda, tc);
    if (f.tipo === 'cxc' && f.cuando < base) { fuera.cobroVencido.push(f); continue; }
    if (v === null) { fuera.sinTC.push(f); continue; }
    const i = Math.max(0, Math.floor(T.dias(ini, f.cuando) / 7));
    if (i >= n) { fuera.despues++; continue; }
    sem[i][f.tipo === 'cxc' ? 'entra' : 'sale'] += v;
    sem[i].items.push({ f, v: T.r2(v) });
  }
  let s = disponible;
  for (const w of sem) { w.entra = T.r2(w.entra); w.sale = T.r2(w.sale); s = T.r2(s + w.entra - w.sale); w.saldo = s; }
  return { sem, fuera };
};

T.proyecto = (p, facturas) => {
  const fs = facturas.filter(f => f.tipo === 'cxc' && f.proyecto === p.id && f.moneda === p.moneda);
  const otras = facturas.filter(f => f.tipo === 'cxc' && f.proyecto === p.id && f.moneda !== p.moneda).length;
  const facturado = T.r2(fs.reduce((s, f) => s + f.total - f.notas, 0));
  const porCobrar = T.r2(fs.reduce((s, f) => s + Math.max(0, f.saldo), 0));
  return { facturado, porCobrar, cobrado: T.r2(facturado - porCobrar), porFacturar: T.r2(Math.max(0, (p.valor || 0) - facturado)), otras };
};

// Lee un CFDI 3.3 o 4.0. Devuelve {f} con la factura o {error}.
T.cfdi = (xml, cfg, tipoVista) => {
  const doc = new DOMParser().parseFromString(xml.replace(/^\uFEFF/, ''), 'text/xml');
  const q = n => doc.getElementsByTagNameNS('*', n)[0], c = doc.documentElement;
  if (doc.getElementsByTagName('parsererror').length || c.localName !== 'Comprobante') return { error: 'No es un CFDI válido' };
  const a = (e, k) => (e && e.getAttribute(k)) || '';
  const clase = a(c, 'TipoDeComprobante');
  if (clase !== 'I') return { error: { E: 'Nota de crédito: aplícala desde la factura', P: 'Complemento de pago: márcalo en el pago', N: 'Recibo de nómina', T: 'Traslado' }[clase] || 'Tipo de comprobante no reconocido' };
  const uuid = a(q('TimbreFiscalDigital'), 'UUID').toLowerCase();
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uuid)) return { error: 'Sin timbre fiscal (UUID)' };
  const moneda = a(c, 'Moneda') || 'MXN';
  if (moneda !== 'MXN' && moneda !== 'USD') return { error: 'Moneda no manejada: ' + moneda };
  const total = Number(a(c, 'Total')), fecha = a(c, 'Fecha').slice(0, 10);
  if (!(total > 0) || !/^\d{4}-\d\d-\d\d$/.test(fecha)) return { error: 'Sin total o fecha' };
  const em = q('Emisor'), re = q('Receptor'), rfc = (cfg.rfc || '').toUpperCase();
  let tipo = tipoVista;
  if (rfc) {
    if (a(em, 'Rfc').toUpperCase() === rfc) tipo = 'cxc';
    else if (a(re, 'Rfc').toUpperCase() === rfc) tipo = 'cxp';
    else return { error: 'Ni emisor ni receptor tienen tu RFC' };
  }
  const otro = tipo === 'cxp' ? em : re, metodo = a(c, 'MetodoPago') || 'PUE';
  const dias = metodo === 'PUE' ? 0 : tipo === 'cxp' ? cfg.diasProv : cfg.diasCli;
  // Impuestos del comprobante completo: el nodo hijo directo, no los de cada concepto.
  const imp = [...c.children].find(e => e.localName === 'Impuestos'), n2 = (e, k) => Number(a(e, k)) || 0;
  const suma = (nodo, clave) => T.r2([...(imp ? imp.getElementsByTagNameNS('*', nodo) : [])].filter(e => a(e, 'Impuesto') === clave).reduce((s, e) => s + n2(e, 'Importe'), 0));
  const iva = suma('Traslado', '002'), retIva = suma('Retencion', '002'), retIsr = suma('Retencion', '001');
  const otros = T.r2(total - (n2(c, 'SubTotal') - n2(c, 'Descuento')) - iva + retIva + retIsr);
  return { f: { id: 'cfdi-' + uuid, iva, retIva, retIsr, otros, tc: moneda === 'USD' ? n2(c, 'TipoCambio') : 0, ded: 'si', tipo, uuid, folio: a(c, 'Serie') + a(c, 'Folio') || uuid.slice(-8).toUpperCase(), tercero: a(otro, 'Nombre') || a(otro, 'Rfc'), rfc: a(otro, 'Rfc'),
    fecha, vence: T.masDias(fecha, dias), programada: '', moneda, total: T.r2(total), previo: 0, metodo, proyecto: '', concepto: a(q('Concepto'), 'Descripcion').slice(0, 200) } };
};
T.duplicada = (f, fs) => fs.find(x => x.id !== f.id && f.folio && x.tipo === f.tipo && x.folio.toLowerCase() === f.folio.toLowerCase() &&
  (f.rfc && x.rfc ? f.rfc === x.rfc : x.tercero.trim().toLowerCase() === f.tercero.trim().toLowerCase() || x.total === f.total));

T.csv = filas => '\uFEFF' + filas.map(r => r.map(v => {
  let s = String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}).join(',')).join('\r\n');
if (typeof module !== 'undefined') module.exports = T;
