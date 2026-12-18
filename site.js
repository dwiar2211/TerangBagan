// Model 3D: hub pengisian mini (koperasi) dan bagan tancap dengan lampu TerangBagan.
import { THREE, MAT, BX, CY, CYZ, CYX, add, grp, merged, tube, rod, hs, decal, put, glow, mergeGeometries } from './common.js';
import { buildPack, buildLamp, buildDriver } from './models.js';

/* ------------------------------------------------------------------ */
/* Panel surya 550 Wp, 2,28 x 1,13 m, panjang sepanjang sumbu Z         */
function panelGeometries() {
  const cells = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 10; j++)
    cells.push([0.165, 0.001, 0.2, -0.5325 + i * 0.18, 0, -0.99 + j * 0.22]);
  return { cells: merged(cells), frame: BX(1.13, 0.035, 2.28, 0.004), glass: BX(1.07, 0.004, 2.22) };
}
function makePanel(G) {
  const p = new THREE.Group(); p.name = 'Panel_surya_550Wp';
  add(p, G.frame, MAT.alu, 0, 0, 0, 'Rangka');
  add(p, G.glass, MAT.panelGlass, 0, 0.0175, 0, 'Kaca');
  add(p, G.cells, MAT.panelCell, 0, 0.02, 0, 'Sel_surya');
  return p;
}

/* ------------------------------------------------------------------ */
/* Rak isi ulang 10 slot (2 baris x 5)                                  */
function buildRack(status, occupied) {
  const g = new THREE.Group(); g.name = 'Rak_isi_ulang_10_slot';
  const Wr = 2.68, pitch = 0.53, Dp = 0.42;
  add(g, BX(Wr, 0.135, Dp), MAT.aluDark, 0, 0.0675, 0, 'Plinth');
  add(g, BX(Wr, 1.1, 0.02), MAT.grey, 0, 0.7, -0.2, 'Panel_belakang');
  const shelfY = [0.15, 0.67, 1.19];
  for (const y of shelfY) add(g, BX(Wr, 0.03, Dp, 0.003), MAT.alu, 0, y, 0, 'Rak');
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++)
    add(g, BX(0.03, 0.49, Dp, 0.002), MAT.alu, -Wr / 2 + 0.015 + k * pitch, shelfY[r] + 0.015 + 0.245, 0, 'Sekat');
  const ledGlow = { G: glow(0x2ee59d, 2.2), O: glow(0xff8a2b, 2.4), W: new THREE.MeshStandardMaterial({ color: 0xcfd3d6, roughness: 0.5, emissive: 0x333333 }) };
  const packs = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) {
    const x = -Wr / 2 + 0.03 + 0.25 + k * pitch, yb = shelfY[r] + 0.015, idx = r * 5 + k;
    add(g, BX(0.22, 0.012, 0.004, 0.002), ledGlow[status[idx]], x, shelfY[r], Dp / 2 + 0.001, 'Status_slot_' + (idx + 1));
    // charger per slot di belakang
    add(g, BX(0.22, 0.1, 0.05, 0.006), MAT.lightgrey, x, yb + 0.4, -0.15, 'Charger_29V_10A');
    if (occupied[idx]) {
      const pk = buildPack({ lite: true, soc: status[idx] === 'G' ? 1 : status[idx] === 'O' ? 0.5 : 0.25 });
      pk.position.set(x, yb + 0.13, 0.02); pk.name = 'Paket_slot_' + (idx + 1); g.add(pk); packs.push(pk);
      const py = yb + 0.13;
      tube([[x + 0.08, yb + 0.37, -0.13], [x + 0.235, yb + 0.32, -0.08], [x + 0.235, py - 0.03, 0.1], [x + 0.05, py - 0.02, 0.17], [x - 0.025, py - 0.03, 0.158]], 0.004, MAT.black, 30, g, 'Kabel_isi_slot_' + (idx + 1));
      add(g, CYZ(0.019, 0.03, 20), MAT.black, x - 0.025, py - 0.03, 0.17, 'Colokan_isi');
    }
  }
  g.userData.dims = { w: Wr, h: 1.2 };
  return g;
}

/* ------------------------------------------------------------------ */
/* HUB MINI                                                             */
export function buildHub({ fx = false } = {}) {
  const g = new THREE.Group(); g.name = 'Hub_pengisian_mini';
  const BW = 7.0, BD = 4.8, WH = 2.8, wt = 0.16, th = Math.PI / 9; // atap 20 derajat

  // tanah, lantai, dermaga, laut
  add(g, BX(16, 0.2, 9.0), MAT.sand, 0, -0.12, 0.1, 'Tanah');
  add(g, BX(BW + 0.6, 0.14, BD + 0.6), MAT.concrete, 0, -0.07, 0, 'Lantai');
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(16, 11).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x2c7fa3, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }));
  sea.position.set(0, -0.62, 10.1); sea.name = 'Laut'; sea.receiveShadow = true; g.add(sea);
  const pier = grp('Dermaga', g);
  for (let i = 0; i < 26; i++) add(pier, BX(2.4, 0.05, 0.17), MAT.wood, 0, -0.05, 4.7 + i * 0.205, 'Papan');
  for (const s of [-1, 1]) add(pier, BX(0.1, 0.12, 5.4), MAT.woodDark, s * 1.1, -0.12, 7.4, 'Gelagar');
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(pier, CY(0.1, 1.6, 12), MAT.woodDark, s * 1.1, -0.7, 5.3 + i * 1.7, 'Tiang_dermaga');

  // dinding
  const walls = grp('Dinding', g);
  add(walls, BX(BW, WH, wt), MAT.wall, 0, WH / 2, -BD / 2 + wt / 2, 'Dinding_belakang');
  for (const s of [-1, 1]) add(walls, BX(wt, WH, BD), MAT.wall, s * (BW / 2 - wt / 2), WH / 2, 0, 'Dinding_samping');
  const fw = grp('Dinding_depan', g);
  add(fw, BX(5.15, WH, wt), MAT.wall, -0.925, WH / 2, BD / 2 - wt / 2);
  add(fw, BX(0.75, WH, wt), MAT.wall, 3.125, WH / 2, BD / 2 - wt / 2);
  add(fw, BX(1.1, 0.7, wt), MAT.wall, 2.2, 2.45, BD / 2 - wt / 2);
  put(fw, decal('TERANGBAGAN HUB', 3.2, 0.42, { color: '#ffffff', bg: '#1f6fd1', weight: 600 }), -1.0, 1.9, BD / 2 + 0.003);
  // gable
  const sh = new THREE.Shape(); sh.moveTo(-BD / 2, 0); sh.lineTo(BD / 2, 0); sh.lineTo(0, (BD / 2) * Math.tan(th)); sh.closePath();
  const gg = new THREE.ExtrudeGeometry(sh, { depth: wt, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-wt / 2, WH, 0);
  for (const s of [-1, 1]) add(walls, gg, MAT.wall, s * (BW / 2 - wt / 2), 0, 0, 'Gable');

  // atap dan panel surya
  const roof = grp('Atap_dan_panel', g);
  const half = BD / 2 + 0.35, slope = half / Math.cos(th), rise = (BD / 2) * Math.tan(th);
  const PG = panelGeometries();
  for (const s of [1, -1]) {
    const sl = grp(s > 0 ? 'Lereng_depan' : 'Lereng_belakang', roof);
    sl.position.set(0, WH + rise - (half / 2) * Math.tan(th), s * half / 2);
    sl.rotation.x = s * th;
    add(sl, BX(BW + 0.5, 0.08, slope), MAT.roof, 0, 0, 0, 'Seng_atap');
    for (const x of [-1.8, 0, 1.8]) add(sl, BX(0.05, 0.04, 2.3), MAT.alu, x * 1.0, 0.06, 0, 'Rel_pemasangan');
    for (let i = 0; i < 4; i++) {
      const p = makePanel(PG); p.position.set(-1.77 + i * 1.18, 0.11, 0); sl.add(p);
    }
  }
  add(roof, BX(BW + 0.5, 0.1, 0.18, 0.02), MAT.roof, 0, WH + rise + 0.03, 0, 'Bubungan');
  hs(roof, 1, 'Panel surya ±4,5 kWp', 'Delapan panel sekitar 550 Wp, empat di tiap lereng atap. Mengisi paket di siang hari tanpa baterai penyangga.', 0, WH + rise + 0.45, 1.3);

  // peralatan di dinding belakang
  const zw = -BD / 2 + wt;
  const eq = grp('Peralatan_dinding', g);
  const inv = grp('Inverter_hybrid_5kW', eq); inv.position.set(-2.85, 1.35, zw + 0.1);
  add(inv, BX(0.52, 0.72, 0.2, 0.012), MAT.white, 0, 0, 0, 'Badan');
  add(inv, BX(0.3, 0.14, 0.01), MAT.black, 0, 0.18, 0.1, 'Layar');
  add(inv, BX(0.26, 0.09, 0.004), glow(0x2f8cff, 0.9), 0, 0.18, 0.106, 'Tampilan');
  for (let i = 0; i < 3; i++) add(inv, CYZ(0.008, 0.006, 12), [glow(0x34e6a0, 2), glow(0xffcc33, 2), glow(0x3b9dff, 2)][i], -0.08 + i * 0.08, 0.04, 0.102);
  for (let i = 0; i < 4; i++) add(inv, BX(0.4, 0.01, 0.01), MAT.lightgrey, 0, -0.12 - i * 0.04, 0.102, 'Kisi_ventilasi');
  put(inv, decal('HYBRID 5 kW', 0.3, 0.05, { color: '#12202b', weight: 800 }), 0, 0.3, 0.101);
  const mt = grp('kWh_meter_PLN', eq); mt.position.set(-2.0, 1.5, zw + 0.06);
  add(mt, BX(0.22, 0.32, 0.12, 0.008), MAT.lightgrey, 0, 0, 0, 'Badan');
  add(mt, BX(0.14, 0.05, 0.004), glow(0xcfe6a3, 0.9), 0, 0.07, 0.062, 'Angka_meter');
  add(mt, CYZ(0.045, 0.01, 24), MAT.white, 0, -0.04, 0.062, 'Piringan');
  const rt = grp('Router_WiFi_4G', eq); rt.position.set(-1.1, 1.1, zw + 0.14);
  add(rt, BX(0.55, 0.03, 0.3, 0.004), MAT.wood, 0, -0.06, 0, 'Rak_router');
  add(rt, BX(0.24, 0.04, 0.16, 0.006), MAT.black, -0.08, -0.025, 0, 'Router');
  add(rt, BX(0.12, 0.035, 0.09, 0.006), MAT.grey, 0.14, -0.027, 0, 'Modem_4G');
  for (const x of [-0.16, -0.0]) rod([-0.08 + x, -0.005, -0.06], [-0.08 + x, 0.19, -0.06], 0.005, MAT.black, rt, 'Antena');
  rod([0.14, -0.01, 0.0], [0.14, 0.14, 0.0], 0.005, MAT.black, rt, 'Antena_4G');
  add(rt, BX(0.007, 0.007, 0.002), glow(0x34e6a0, 2.4), -0.12, -0.02, 0.081, 'LED');
  tube([[-2.85, 1.71, zw + 0.1], [-2.85, 2.2, zw + 0.06], [-2.85, 2.78, zw + 0.06]], 0.02, MAT.grey, 12, eq, 'Pipa_kabel_atap');
  tube([[-2.0, 1.66, zw + 0.06], [-2.0, 2.3, zw + 0.05], [-3.3, 2.65, zw + 0.05], [-3.45, 2.7, zw + 0.8]], 0.012, MAT.black, 30, eq, 'Kabel_PLN');
  // tiang PLN
  add(g, CY(0.11, 6.4, 14, 0.15), MAT.concrete, -4.4, 3.2, 0.6, 'Tiang_PLN');
  add(g, BX(1.2, 0.08, 0.08), MAT.woodDark, -4.4, 6.0, 0.6, 'Palang_tiang');
  tube([[-4.4, 5.95, 0.6], [-4.0, 4.6, 0.7], [-3.6, 3.2, 0.78], [-3.45, 2.72, 0.8]], 0.01, MAT.black, 30, g, 'Kabel_dari_tiang');

  // rak isi ulang
  const rack = buildRack(['G', 'G', 'G', 'W', 'W', 'G', 'G', 'W', 'O', 'W'], [1, 1, 1, 1, 1, 1, 1, 1, 1, 0]);
  rack.position.set(0.55, 0, zw + 0.22); g.add(rack);
  // meja operator
  const desk = grp('Meja_operator', g); desk.position.set(2.75, 0, zw + 0.45);
  add(desk, BX(1.2, 0.04, 0.6, 0.006), MAT.wood, 0, 0.75, 0, 'Meja');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(desk, BX(0.05, 0.73, 0.05), MAT.woodDark, sx * 0.55, 0.365, sz * 0.25, 'Kaki');
  const lap = grp('Laptop', desk); lap.position.set(-0.1, 0.77, 0.0);
  add(lap, BX(0.34, 0.015, 0.23, 0.004), MAT.aluDark, 0, 0, 0, 'Dasar');
  const scr = grp('Layar', lap); scr.position.set(0, 0.0075, -0.11); scr.rotation.x = -0.35;
  add(scr, BX(0.34, 0.23, 0.01, 0.004), MAT.aluDark, 0, 0.115, 0, 'Bingkai');
  add(scr, BX(0.31, 0.2, 0.004), glow(0x2f8cff, 0.8), 0, 0.115, 0.006, 'Aplikasi_operator');
  const sc = grp('Pemindai_QR', desk); sc.position.set(0.3, 0.775, 0.05);
  add(sc, BX(0.05, 0.03, 0.16, 0.008), MAT.black, 0, 0, 0, 'Badan');
  add(sc, BX(0.045, 0.002, 0.03), glow(0xff3b30, 2), 0, 0, 0.082, 'Sinar');
  const st = grp('Bangku', g); st.position.set(2.65, 0, zw + 1.15);
  add(st, CY(0.2, 0.04, 20), MAT.woodDark, 0, 0.45, 0, 'Dudukan');
  for (const a of [0, 1, 2, 3]) rod([Math.cos(a * 1.57) * 0.14, 0, Math.sin(a * 1.57) * 0.14], [Math.cos(a * 1.57) * 0.18, 0.44, Math.sin(a * 1.57) * 0.18], 0.015, MAT.woodDark, st, 'Kaki_bangku');

  hs(eq, 2, 'Inverter hybrid 5 kW', 'Menerima listrik dari panel surya, PLN jadi cadangan saat mendung. Tanpa baterai penyangga karena isi ulang terjadi siang hari.', -2.85, 1.85, zw + 0.25);
  hs(eq, 3, 'kWh meter PLN', 'Mencatat listrik cadangan dari PLN.', -2.0, 1.75, zw + 0.2);
  hs(eq, 4, 'Router WiFi + modem 4G', 'Menerima data malam itu dari tiap paket saat kembali ke hub, lalu meneruskannya ke server.', -1.1, 1.4, zw + 0.2);
  hs(rack, 5, 'Rak isi ulang 10 slot', 'Tiap slot punya charger LiFePO4 29,2 V 10 A. Warna di tepi slot: hijau penuh, oranye perlu dicek, abu-abu sedang mengisi atau kosong.', 0, 1.4, 0.25);
  hs(desk, 6, 'Meja operator', 'Operator koperasi memindai kode QR paket dan mencatat siapa yang meminjam.', 0, 1.25, 0);
  g.userData.dims = { w: 7, d: 4.8 };
  return g;
}

/* ------------------------------------------------------------------ */
/* BAGAN TANCAP                                                         */
export function buildBagan({ fishN = 44, fx = false } = {}) {
  const g = new THREE.Group(); g.name = 'Bagan_tancap_TerangBagan';
  // dasar laut
  add(g, BX(18, 0.2, 18), MAT.sand, 0, -3.3, 0, 'Dasar_laut');
  // air
  const wgeo = new THREE.PlaneGeometry(18, 18, 54, 54).rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wgeo, new THREE.MeshStandardMaterial({ color: 0x1d6f8f, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.6, depthWrite: false }));
  water.name = 'Permukaan_air'; water.receiveShadow = true; water.renderOrder = 1; g.add(water);
  const wbase = wgeo.attributes.position.array.slice();

  // rangka kayu/bambu
  const frame = grp('Rangka_bagan', g);
  const Pp = 3.0;
  const postGeos = [], ringGeos = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    postGeos.push(new THREE.CylinderGeometry(0.11, 0.13, 7.9, 10).translate(sx * Pp, 0.75, sz * Pp));
    for (let y = -3.0; y < 4.7; y += 0.62) ringGeos.push(new THREE.CylinderGeometry(0.135, 0.135, 0.035, 10).translate(sx * Pp, y, sz * Pp));
  }
  add(frame, mergeGeometries(postGeos), MAT.bamboo, 0, 0, 0, 'Tiang_utama');
  add(frame, mergeGeometries(ringGeos), MAT.woodDark, 0, 0, 0, 'Ruas_bambu');
  const beams = [];
  for (const y of [4.7, 2.0]) {
    for (const s of [-1, 1]) {
      beams.push([2 * Pp, 0.1, 0.1, 0, y, s * Pp]); beams.push([0.1, 0.1, 2 * Pp, s * Pp, y, 0]);
    }
  }
  beams.push([2 * Pp, 0.09, 0.09, 0, 4.7, 0]);   // balok silang atas
  beams.push([2 * Pp, 0.09, 0.09, 0, 1.95, 0]);   // balok gantung lampu (di bawah dek)
  beams.push([0.09, 0.09, 2 * Pp, -1.8, 1.95, 0], [0.09, 0.09, 2 * Pp, 1.8, 1.95, 0]);
  add(frame, merged(beams), MAT.woodDark, 0, 0, 0, 'Balok');
  // dek
  const deck = grp('Dek', g);
  const planks = []; for (let i = 0; i < 27; i++) planks.push([4.6, 0.05, 0.16, 0, 2.15, -2.3 + i * 0.1755]);
  add(deck, merged(planks), MAT.wood, 0, 0, 0, 'Papan_dek');
  // tangga ke dek
  rod([2.4, 0.0, 3.3], [2.4, 2.2, 2.55], 0.035, MAT.bamboo, deck, 'Tangga_kiri');
  rod([2.0, 0.0, 3.3], [2.0, 2.2, 2.55], 0.035, MAT.bamboo, deck, 'Tangga_kanan');
  for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6; rod([2.0, f * 2.2, 3.3 - f * 0.75], [2.4, f * 2.2, 3.3 - f * 0.75], 0.022, MAT.bamboo, deck, 'Anak_tangga'); }
  // kerekan (winch)
  const wn = grp('Kerekan_jaring', deck); wn.position.set(-1.9, 2.32, 1.9);
  add(wn, CYX(0.1, 0.9, 20), MAT.woodDark, 0, 0, 0, 'Gulungan');
  for (const s of [-1, 1]) add(wn, BX(0.06, 0.2, 0.06), MAT.woodDark, s * 0.5, -0.04, 0);
  rod([0.46, 0, 0], [0.46, 0.22, 0.12], 0.015, MAT.steel, wn, 'Engkol');
  rod([0.46, 0.22, 0.12], [0.62, 0.22, 0.12], 0.015, MAT.steel, wn, 'Pegangan_engkol');

  // jaring angkat
  const net = grp('Jaring_angkat', g);
  const ny = -2.1, M = 2.7, div = 18, sag = 0.4, verts = [];
  const hAt = (x, z) => ny - sag * (1 - (x * x + z * z) / (2 * M * M));
  for (let i = 0; i <= div; i++) {
    const a = -M + (2 * M * i) / div;
    for (let j = 0; j < div; j++) {
      const b0 = -M + (2 * M * j) / div, b1 = -M + (2 * M * (j + 1)) / div;
      verts.push(a, hAt(a, b0), b0, a, hAt(a, b1), b1);
      verts.push(b0, hAt(b0, a), a, b1, hAt(b1, a), a);
    }
  }
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const netLines = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: 0xe8eef0, transparent: true, opacity: 0.75 }));
  netLines.name = 'Jaring'; net.add(netLines);
  for (const s of [-1, 1]) {
    rod([-M, ny, s * M], [M, ny, s * M], 0.05, MAT.bamboo, net, 'Bambu_tepi');
    rod([s * M, ny, -M], [s * M, ny, M], 0.05, MAT.bamboo, net, 'Bambu_tepi');
  }
  rod([-M, ny, -M], [M, ny, M], 0.04, MAT.bamboo, net, 'Bambu_silang');
  rod([-M, ny, M], [M, ny, -M], 0.04, MAT.bamboo, net, 'Bambu_silang');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rod([sx * M, ny, sz * M], [sx * M, 4.5, sz * M], 0.012, MAT.rope, net, 'Tali_angkat');
    rod([sx * M, 4.5, sz * M], [sx * (Pp - 0.1), 4.6, sz * (Pp - 0.1)], 0.03, MAT.woodDark, net, 'Lengan_katrol');
    add(net, CYZ(0.07, 0.04, 16), MAT.steel, sx * M, 4.5, sz * M, 'Katrol');
  }

  // lampu 3 titik di bawah dek
  const lamps = grp('Lampu_LED_3_titik', g);
  const L = [];
  for (const x of [-1.3, 0, 1.3]) {
    const l = buildLamp({ scale: 0.6, name: 'Lampu_LED_50W' }); l.position.set(x, 1.52, 0); lamps.add(l); L.push(l);
    rod([x, 1.95, 0], [x, 1.52 + 0.075, 0], 0.004, MAT.steel, lamps, 'Rantai');
  }
  const drv = buildDriver(); drv.scale.setScalar(1); drv.position.set(1.8, 1.86, 0.65); drv.rotation.y = 0; lamps.add(drv);
  for (const l of L) tube([[1.8 - 0.12, 1.86, 0.65], [(1.8 + l.position.x) / 2, 1.78, 0.4], [l.position.x, 1.62, 0.2], [l.position.x, 1.53, 0.075]], 0.004, MAT.black, 24, lamps, 'Kabel_lampu');

  // paket di dek + kabel 10 m
  const pack = buildPack({ lite: true, soc: 1 }); pack.name = 'Paket_TB-01_di_dek';
  pack.position.set(1.6, 2.175 + 0.138, 1.85); g.add(pack);
  const cz = 1.85 + 0.11 + 0.03;
  tube([[1.575, 2.3, cz], [1.55, 2.2, cz + 0.2], [1.6, 2.19, 2.28], [1.64, 2.05, 2.42], [1.62, 1.9, 2.25], [1.7, 1.87, 1.5], [1.8, 1.87, 0.85]], 0.0075, MAT.black, 60, g, 'Kabel_10m_4mm2');
  const ck = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.005, 6, 28), MAT.black); // gulungan sisa kabel di dek
  ck.rotation.x = Math.PI / 2; ck.position.set(0.7, 2.19, 1.95); ck.name = 'Sisa_kabel'; g.add(ck);

  // ikan
  const fgeo = mergeGeometries([
    new THREE.SphereGeometry(0.5, 10, 8).scale(0.24, 0.1, 0.07),
    new THREE.ConeGeometry(0.045, 0.09, 8).rotateZ(-Math.PI / 2).translate(-0.14, 0, 0),
  ]);
  const fmat = new THREE.MeshStandardMaterial({ color: 0xcfd8e0, roughness: 0.35, metalness: 0.5 });
  const fish = grp('Ikan_berkumpul', g), fp = [];
  for (let i = 0; i < fishN; i++) {
    const f = new THREE.Mesh(fgeo, fmat); f.name = 'Ikan_' + (i + 1); f.castShadow = false; fish.add(f);
    const u = (i * 0.618034) % 1, w = (i * 0.381966 + 0.2) % 1;
    fp.push({ f, r: 0.3 + u * 1.9, y: -0.45 - w * 1.5, om: (0.25 + ((i * 0.7) % 1) * 0.4) * (i % 5 === 4 ? -1 : 1), ph: i * 2.399 });
  }
  const placeFish = (t) => {
    for (const q of fp) {
      const th = q.ph + q.om * t, s = Math.sign(q.om);
      q.f.position.set(Math.cos(th) * q.r, q.y + 0.08 * Math.sin(t * 1.3 + q.ph), Math.sin(th) * q.r);
      q.f.rotation.y = Math.atan2(-s * Math.cos(th), -s * Math.sin(th));
    }
  };
  placeFish(0);
  const pos = wgeo.attributes.position;
  g.userData.update = (t) => {
    placeFish(t);
    for (let i = 0; i < pos.count; i++) {
      const x = wbase[i * 3], z = wbase[i * 3 + 2];
      pos.array[i * 3 + 1] = 0.05 * Math.sin(x * 0.8 + t * 1.2) + 0.04 * Math.sin(z * 1.1 + t * 0.9) + 0.02 * Math.sin((x + z) * 2.1 + t * 2);
    }
    pos.needsUpdate = true; wgeo.computeVertexNormals();
  };
  g.userData.lamps = L; g.userData.pack = pack; g.userData.water = water; g.userData.fish = fish;

  hs(pack, 1, 'Paket baterai di dek', 'Satu paket per bagan, ditaruh di dek. Kembali ke hub setiap pagi untuk diisi ulang.', 0, 0.2, 0);
  hs(g, 2, 'Kabel 10 m, 4 mm²', 'Kabel kedap air dari paket ke driver dan lampu di bawah dek.', 1.64, 2.0, 2.4);
  hs(lamps, 3, 'Lampu LED 150 W, 3 titik', 'Tiga kepala lampu menghadap ke air. Terangnya turun bertahap: 100%, 75%, 50%.', 0, 1.78, 0);
  hs(fish, 4, 'Ikan berkumpul di bawah cahaya', 'Cahaya memikat ikan ke bawah dek sebelum jaring diangkat.', 0, -1.2, 0);
  hs(net, 5, 'Jaring angkat', 'Jaring diturunkan di bawah lampu, lalu diangkat dengan kerekan saat ikan sudah berkumpul.', 0, -2.4, 0);
  return g;
}
