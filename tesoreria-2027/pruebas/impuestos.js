const T=require('../impuestos.js'),a=require('assert');
const f=o=>({moneda:'MXN',metodo:'PUE',fecha:'2027-01-05',iva:0,retIva:0,retIsr:0,otros:0,...o}),m=o=>({cuenta:'b',fecha:'2027-01-10',...o});
const cuentas=[{id:'b',moneda:'MXN',tipo:'banco'},{id:'d',moneda:'USD',tipo:'banco'},{id:'c',moneda:'MXN',tipo:'caja'}];
const base={cuentas,tcGeneral:0,anio:'2027'};
const facturas=[f({id:'v',tipo:'cxc',total:1160000,iva:160000}),f({id:'g',tipo:'cxp',total:116000,iva:16000}),f({id:'p',tipo:'cxp',metodo:'PPD',total:11600,iva:1600}),
 // honorarios: 10,000 + 1,600 IVA - 1,066.67 IVA ret - 1,000 ISR ret
 f({id:'h',tipo:'cxp',total:9533.33,iva:1600,retIva:1066.67,retIsr:1000}),f({id:'u',tipo:'cxc',moneda:'USD',total:1160,iva:160,tc:18,fecha:'2027-02-01'})];
const movs=[m({tipo:'cobro',factura:'v',aplicado:580000,monto:580000}),m({tipo:'pago',factura:'g',aplicado:116000,monto:116000}),m({tipo:'pago',factura:'p',aplicado:11600,monto:11600}),m({tipo:'pago',factura:'h',aplicado:9533.33,monto:9533.33}),
 m({tipo:'egreso',categoria:'Comisiones bancarias',monto:116,iva:16}),m({tipo:'cobro',factura:'u',aplicado:1160,monto:21460,fecha:'2027-02-05'}),m({tipo:'egreso',monto:1000,imp:'2027-01',cual:'sat'})];
let R=T.impuestos({...base,facturas,movs,docs:[{id:'inicial',cu:.1,factor:'1',favorIva:3000,retIva:500,isn:3},{id:'2027-01',nomBase:100000,nomIsr:9000,nomImss:20000},{id:'2027-02',ajAcred:5000}]}),[e,b]=R;
a.equal(e.iva.causado,80000);a.equal(e.iva.acred,16549.33);a.equal(e.iva.neto,62950.67);a.equal(e.iva.cargo,59951);a.equal(e.iva.favorFin,0);
a.equal(e.isr.acum,1000000);a.equal(e.isr.cargo,30000);a.deepEqual(e.ret,{iva:1067,isr:1000});a.equal(e.nom.isn,3000);
a.equal(e.total.sat,59951+30000+1067+1000+9000);a.equal(e.pend.sat,e.total.sat-1000);a.equal(e.vence,'2027-02-17');a.equal(R[3].vence,'2027-05-17');a.equal(R[6].vence,'2027-08-17');
a.equal(e.fuera[0].por,'Falta complemento de pago');
// febrero: 160 USD a 18.50; acredita la retención de enero; lo negativo queda a favor
a.equal(b.iva.causado,2960);a.equal(b.iva.retPrev,1066.67);a.equal(b.iva.neto,-3106.67);a.equal(b.iva.favorFin,3106.67);
a.equal(b.isr.acum,1018000);a.equal(b.isr.cargo,540);a.equal(R[2].isr.cargo,0);
// empresa grande: factor y tope de pérdidas
R=T.impuestos({...base,facturas,movs,docs:[{id:'inicial',cu:.1,factor:'2.6162',perdidas:1e6}]});a.equal(R[0].isr.utilidad,261620);a.equal(R[0].isr.perdidas,130810);a.equal(R[0].isr.cargo,39243);
// nueva anual en marzo: cambian coeficiente y factor
R=T.impuestos({...base,facturas,movs:[],docs:[{id:'inicial',cu:.1,factor:'2.6162',perdidas:1e6},{id:'2027-03',cu:.2,factor:'1.0658'}]});
a.equal(R[1].isr.factor,2.6162);a.equal(R[2].isr.factor,1.0658);a.equal(R[2].isr.utilidad,216996.88);a.equal(R[2].isr.perdidas,108498.44);a.equal(R[11].isr.factor,1.0658);
// lo declarado manda en los meses siguientes; coeficiente nuevo en marzo; PTU desde mayo en octavos
R=T.impuestos({...base,facturas,movs:[],docs:[{id:'inicial',cu:.1,factor:'1',ptu:8000},{id:'2027-01',isrDecl:25000},{id:'2027-03',cu:.2}]});
a.equal(R[1].isr.pagos,25000);a.equal(R[1].isr.cargo,5540);a.equal(R[2].isr.cargo,30540);a.equal(R[3].isr.ptu,0);a.equal(R[4].isr.ptu,1000);a.equal(R[11].isr.ptu,8000);
// sin datos no inventa
R=T.impuestos({...base,facturas:[{...facturas[0],iva:undefined}],movs:[movs[0]],docs:[]});a.equal(R[0].isr.listo,false);a.equal(R[0].total.sat,0);a.ok(R[0].incompleto);a.equal(R[0].fuera.length,1);
a.equal(T.pesos(10.5),10);a.equal(T.pesos(10.51),11);a.equal(T.venceImp('2027-03'),'2027-04-19');
console.log('impuestos ok');
