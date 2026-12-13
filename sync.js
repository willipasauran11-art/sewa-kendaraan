/* Penghubung penyewa -> admin. Tidak mengubah script.js; hanya mengirim
   penyewaan ke database bersama dan menerima data kendaraan & status dari admin. */
(function () {
  if (typeof firebase === 'undefined' || firebaseConfig.apiKey.startsWith('ISI')) return;
  firebase.initializeApp(firebaseConfig);
  const A = firebase.auth(), F = firebase.firestore();
  let uid = null, pushing = false;
  const busy = () => ['INPUT', 'SELECT'].includes(document.activeElement && document.activeElement.tagName);
  const refresh = () => { if (!busy()) render(); };

  A.signInAnonymously().then(c => { uid = c.user.uid; start(); }).catch(e => console.error('Sync gagal:', e));

  function start() {
    // kendaraan dari admin menggantikan daftar lokal
    F.collection('kendaraan').onSnapshot(s => {
      if (s.empty) return;
      db.kendaraan = s.docs.map(d => d.data())
        .map(k => ({ idKendaraan: k.no, nama: k.nama, plat: k.plat, status: k.status, harga: k.harga }))
        .sort((a, b) => a.idKendaraan - b.idKendaraan);
      save(); refresh();
    });
    // status penyewaan sendiri + jadwal penyewa lain (untuk cek bentrok)
    F.collection('jadwal').onSnapshot(s => {
      const lain = [];
      s.docs.forEach(d => {
        const j = d.data(), own = db.transaksi.find(t => t._doc === d.id);
        if (own) own.status = j.status;
        else lain.push({ idTransaksi: 'x' + d.id, idPenyewa: -1, idKendaraan: j.idKendaraan, tanggalSewa: j.tanggalSewa, lamaSewa: j.lamaSewa, status: j.status, _lain: true });
      });
      db.transaksi = db.transaksi.filter(t => !t._lain).concat(lain);
      save(); refresh();
    });
    setInterval(push, 1500);
  }

  async function push() {
    if (pushing || !uid) return;
    const baru = db.transaksi.filter(t => !t._lain && !t._doc);
    if (!baru.length) return;
    pushing = true;
    for (const t of baru) {
      const p = penyewa(t.idPenyewa) || {};
      const id = uid + '_' + t.idTransaksi + '_' + Date.now().toString(36);
      t._doc = id; save();
      const jadwal = { uid, idKendaraan: t.idKendaraan, tanggalSewa: t.tanggalSewa, lamaSewa: t.lamaSewa, status: 'Menunggu' };
      const b = F.batch();
      b.set(F.collection('transaksi').doc(id), { ...jadwal, nama: p.nama || '-', noTelepon: p.noTelepon || '-', dibuat: Date.now() });
      b.set(F.collection('jadwal').doc(id), jadwal);
      try { await b.commit(); } catch (e) { delete t._doc; save(); console.error('Kirim ke admin gagal:', e); break; }
    }
    pushing = false;
  }
})();
