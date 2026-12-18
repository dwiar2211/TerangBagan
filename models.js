// Model 3D: paket baterai TB-01, lampu LED, driver, kabel, dan kit lengkap.
import { THREE, MAT, BX, CY, CYZ, CYX, add, grp, merged, tube, rod, hs, decal, put, plug, glow, mergeGeometries } from './common.js';

/* ------------------------------------------------------------------ */
/* QR (pola contoh, bukan kode yang bisa dipindai)                      */
function qrGeo() {
  const n = 15, c = 0.0055; let s = 4242;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const fin = (i, j) => {
    for (const [a, b] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
      const u = i - a, v = j - b;
      if (u >= 0 && u < 7 && v >= 0 && v < 7) {
        const ring = u === 0 || u === 6 || v === 0 || v === 6, core = u >= 2 && u <= 4 && v >= 2 && v <= 4;
        return ring || core ? 1 : 0;
      }
    }
    return null;
  };
  const parts = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const f = fin(i, j), on = f === null ? rnd() > 0.5 : f === 1;
    if (on) parts.push(new THREE.BoxGeometry(c * 0.94, c * 0.94, 0.0012).translate((i - (n - 1) / 2) * c, ((n - 1) / 2 - j) * c, 0));
  }
  return mergeGeometries(parts);
}

/* ------------------------------------------------------------------ */
/* PAKET TB-01: 42 x 26 x 22 cm, depan menghadap +Z                     */
export function buildPack({ lite = false, soc = 0.75, pins = !lite } = {}) {
  const W = 0.42, H = 0.26, D = 0.22, t = 0.012, fr = 0.014;
  const g = new THREE.Group(); g.name = 'Paket_TB-01';
  const caseM = lite ? MAT.case : MAT.case.clone(), panM = lite ? MAT.panel : MAT.panel.clone();
  const tub = grp('Kotak_belakang', g);
  const d = D - fr, zc = -D / 2 + d / 2;
  add(tub, BX(W - 2 * t, H - 2 * t, t, 0.002), caseM, 0, 0, -D / 2 + t / 2, 'Plat_belakang');
  for (const s of [-1, 1]) add(tub, BX(t, H, d, 0.004), caseM, s * (W - t) / 2, 0, zc, 'Dinding_samping');
  for (const s of [-1, 1]) add(tub, BX(W - 2 * t, t, d, 0.004), caseM, 0, s * (H - t) / 2, zc, 'Dinding_atas_bawah');
  // gasket karet di bibir kotak
  const gk = grp('Gasket', tub);
  for (const s of [-1, 1]) {
    add(gk, BX(W - 0.004, 0.008, 0.004), MAT.gasket, 0, s * (H / 2 - 0.006), D / 2 - fr);
    add(gk, BX(0.008, H - 0.02, 0.004), MAT.gasket, s * (W / 2 - 0.006), 0, D / 2 - fr);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(tub, BX(0.05, 0.008, 0.05, 0.003), MAT.rubber, sx * 0.15, -H / 2 - 0.004, sz * 0.065, 'Kaki_karet');

  // pegangan (1)
  const hd = grp('Pegangan', g);
  for (const s of [-1, 1]) {
    add(hd, BX(0.04, 0.008, 0.05, 0.003), MAT.black, s * 0.075, H / 2 + 0.004, 0);
    add(hd, BX(0.02, 0.03, 0.03, 0.004), MAT.black, s * 0.075, H / 2 + 0.022, 0);
  }
  tube([[-0.075, H / 2 + 0.03, 0], [-0.075, H / 2 + 0.05, 0], [-0.055, H / 2 + 0.066, 0], [0, H / 2 + 0.07, 0],
        [0.055, H / 2 + 0.066, 0], [0.075, H / 2 + 0.05, 0], [0.075, H / 2 + 0.03, 0]], 0.009, MAT.orange, 40, hd, 'Gagang');

  // panel depan (bisa dilepas)
  const front = grp('Panel_depan', g); front.position.z = D / 2 - fr / 2;
  const fz = fr / 2;
  add(front, BX(W, H, fr, 0.004), panM, 0, 0, 0, 'Plat_depan');
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]])
    add(front, CYZ(0.0065, 0.004, 6), MAT.steel, x * (W / 2 - 0.014), y * (H / 2 - 0.014), fz + 0.002, 'Baut');

  // indikator sisa daya (2)
  const ind = grp('Indikator_sisa_daya', front);
  add(ind, BX(0.1, 0.032, 0.004, 0.002), MAT.black, -0.12, 0.085, fz + 0.001);
  const ledOn = glow(0x34e6a0, 2.2), ledOff = new THREE.MeshStandardMaterial({ color: 0x2a3036, roughness: 0.5 });
  const leds = [-0.03, -0.01, 0.01, 0.03].map((o, i) => add(ind, BX(0.016, 0.011, 0.003, 0.0015), i < 3 ? ledOn : ledOff, -0.12 + o, 0.085, fz + 0.003, 'LED_' + (i + 1)));
  g.userData.setSoC = (f) => { const n = Math.round(f * 4); leds.forEach((m, i) => { m.material = i < n ? ledOn : ledOff; }); };
  g.userData.setSoC(soc);

  // saklar utama (3)
  const sw = grp('Saklar_utama', front);
  add(sw, CYZ(0.031, 0.008, 32), MAT.black, -0.145, -0.03, fz + 0.004);
  add(sw, CYZ(0.026, 0.004, 32), MAT.steel, -0.145, -0.03, fz + 0.009);
  const knob = grp('Tuas', sw); knob.position.set(-0.145, -0.03, fz + 0.012); knob.rotation.z = -0.5;
  add(knob, CYZ(0.02, 0.016, 28), MAT.orange, 0, 0, 0.004);
  add(knob, BX(0.004, 0.024, 0.002), MAT.white, 0, 0, 0.0125);

  // konektor kedap air (4)
  const cn = grp('Konektor_kedap_air', front);
  const cx = -0.025, cyy = -0.03;
  add(cn, CYZ(0.034, 0.006, 32), MAT.black, cx, cyy, fz + 0.003);
  add(cn, CYZ(0.025, 0.02, 32), MAT.steel, cx, cyy, fz + 0.012);
  add(cn, CYZ(0.021, 0.008, 32), MAT.aluDark, cx, cyy, fz + 0.021);
  add(cn, CYZ(0.016, 0.004, 28), MAT.black, cx, cyy, fz + 0.0255);
  for (const s of [-1, 1]) add(cn, CYZ(0.0034, 0.012, 12), MAT.brass, cx + s * 0.007, cyy, fz + 0.03);
  const cap = add(cn, CYZ(0.021, 0.016, 28), MAT.orange, cx, -0.098, fz + 0.01, 'Penutup_konektor');
  tube([[cx, cyy - 0.034, fz + 0.004], [cx - 0.008, cyy - 0.05, fz + 0.01], [cx, -0.082, fz + 0.01]], 0.0016, MAT.rubber, 12, cn, 'Tali_penutup');

  // label QR (5)
  const qr = grp('Label_QR', front);
  add(qr, BX(0.098, 0.098, 0.0016, 0.002), MAT.white, 0.11, -0.012, fz + 0.0012, 'Stiker');
  add(qr, qrGeo(), MAT.chip, 0.11, -0.012, fz + 0.0026, 'Pola_QR');
  put(qr, decal('TB-01', 0.09, 0.028, { color: '#12202b', weight: 800 }), 0.11, -0.082, fz + 0.0016);
  // logo & spesifikasi
  put(front, decal('TerangBagan', 0.12, 0.028, { color: '#ffffff', weight: 800, align: 'left' }), -0.13, -0.105, fz + 0.0012);
  put(front, decal('25,6 V · 60 Ah · 1,54 kWh', 0.13, 0.024, { color: '#cdd7df', weight: 500 }), 0.065, 0.1, fz + 0.0012);

  // katup ventilasi (6)
  const vt = grp('Katup_ventilasi', front);
  add(vt, CYZ(0.014, 0.008, 28), MAT.steel, 0.178, 0.093, fz + 0.004);
  add(vt, CYZ(0.009, 0.01, 24), MAT.white, 0.178, 0.093, fz + 0.005);

  // titik penanda
  hs(front, 2, 'Indikator sisa daya', '4 LED menunjukkan sisa daya. Tiap LED sekitar 25%.', -0.12, 0.085, fz + 0.01);
  hs(front, 3, 'Saklar utama', 'Memutus arus paket secara manual sebelum dibawa atau dibuka.', -0.145, -0.03, fz + 0.025);
  hs(front, 4, 'Konektor kedap air', 'Satu konektor untuk mengisi di hub dan untuk menyalakan lampu di laut. Ada penutup bertali.', cx, cyy, fz + 0.04);
  hs(front, 5, 'Label QR nomor paket', 'Dipindai operator saat paket dipinjam dan dikembalikan.', 0.11, -0.012, fz + 0.012);
  hs(front, 6, 'Katup ventilasi', 'Menyamakan tekanan kotak IP67 saat suhu berubah tanpa membiarkan air masuk.', 0.178, 0.093, fz + 0.016);
  hs(g, 1, 'Pegangan', 'Paket sekitar 16 kg, cukup dijinjing satu orang.', 0, H / 2 + 0.075, 0);

  /* ---- isi dalam: rangkaian lengkap ---- */
  if (!lite) {
    const inn = buildCircuit({ front: false }); inn.name = 'Isi_dalam'; g.add(inn);
    hs(inn, 7, '8 sel LiFePO4 3,2 V 60 Ah', 'Delapan sel dirangkai seri (8S): 25,6 V, 60 Ah, sekitar 1,54 kWh. Busbar tembaga menghubungkan sel bergantian di kedua ujung.', 0, 0.107, 0.067, true);
    hs(inn, 8, 'BMS 8S 30 A', 'Menjaga tegangan tiap sel dan memutus arus kalau tegangan, arus, atau suhu berbahaya. Punya port data.', -0.02, -0.088, -0.047, true);
    hs(inn, 9, 'Pencatat ESP32 + sensor suhu', 'Mencatat sisa daya, arus, suhu, dan jam nyala, lalu mengirimnya lewat WiFi saat paket kembali ke hub.', -0.04, -0.088, 0.047, true);
  }

  if (!pins) { const rm = []; g.traverse(o => { if (o.userData.hs) rm.push(o); }); rm.forEach(o => o.parent.remove(o)); }
  // kontrol dari viewer
  g.userData.dims = { W, H, D };
  g.userData.explode = (k) => { front.position.z = D / 2 - fr / 2 + k * 0.26; front.position.y = k * 0.0; };
  g.userData.xray = (on) => {
    for (const m of [caseM, panM]) { m.transparent = on; m.opacity = on ? 0.16 : 1; m.depthWrite = !on; m.needsUpdate = true; }
  };
  return g;
}


/* ------------------------------------------------------------------ */
/* ISI RANGKAIAN: semua komponen kelistrikan di dalam paket              */
export function buildCircuit({ front = false } = {}) {
  const g = new THREE.Group(); g.name = 'Rangkaian_isi_paket';
  const cat = (o, ...c) => { o.userData.cats = c; return o; };
  const wire = (pts, r, color, parent, name, seg = 40) => tube(pts, r, new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), seg, parent, name);
  const yR = [-0.049, -0.007, 0.035, 0.077], zC = [-0.047, 0.047];
  const order = [[0, 0], [0, 1], [1, 1], [1, 0], [2, 0], [2, 1], [3, 1], [3, 0]];

  // sel dan busbar
  const sel = cat(grp('Sel_baterai', g), 'daya', 'balance');
  const bus = cat(grp('Busbar', g), 'daya', 'balance');
  const cellGeo = BX(0.3, 0.04, 0.09, 0.004), capGeo = BX(0.006, 0.034, 0.084, 0.001), postGeo = CYX(0.006, 0.008, 16);
  const cells = order.map(([r, c], i) => {
    const cg = grp('Sel_LiFePO4_' + (i + 1), sel); cg.position.set(0, yR[r], zC[c]);
    add(cg, cellGeo, MAT.cell, 0, 0, 0, 'Badan_sel');
    for (const s of [-1, 1]) { add(cg, capGeo, MAT.steel, s * 0.153, 0, 0, 'Tutup_sel'); add(cg, postGeo, MAT.steel, s * 0.16, 0, 0, 'Kutub'); }
    return { y: yR[r], z: zC[c] };
  });
  const taps = [];
  for (let i = 0; i < 7; i++) {
    const a = cells[i], b = cells[i + 1], s = i % 2 === 0 ? -1 : 1, xe = s * 0.165;
    const dy = Math.abs(a.y - b.y), dz = Math.abs(a.z - b.z), my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2;
    add(bus, BX(0.004, dy + 0.016, dz + 0.016), MAT.copper, xe, my, mz, 'Busbar_' + (i + 1));
    for (const c of [a, b]) add(bus, CYX(0.0055, 0.004, 6), MAT.steel, xe + s * 0.004, c.y, c.z, 'Mur');
    taps.push([xe, my, mz]);
  }
  const bplus = [0.17, cells[0].y, cells[0].z], bminus = [0.17, cells[7].y, cells[7].z];
  for (const p of [bplus, bminus]) { add(bus, CYX(0.007, 0.012, 16), MAT.copper, 0.172, p[1], p[2], 'Kutub_keluaran'); add(bus, CYX(0.0055, 0.004, 6), MAT.steel, 0.181, p[1], p[2], 'Mur'); }

  // BMS 8S 30 A
  const bms = cat(grp('BMS_8S_30A', g), 'daya', 'balance', 'data'); bms.position.set(-0.02, -0.1, -0.047);
  add(bms, BX(0.15, 0.0025, 0.085), MAT.pcb, 0, 0, 0, 'PCB');
  for (const [x, z] of [[-.065, -.035], [.065, -.035], [-.065, .035], [.065, .035]]) add(bms, CY(0.003, 0.012, 10), MAT.steel, x, -0.007, z, 'Standoff');
  const mos = []; for (let i = 0; i < 6; i++) for (const z of [-0.022, 0.0]) mos.push([0.011, 0.0045, 0.009, -0.03 + i * 0.0165, 0.0035, z]);
  add(bms, merged(mos), MAT.chip, 0, 0, 0, 'MOSFET');
  add(bms, merged(Array.from({ length: 8 }, (_, i) => [0.008, 0.002, 0.008, -0.06 + i * 0.012, 0.002, 0.03])), MAT.chip, 0, 0, 0, 'IC_penyeimbang');
  for (let i = 0; i < 4; i++) add(bms, CY(0.005, 0.014, 14), i % 2 ? MAT.blue : MAT.black, 0.055, 0.008, -0.03 + i * 0.016, 'Kapasitor');
  add(bms, BX(0.05, 0.008, 0.01), MAT.white, -0.05, 0.005, 0.037, 'Konektor_balance');
  add(bms, BX(0.016, 0.008, 0.01), MAT.white, 0.0, 0.005, 0.012, 'Konektor_data');
  add(bms, BX(0.03, 0.003, 0.008), MAT.copper, 0.0, 0.003, 0.0165, 'Shunt');
  for (let i = 0; i < 3; i++) add(bms, CY(0.006, 0.012, 14), MAT.brass, i * 0.02, 0.007, -0.04, 'Terminal_daya_' + ['B-', 'P-', 'P-'][i]);

  // pencatat ESP32
  const esp = cat(grp('Pencatat_ESP32', g), 'data'); esp.position.set(-0.02, -0.1, 0.047);
  add(esp, BX(0.085, 0.0016, 0.055), MAT.pcbBlue, 0, 0, 0, 'PCB');
  add(esp, BX(0.019, 0.0028, 0.026), MAT.steel, -0.02, 0.0022, -0.005, 'Modul_ESP32');
  add(esp, BX(0.019, 0.0006, 0.008), MAT.brass, -0.02, 0.0012, -0.021, 'Antena_PCB');
  add(esp, BX(0.014, 0.003, 0.01), MAT.white, 0.0, 0.002, 0.02, 'Konektor_UART');
  add(esp, BX(0.006, 0.002, 0.006), glow(0x3b9dff, 2.5), 0.03, 0.002, 0.018, 'LED_WiFi');
  add(esp, CY(0.0045, 0.002, 12), MAT.black, 0.01, 0.002, 0.01, 'Tombol');
  // DC-DC 25,6 -> 5 V
  const dc = cat(grp('DC-DC_5V', g), 'data'); dc.position.set(0.09, -0.1, 0.055);
  add(dc, BX(0.036, 0.0016, 0.024), MAT.blue, 0, 0, 0, 'PCB');
  add(dc, CY(0.007, 0.009, 16), MAT.black, -0.007, 0.005, 0, 'Induktor');
  add(dc, CY(0.004, 0.01, 12), MAT.black, 0.012, 0.005, 0.006, 'Kapasitor');
  add(dc, BX(0.008, 0.003, 0.008), MAT.chip, 0.011, 0.0025, -0.007, 'IC_DCDC');
  // sekring 15 A
  const fz = cat(grp('Sekring_15A', g), 'daya'); fz.position.set(0.125, -0.103, 0.0);
  add(fz, BX(0.034, 0.013, 0.013, 0.002), MAT.amber, 0, 0, 0, 'Badan_sekring');
  for (const s of [-1, 1]) add(fz, BX(0.012, 0.004, 0.012), MAT.brass, s * 0.022, 0, 0, 'Kaki_sekring');
  // sensor NTC
  const ntc = cat(grp('Sensor_NTC', g), 'data');
  add(ntc, new THREE.SphereGeometry(0.003, 10, 8), MAT.black, 0.0, yR[1], 0.0, 'Manik_NTC');
  tube([[0.0, yR[1], 0.0], [0.03, -0.075, 0.02], [0.0, -0.095, 0.045], [-0.02, -0.099, 0.047]], 0.0009, MAT.black, 16, ntc, 'Kabel_NTC');

  // kabel balance (9 titik)
  const kb = cat(grp('Kabel_balance', g), 'balance');
  const wc = [0xdd3333, 0xff8800, 0xeeee22, 0x22bb44, 0x2277dd, 0x8822cc, 0x999999, 0xeeeeee, 0x774411];
  [bminus, ...taps.slice().reverse(), bplus].forEach((p, i) => {
    const sx = p[0] < 0 ? -1 : 1;
    wire([[p[0] - sx * 0.004, p[1], p[2]], [sx * 0.182, p[1] - 0.01, p[2]], [sx * 0.182, -0.108, p[2] * 0.4 - 0.03], [-0.07, -0.1, -0.078 + i * 0.0045]], 0.0008, wc[i], kb, 'Balance_' + (i + 1), 24);
  });

  // kabel daya
  const kd = cat(grp('Kabel_daya', g), 'daya');
  const RED = 0xc92b2b, BLK = 0x16181a, PN = 0x2a4a8a;
  wire([[0.17, cells[0].y, cells[0].z], [0.19, cells[0].y, cells[0].z], [0.19, -0.08, -0.02], [0.15, -0.103, 0.0], [0.147, -0.103, 0.0]], 0.0028, RED, kd, 'B_plus_ke_sekring');
  wire([[0.103, -0.103, 0.0], [0.098, -0.106, 0.06], [0.0, -0.108, 0.088], [-0.12, -0.1, 0.088], [-0.145, -0.075, 0.078], [-0.145, -0.035, 0.064]], 0.0028, RED, kd, 'Sekring_ke_saklar', 50);
  wire([[0.17, cells[7].y, cells[7].z], [0.19, cells[7].y, cells[7].z], [0.19, -0.09, -0.087], [0.0, -0.098, -0.092], [-0.02, -0.094, -0.087]], 0.0028, BLK, kd, 'B_minus_ke_BMS', 50);
  wire([[0.02, -0.093, -0.087], [0.07, -0.11, -0.06], [0.07, -0.113, 0.05], [0.0, -0.112, 0.088], [-0.018, -0.07, 0.076], [-0.018, -0.034, 0.064]], 0.0028, PN, kd, 'P_minus_ke_konektor', 50);
  wire([[-0.145, -0.03, 0.064], [-0.1, -0.015, 0.068], [-0.04, -0.022, 0.067], [-0.032, -0.03, 0.064]], 0.0028, RED, kd, 'Saklar_ke_konektor', 30);
  const kn = cat(grp('Kabel_catu_pencatat', g), 'data');
  wire([[0.103, -0.103, 0.0], [0.092, -0.1, 0.03], [0.092, -0.1, 0.048]], 0.0013, RED, kn, '25V_ke_DCDC', 16);
  wire([[0.075, -0.1, 0.055], [0.03, -0.099, 0.05], [-0.0, -0.099, 0.05]], 0.0013, 0xff8800, kn, '5V_ke_ESP32', 16);
  wire([[0.105, -0.1, 0.06], [0.105, -0.113, 0.0], [0.0, -0.113, -0.08], [-0.02, -0.095, -0.087]], 0.0013, BLK, kn, 'Ground_DCDC', 24);
  const kdt = cat(grp('Kabel_data_UART', g), 'data');
  wire([[-0.07, -0.095, -0.01], [-0.06, -0.097, 0.03], [-0.02, -0.098, 0.067]], 0.0009, 0xeeee22, kdt, 'UART_TX', 20);
  wire([[-0.068, -0.095, -0.01], [-0.052, -0.097, 0.03], [-0.019, -0.098, 0.068]], 0.0009, 0x22bb44, kdt, 'UART_RX', 20);

  // bagian panel depan (hanya di model mandiri)
  if (front) {
    const gp = grp('Plat_depan_hantu', g);
    add(gp, BX(0.42, 0.26, 0.004), new THREE.MeshStandardMaterial({ color: 0x9fb3c4, transparent: true, opacity: 0.14, roughness: 0.3, depthWrite: false }), 0, 0, 0.098, 'Plat_depan');
    const sw = cat(grp('Saklar_utama', g), 'daya'); sw.position.set(-0.145, -0.03, 0);
    add(sw, CYZ(0.027, 0.03, 28), MAT.black, 0, 0, 0.079, 'Badan_saklar');
    add(sw, CYZ(0.031, 0.008, 32), MAT.black, 0, 0, 0.102, 'Cincin');
    const knob = grp('Tuas', sw); knob.position.set(0, 0, 0.114); knob.rotation.z = -0.5;
    add(knob, CYZ(0.02, 0.016, 28), MAT.orange, 0, 0, 0); add(knob, BX(0.004, 0.024, 0.002), MAT.white, 0, 0, 0.0085);
    for (const s of [-1, 1]) add(sw, BX(0.008, 0.006, 0.012), MAT.brass, s * 0.012, 0, 0.0625, 'Lug');
    const cn = cat(grp('Konektor_kedap_air', g), 'daya'); cn.position.set(-0.025, -0.03, 0);
    add(cn, CYZ(0.034, 0.006, 32), MAT.black, 0, 0, 0.102, 'Flensa');
    add(cn, CYZ(0.025, 0.02, 32), MAT.steel, 0, 0, 0.113, 'Badan_depan');
    add(cn, CYZ(0.022, 0.03, 28), MAT.black, 0, 0, 0.082, 'Badan_belakang');
    for (const s of [-1, 1]) { add(cn, CYZ(0.0034, 0.012, 12), MAT.brass, s * 0.007, 0, 0.125, 'Pin'); add(cn, CYZ(0.003, 0.01, 12), MAT.brass, s * 0.007, 0, 0.0645, 'Lug'); }
    hs(g, 5, 'Saklar utama S1', 'Memutus jalur positif antara sekring dan konektor. Terpasang di panel depan.', -0.145, -0.03, 0.135, false);
    hs(g, 6, 'Konektor kedap air J1', 'Dua pin: positif dari saklar, negatif dari BMS (P−). Dipakai untuk mengisi dan untuk menyalakan lampu.', -0.025, -0.03, 0.14, false);
    hs(g, 1, '8 sel LiFePO4 seri', '3,2 V 60 Ah × 8 = 25,6 V, 1.536 Wh. Disusun 2 kolom × 4 baris, kutub + dan − bergantian di kedua ujung.', 0, 0.107, 0.067);
    hs(g, 2, 'Busbar tembaga', 'Menyambung sel seri. Ada tujuh busbar, selang-seling di kiri dan kanan.', -0.17, 0.0, 0.0);
    hs(g, 3, 'BMS 8S 30 A', 'Papan pelindung: MOSFET daya, IC penyeimbang, konektor balance 9 pin, dan shunt arus. P− keluar lewat sini.', -0.02, -0.085, -0.047);
    hs(g, 4, 'Sekring 15 A F1', 'Di jalur positif, sekitar 2,3 kali arus kerja penuh 6,4 A.', 0.125, -0.09, 0.0);
    hs(g, 7, 'Pencatat ESP32 U2', 'Membaca data BMS lewat UART, merekam suhu, lalu kirim lewat WiFi di hub.', -0.04, -0.088, 0.047);
    hs(g, 8, 'DC-DC 25,6 → 5 V U3', 'Mengubah tegangan paket menjadi 5 V untuk ESP32 dan sensor.', 0.09, -0.088, 0.055);
    hs(g, 9, 'Sensor suhu NTC RT1', 'Menempel pada sel, dibaca ESP32 saat mengisi dan memakai.', 0.0, yR[1] + 0.012, 0.0);
    hs(g, 10, 'Kabel balance ×9', 'Satu kabel per sambungan sel (termasuk B− dan B+) ke BMS untuk memantau dan menyeimbangkan tegangan tiap sel.', -0.18, -0.06, 0.0);
    hs(g, 11, 'Kabel daya', 'Merah: positif. Hitam: B− ke BMS. Biru tua: P− dari BMS ke konektor.', 0.16, -0.09, 0.0);
  }

  // sorot jalur: redupkan bagian yang tidak termasuk kategori
  const meshes = []; g.traverse(o => { if (o.isMesh) { let p = o, c = null; while (p && p !== g) { if (p.userData.cats) c = p.userData.cats; p = p.parent; } o.userData.cat = c; meshes.push(o); } });
  const st = { mode: 'semua', cells: 'tembus' };
  const inCells = o => { let p = o; while (p && p !== g) { if (p === sel) return true; p = p.parent; } return false; };
  const apply = () => {
    for (const o of meshes) {
      const isCell = inCells(o);
      o.visible = !(isCell && st.cells === 'hilang');
      const dim = o.userData.cat && st.mode !== 'semua' && !o.userData.cat.includes(st.mode);
      const op = dim ? 0.08 : (isCell && st.cells === 'tembus' ? 0.16 : 1);
      if (op === 1) { if (o.userData.m0) o.material = o.userData.m0; continue; }
      if (!o.userData.m0) o.userData.m0 = o.material;
      if (!o.userData.mv) o.userData.mv = {};
      const k = String(op);
      if (!o.userData.mv[k]) { const c = o.userData.m0.clone(); Object.assign(c, { transparent: true, opacity: op, depthWrite: false }); o.userData.mv[k] = c; }
      o.material = o.userData.mv[k];
    }
  };
  g.userData.focus = (mode) => { st.mode = mode; apply(); };
  g.userData.cells = (v) => { st.cells = v; apply(); };
  if (front) apply();
  g.userData.ghost = (on) => { const p = g.getObjectByName('Plat_depan_hantu'); if (p) p.visible = on; };
  return g;
}

/* ------------------------------------------------------------------ */
/* LAMPU LED: menghadap ke bawah (-Y). scale 1 = modul 150 W            */
export function buildLamp({ scale = 1, pigtail = false, name = 'Lampu_LED' } = {}) {
  const g = new THREE.Group(); g.name = name;
  const b = grp('Badan_lampu', g);
  add(b, BX(0.28, 0.028, 0.2, 0.008), MAT.alu, 0, 0, 0, 'Rumah_aluminium');
  const fins = []; for (let i = 0; i < 14; i++) fins.push([0.003, 0.035, 0.18, -0.12 + i * 0.0185, 0.0315, 0]);
  add(b, merged(fins), MAT.aluDark, 0, 0, 0, 'Sirip_pendingin');
  add(b, BX(0.27, 0.004, 0.19), MAT.aluDark, 0, 0.0145, 0, 'Dasar_sirip');
  for (const s of [-1, 1]) {
    add(b, BX(0.28, 0.01, 0.018, 0.002), MAT.steel, 0, -0.018, s * 0.091, 'Bezel');
    add(b, BX(0.018, 0.01, 0.164, 0.002), MAT.steel, s * 0.131, -0.018, 0, 'Bezel');
  }
  add(b, BX(0.245, 0.002, 0.164), MAT.white, 0, -0.0145, 0, 'PCB_LED');
  const chips = []; for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) chips.push([0.012, 0.002, 0.012, -0.108 + i * 0.024, -0.0165, -0.065 + j * 0.026]);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x1a2430, emissive: 0x9cc8ff, emissiveIntensity: 2.4, roughness: 0.3 });
  add(b, merged(chips), ledMat, 0, 0, 0, 'Chip_LED');
  const lens = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.08, clearcoat: 1, depthWrite: false });
  add(b, BX(0.245, 0.003, 0.164), lens, 0, -0.0225, 0, 'Kaca_lensa').castShadow = false;
  // rangka gantung
  const br = grp('Rangka_gantung', g);
  for (const s of [-1, 1]) {
    add(br, BX(0.008, 0.085, 0.024, 0.002), MAT.steel, s * 0.152, 0.04, 0, 'Lengan');
    add(br, CYX(0.011, 0.012, 6), MAT.steel, s * 0.16, 0.012, 0, 'Baut_pivot');
  }
  add(br, BX(0.32, 0.01, 0.024, 0.003), MAT.steel, 0, 0.087, 0, 'Palang');
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0045, 10, 28), MAT.steel);
  eye.position.set(0, 0.109, 0); eye.name = 'Mata_gantung'; eye.castShadow = true; br.add(eye);
  // kabel gland di belakang
  add(g, CYZ(0.013, 0.03, 20), MAT.black, 0, 0.0, 0.115, 'Gland_kabel');
  add(g, CYZ(0.016, 0.008, 6), MAT.steel, 0, 0.0, 0.102, 'Mur_gland');
  if (pigtail) {
    tube([[0, 0, 0.13], [0, -0.02, 0.25], [0, -0.1, 0.4], [0.02, -0.3, 0.5]], 0.0055, MAT.black, 30, g, 'Kabel_pendek');
    plug(g, 0.02, -0.3, 0.5, [0, -1, 0], 0.06);
  }
  g.scale.setScalar(scale);
  g.userData.ledMat = ledMat;
  g.userData.setLevel = (l) => {
    ledMat.emissiveIntensity = l > 0 ? 0.35 + 2.6 * l : 0;
    if (g.userData.fx) g.userData.fx.level(l);
  };
  g.userData.setColor = (hex) => { ledMat.emissive.setHex(hex); if (g.userData.fx) g.userData.fx.color(hex); };
  g.userData.dims = { w: 0.28 * scale, h: 0.2 * scale };
  return g;
}

// Efek cahaya (kerucut + lampu sorot). Hanya dipakai viewer, tidak ikut diekspor.
export function addLightFx(lamp, { h = 2, r = 1.2, k = 30, op = 0.14 } = {}) {
  const s = lamp.scale.x, y0 = -0.03 / s;           // ukuran diberikan dalam meter dunia
  const geo = new THREE.ConeGeometry(r / s, h / s, 40, 1, true).translate(0, -h / s / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const cone = new THREE.Mesh(geo, mat); cone.name = 'Cahaya'; cone.position.y = y0; cone.renderOrder = 2;
  const spot = new THREE.SpotLight(0x9cc8ff, 0, h * 2.2, 0.85, 0.7, 1.6);
  spot.position.set(0, y0, 0); spot.target.position.set(0, -2, 0);
  lamp.add(cone, spot, spot.target);
  lamp.userData.fx = {
    level: (l) => { mat.opacity = op * l; spot.intensity = k * l; cone.visible = l > 0.01; },
    color: (hex) => { mat.color.setHex(hex); spot.color.setHex(hex); },
  };
  return lamp;
}

/* ------------------------------------------------------------------ */
/* DRIVER LED arus konstan dengan peredupan: sisi keluaran = +X          */
export function buildDriver() {
  const g = new THREE.Group(); g.name = 'Driver_LED_arus_konstan';
  add(g, BX(0.18, 0.05, 0.065, 0.008), MAT.alu, 0, 0, 0, 'Badan_driver');
  for (const s of [-1, 1]) add(g, BX(0.008, 0.054, 0.069, 0.003), MAT.black, s * 0.094, 0, 0, 'Tutup_ujung');
  add(g, BX(0.22, 0.004, 0.09, 0.001), MAT.aluDark, 0, -0.027, 0, 'Flensa_pasang');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, CY(0.004, 0.005, 8), MAT.steel, sx * 0.105, -0.0235, sz * 0.033, 'Baut');
  add(g, CYX(0.0095, 0.018, 18), MAT.black, 0.107, 0, 0, 'Gland_keluaran');
  for (const z of [-0.016, 0.016]) add(g, CYX(0.0095, 0.018, 18), MAT.black, -0.107, 0, z, 'Gland_masukan');
  add(g, BX(0.08, 0.0015, 0.032), MAT.white, 0, 0.0258, 0, 'Plat_label');
  put(g, decal('DRIVER LED 150 W', 0.076, 0.028, { color: '#12202b', weight: 800, sub: '25,6 V · redup 3 tahap · IP67' })?.rotateX(-Math.PI / 2), 0, 0.0268, 0);
  add(g, BX(0.006, 0.002, 0.006), glow(0x34e6a0, 2.4), 0.06, 0.0262, 0.02, 'LED_status');
  g.userData.dims = { w: 0.2, h: 0.065 };
  return g;
}

/* ------------------------------------------------------------------ */
/* KABEL 10 m 4 mm² digulung, dengan colokan kedap air di kedua ujung    */
export function buildCableCoil({ turns = 6.4, r = 0.22 } = {}) {
  const g = new THREE.Group(); g.name = 'Kabel_10_m_4mm2';
  const tr = 0.0045, pitch = 0.0098, N = Math.round(turns * 40);
  const pts = [];
  const a0 = 0, a1 = Math.PI * 2 * turns;
  const P = (a, y, rr) => [Math.cos(a) * rr, y, Math.sin(a) * rr];
  pts.push(P(a0, tr, r + 0.5), P(a0, tr, r + 0.2));
  for (let i = 0; i <= N; i++) { const s = i / N, a = a0 + (a1 - a0) * s; pts.push(P(a, tr + pitch * turns * s, r)); }
  const yE = tr + pitch * turns;
  pts.push(P(a1, yE + 0.01, r + 0.2), P(a1, yE + 0.02, r + 0.5));
  tube(pts, tr, MAT.black, pts.length * 3, g, 'Kabel');
  plug(g, pts[0][0], pts[0][1], pts[0][2], [1, 0, 0], 0.06).position.x += 0.0;
  const e = pts[pts.length - 1];
  plug(g, e[0], e[1], e[2], [Math.cos(a1), 0, Math.sin(a1)], 0.06);
  return g;
}

/* ------------------------------------------------------------------ */
/* MODEL "LAMPU + DRIVER" (tampilan produk)                             */
export function buildLampScene() {
  const g = new THREE.Group(); g.name = 'Lampu_dan_driver';
  const lamp = buildLamp({ scale: 1 }); lamp.position.set(0, 0.62, 0); g.add(lamp);
  // tiang gantung pajangan
  add(g, CY(0.012, 1.0, 16), MAT.aluDark, -0.42, 0.5, 0, 'Tiang_pajangan');
  add(g, BX(0.44, 0.02, 0.02, 0.004), MAT.aluDark, -0.2, 1.0, 0, 'Lengan_pajangan');
  add(g, BX(0.2, 0.014, 0.16, 0.004), MAT.aluDark, -0.42, 0.007, 0, 'Dudukan_tiang');
  rod([0, 1.0, 0], [0, 0.62 + 0.125, 0], 0.0025, MAT.steel, g, 'Rantai');
  const drv = buildDriver(); drv.rotation.y = Math.PI; drv.position.set(0.62, 0.031, 0.0); g.add(drv);
  // kabel keluaran driver ke lampu
  const lg = new THREE.Vector3(0, 0.62, 0.13);
  tube([[0.62 - 0.12, 0.031, 0.0], [0.45, 0.035, 0.1], [0.3, 0.25, 0.22], [0.08, 0.5, 0.3], [0.0, 0.62, 0.2], [lg.x, lg.y, lg.z]], 0.0055, MAT.black, 60, g, 'Kabel_ke_lampu');
  // kabel masukan dari paket (ujung berkolokan)
  tube([[0.62 + 0.12, 0.031, 0.016], [0.8, 0.03, 0.1], [0.95, 0.012, 0.25]], 0.0075, MAT.black, 24, g, 'Kabel_masuk');
  plug(g, 0.95, 0.012, 0.25, [0.3, 0.0, 0.5], 0.06);
  hs(lamp, 1, 'Modul LED 150 W', 'Chip LED di balik kaca lensa. Warna bisa diganti sesuai hasil uji tangkapan (riset KKP: biru lebih baik di bagan tancap).', 0, -0.03, 0);
  hs(lamp, 2, 'Sirip pendingin', 'Rumah aluminium dan sirip membuang panas supaya LED awet. Tahan air laut dan korosi.', 0, 0.05, 0);
  hs(lamp, 3, 'Rangka gantung', 'Dua lengan baja tahan karat dan mata gantung. Sudut lampu bisa diatur lalu dikunci.', 0, 0.115, 0);
  hs(lamp, 4, 'Gland kabel kedap air', 'Kabel masuk lewat gland dengan karet penyekat.', 0, 0, 0.135);
  hs(drv, 5, 'Driver arus konstan', 'Efisiensi sekitar 92%. Pengatur terang menjalankan jadwal 100%, 75%, 50% tanpa mengganti alat.', 0, 0.04, 0);
  hs(g, 6, 'Kabel dari paket', 'Kabel 4 mm² sepanjang 10 m dengan colokan kedap air ke paket baterai.', 0.95, 0.07, 0.25);
  return g;
}

/* ------------------------------------------------------------------ */
/* KIT LENGKAP: satu paket sewa                                         */
export function buildKit() {
  const g = new THREE.Group(); g.name = 'Kit_TerangBagan';
  const pack = buildPack({ soc: 1, pins: false }); pack.position.set(0, 0.138, -0.12); g.add(pack);
  for (let i = 0; i < 3; i++) {
    const l = buildLamp({ scale: 0.6, pigtail: false, name: 'Lampu_LED_50W_' + (i + 1) });
    l.rotation.x = Math.PI; l.position.set(-0.4 + i * 0.4, 0.045, 0.52); g.add(l);
    l.userData.setLevel(0.55);
    l.rotation.y = 0;
  }
  const drv = buildDriver(); drv.position.set(0.62, 0.031, -0.15); drv.rotation.y = 0.3; g.add(drv);
  const coil = buildCableCoil(); coil.position.set(-0.68, 0, -0.1); g.add(coil);
  hs(g, 1, 'Paket baterai TB-01', 'LiFePO4 8S 60 Ah, 1,54 kWh, kotak IP67, sekitar 16 kg.', 0, 0.36, -0.12);
  hs(g, 2, 'Lampu LED 150 W', 'Daya 150 W dibagi tiga titik (3 × 50 W) untuk satu bagan tancap. Menghadap ke bawah saat dipasang.', 0, 0.12, 0.52);
  hs(g, 3, 'Driver arus konstan', 'Mengatur terang lampu secara bertahap sepanjang malam.', 0.62, 0.09, -0.15);
  hs(g, 4, 'Kabel 10 m, 4 mm²', 'Penghubung paket di dek ke lampu di bawah dek. Turun tegangan sekitar 0,56 V.', -0.68, 0.12, -0.1);
  return g;
}
