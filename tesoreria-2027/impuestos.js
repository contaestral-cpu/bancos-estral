// Impuestos mensuales de persona moral, régimen general (601). Se agrega a T de logica.js.
{
const T0 = typeof module !== 'undefined' ? require('./logica.js') : T, r2 = T0.r2;
T0.TASA_ISR = 0.30;
// Pesos cerrados: de 1 a 50 centavos hacia abajo, de 51 a 99 hacia arriba (CFF, art. 20).
T0.pesos = n => Math.max(0, Math.ceil(r2(n) - 0.5));
// Día 17 del mes siguiente; si cae en fin de semana, el lunes. No considera días festivos.
T0.venceImp = mes => { let d = T0.masMeses(mes + '-17', 1); const s = new Date(T0.ms(d)).getUTCDay(); return s === 6 ? T0.masDias(d, 2) : s === 0 ? T0.masDias(d, 1) : d; };
// Valor sin IVA, retenciones ni otros impuestos.
T0.baseFac = f => r2(f.total - (f.iva || 0) + (f.retIva || 0) + (f.retIsr || 0) - (f.otros || 0));

T0.impuestos = ({ facturas, movs, cuentas, docs, tcGeneral, anio }) => {
  const F = Object.fromEntries(facturas.map(f => [f.id, f])), C = Object.fromEntries(cuentas.map(c => [c.id, c]));
  const D = Object.fromEntries(docs.map(d => [d.id, d])), ini = D.inicial || {};
  const listoISR = ini.cu != null && ini.cu !== '' && !!ini.factor;
  let factor = Number(ini.factor) || 1;
  let favor = ini.favorIva || 0, retPrev = ini.retIva || 0, acum = 0, retAcum = 0, pagos = 0, cu = ini.cu || 0;
  return Array.from({ length: 12 }, (_, i) => {
    const mes = `${anio}-${String(i + 1).padStart(2, '0')}`, d = D[mes] || {}, enMes = f => f.slice(0, 7) === mes;
    const r = { mes, d, vence: T0.venceImp(mes), causado: [], acred: [], fuera: [], ingresos: [], reten: [], efectivo: [], notas: 0 };
    let causado = 0, retCli = 0, acre = 0, retIva = 0, retIsr = 0, retIvaOk = 0;
    const conv = (m, f) => f.moneda === 'MXN' ? 1 : C[m.cuenta]?.moneda === 'MXN' ? m.monto / m.aplicado : m.tc || f.tc || tcGeneral || 0;
    for (const m of movs) {
      if (!enMes(m.fecha)) continue;
      if (m.tipo === 'ingreso' || m.tipo === 'egreso') {
        const k = C[m.cuenta]?.moneda === 'USD' ? m.tc || tcGeneral || 0 : 1;
        if (!k) { r.fuera.push({ m, por: 'Falta tipo de cambio', iva: 0, falta: 1 }); continue; }
        if (m.categoria === 'Intereses') { const v = r2(m.monto * k); r.intereses = r2((r.intereses || 0) + v); }
        if (m.iva) { const v = r2(m.iva * k); if (m.tipo === 'ingreso') { causado += v; r.causado.push({ m, iva: v }); } else { acre += v; r.acred.push({ m, iva: v }); } }
        continue;
      }
      const f = F[m.factura]; if (!f) continue;
      const k = conv(m, f), p = m.aplicado / f.total;
      if (m.tipo === 'nota') { if (f.tipo === 'cxc') r.notas = r2(r.notas + T0.baseFac(f) * p * (k || 0)); continue; }
      if (m.tipo !== 'pago' && m.tipo !== 'cobro') continue;
      if (f.iva == null) { r.fuera.push({ m, f, por: 'Falta el desglose de IVA', iva: 0, falta: 1 }); continue; }
      if (!k) { r.fuera.push({ m, f, por: 'Falta tipo de cambio', iva: 0, falta: 1 }); continue; }
      const iva = r2(f.iva * p * k), ri = r2((f.retIva || 0) * p * k), rs = r2((f.retIsr || 0) * p * k);
      if (f.tipo === 'cxc') {
        causado += iva; retCli += ri; retAcum += rs; r.retIsrCli = r2((r.retIsrCli || 0) + rs);
        if (iva) r.causado.push({ m, f, iva, ret: ri });
      } else {
        retIva += ri; retIsr += rs; if (ri || rs) r.reten.push({ m, f, iva: ri, isr: rs });
        if (iva) {
          const por = !f.metodo ? 'Sin CFDI' : f.ded === 'no' ? 'Gasto no deducible' : f.metodo === 'PPD' && !m.rep ? 'Falta complemento de pago' : '';
          if (por) r.fuera.push({ m, f, por, iva });
          else { acre += iva - ri; retIvaOk += ri; r.acred.push({ m, f, iva: r2(iva - ri) }); }
        }
        if (C[m.cuenta]?.tipo === 'caja' && m.aplicado * k > 2000) r.efectivo.push(f);
      }
    }
    // IVA. Lo retenido a proveedores se acredita en la declaración siguiente a su entero (LIVA 5-IV).
    const v = r.iva = { causado: r2(causado), ajC: d.ajCausado || 0, retCli: r2(retCli), acred: r2(acre), retPrev: r2(retPrev), ajA: d.ajAcred || 0, favorIni: r2(favor) };
    v.neto = r2(v.causado + v.ajC - v.retCli - v.acred - v.retPrev - v.ajA);
    v.usado = r2(Math.min(favor, Math.max(0, v.neto))); v.cargo = T0.pesos(Math.max(0, v.neto - v.usado));
    favor = v.favorFin = r2(favor - v.usado + Math.max(0, -v.neto)); retPrev = retIvaOk;
    // ISR provisional, acumulado desde enero (LISR 14).
    let ing = 0;
    for (const f of facturas) if (f.tipo === 'cxc' && enMes(f.fecha)) {
      const k = f.moneda === 'MXN' ? 1 : f.tc || tcGeneral || 0;
      if (!f.metodo) { r.fuera.push({ f, por: 'Ingreso sin CFDI, no sumado al ISR', iva: 0 }); continue; }
      if (f.iva == null || !k) { if (!r.fuera.some(x => x.f === f && x.falta)) r.fuera.push({ f, por: k ? 'Falta el desglose de IVA' : 'Falta tipo de cambio', iva: 0, falta: 1 }); continue; }
      const b = r2(T0.baseFac(f) * k); ing += b; r.ingresos.push({ f, base: b });
    }
    // Coeficiente y factor salen de la última anual presentada: pueden cambiar a medio año.
    if (d.cu != null && d.cu !== '') cu = d.cu;
    if (d.factor) factor = Number(d.factor);
    const grande = factor > 1;
    r.intereses = r.intereses || 0; acum = r2(acum + ing + r.intereses + (d.ajIng || 0)); retAcum = r2(retAcum + (d.isrBancos || 0));
    const s = r.isr = { listo: listoISR, mes: r2(ing), ajIng: d.ajIng || 0, acum, cu, factor, grande };
    s.utilidad = r2(acum * cu * factor); s.ptu = r2((ini.ptu || 0) / 8 * Math.max(0, i - 3));
    const antes = Math.max(0, s.utilidad - s.ptu);
    s.perdidas = r2(Math.min(ini.perdidas || 0, grande ? antes * 0.5 : antes)); s.base = r2(antes - s.perdidas);
    s.impuesto = r2(s.base * T0.TASA_ISR); s.pagos = pagos; s.ret = retAcum;
    s.calculado = listoISR ? T0.pesos(Math.max(0, s.impuesto - pagos - retAcum)) : 0;
    s.declarado = d.isrDecl ?? null; s.cargo = s.declarado ?? s.calculado; pagos = r2(pagos + s.cargo);
    r.ret = { iva: T0.pesos(retIva), isr: T0.pesos(retIsr) };
    r.nom = { isr: T0.pesos(d.nomIsr || 0), isn: T0.pesos((d.nomBase || 0) * (ini.isn || 0) / 100), seg: r2((d.nomImss || 0) + (d.nomInfonavit || 0)), sinTasa: d.nomBase > 0 && ini.isn == null };
    r.total = { sat: r2(v.cargo + s.cargo + r.ret.iva + r.ret.isr + r.nom.isr), isn: r.nom.isn, seg: r.nom.seg };
    r.pagado = { sat: 0, isn: 0, seg: 0 };
    for (const m of movs) if (m.imp === mes) r.pagado[m.cual] = r2(r.pagado[m.cual] + m.monto);
    r.pend = Object.fromEntries(['sat', 'isn', 'seg'].map(k => [k, r2(Math.max(0, r.total[k] - r.pagado[k]))]));
    r.incompleto = r.fuera.some(x => x.falta);
    return r;
  });
};
if (typeof module !== 'undefined') module.exports = T0;
}
