/* ====== DATA LAYER (localStorage, mengikuti Class Diagram: Penyewa, Kendaraan, Transaksi) ====== */
const KEY = 'sewa_kendaraan_v1';
const seed = {
  penyewa: [
    {idPenyewa:1, nama:'Admin', noTelepon:'-', username:'admin', password:'admin123', role:'admin'}
  ],
  kendaraan: [
    {idKendaraan:1, nama:'Toyota Avanza', plat:'DD 1234 AB', status:'Tersedia', harga:350000},
    {idKendaraan:2, nama:'Honda Brio', plat:'DD 2211 CD', status:'Tersedia', harga:300000},
    {idKendaraan:3, nama:'Toyota Innova', plat:'DD 7788 EF', status:'Disewa', harga:550000},
    {idKendaraan:4, nama:'Yamaha NMAX', plat:'DD 3456 GH', status:'Tersedia', harga:120000},
    {idKendaraan:5, nama:'Daihatsu Xenia', plat:'DD 9090 IJ', status:'Perawatan', harga:330000}
  ],
  transaksi: [],
  seq: {penyewa:2, kendaraan:6, transaksi:1}
};
let db, user = null, view = 'kendaraan', flash = null;
try { db = JSON.parse(localStorage.getItem(KEY)) || structuredClone(seed); } catch(e){ db = structuredClone(seed); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch(e){} };

const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const kend = id => db.kendaraan.find(k => k.idKendaraan === id);
const penyewa = id => db.penyewa.find(p => p.idPenyewa === id);

/* ====== LOGIKA BISNIS ====== */
const cekStatus = k => k.status === 'Tersedia';                       // Kendaraan.cekStatus()
const hitungBiaya = t => (kend(t.idKendaraan)?.harga || 0) * t.lamaSewa; // Transaksi.hitungBiaya()
const tglAkhir = t => { const d = new Date(t.tanggalSewa); d.setDate(d.getDate() + t.lamaSewa); return d; };
function bentrok(idK, mulai, lama){ // cegah kendaraan sama disewa pada periode bertabrakan
  const a = new Date(mulai), b = new Date(mulai); b.setDate(b.getDate() + lama);
  return db.transaksi.some(t => t.idKendaraan === idK && ['Menunggu','Disetujui'].includes(t.status)
    && a < tglAkhir(t) && new Date(t.tanggalSewa) < b);
}
const fmtTgl = d => new Date(d).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const notify = (text, err) => { flash = {text, err}; render(); };

/* ====== AUTH ====== */
function daftar(e){
  e.preventDefault();
  const f = e.target, username = f.username.value.trim();
  if (db.penyewa.some(p => p.username === username)) return notify('Username sudah dipakai. Pilih username lain.', true);
  db.penyewa.push({idPenyewa: db.seq.penyewa++, nama: f.nama.value.trim(), noTelepon: f.telp.value.trim(), username, password: f.password.value, role:'penyewa'});
  save(); view = 'login'; notify('Akun dibuat. Silakan login.');
}
function login(e){
  e.preventDefault();
  const f = e.target;
  const u = db.penyewa.find(p => p.username === f.username.value.trim() && p.password === f.password.value);
  if (!u) return notify('Username atau password salah.', true);
  user = u; view = u.role === 'admin' ? 'admKendaraan' : 'kendaraan'; notify('Halo, ' + u.nama + '.');
}
function logout(){ user = null; view = 'kendaraan'; notify('Anda sudah keluar.'); }

/* ====== PENYEWA ====== */
let q = '', filterStatus = '', sewaId = null;
function ajukanSewa(e){
  e.preventDefault();
  const f = e.target, k = kend(sewaId), lama = parseInt(f.lama.value), tgl = f.tgl.value;
  if (!k || !cekStatus(k)) return notify('Kendaraan tidak tersedia. Pilih kendaraan lain.', true);
  if (bentrok(k.idKendaraan, tgl, lama)) return notify('Kendaraan sudah dipesan pada periode tersebut. Pilih tanggal lain.', true);
  db.transaksi.push({idTransaksi: db.seq.transaksi++, idPenyewa: user.idPenyewa, idKendaraan: k.idKendaraan, tanggalSewa: tgl, lamaSewa: lama, status:'Menunggu'});
  save(); sewaId = null; view = 'riwayat'; notify('Permintaan penyewaan terkirim. Admin akan memeriksanya.');
}
function previewBiaya(){
  const k = kend(sewaId), l = parseInt($('lama').value) || 0;
  $('biaya').textContent = rp((k?.harga || 0) * l);
}

/* ====== ADMIN ====== */
let editId = null;
function simpanKendaraan(e){
  e.preventDefault();
  const f = e.target, data = {nama: f.nama.value.trim(), plat: f.plat.value.trim(), harga: parseInt(f.harga.value), status: f.status.value};
  if (editId) Object.assign(kend(editId), data);
  else db.kendaraan.push({idKendaraan: db.seq.kendaraan++, ...data});
  save(); const baru = !editId; editId = null; notify(baru ? 'Kendaraan ditambahkan.' : 'Data kendaraan diperbarui.');
}
let delId = null;
function hapusKendaraan(id){
  if (db.transaksi.some(t => t.idKendaraan === id && ['Menunggu','Disetujui'].includes(t.status)))
    return notify('Kendaraan masih punya transaksi aktif dan tidak bisa dihapus.', true);
  if (delId !== id) { delId = id; return notify('Klik Hapus sekali lagi untuk menghapus kendaraan ini.', true); }
  delId = null;
  db.kendaraan = db.kendaraan.filter(k => k.idKendaraan !== id); save(); notify('Kendaraan dihapus.');
}
function ubahStatus(id, status){
  const t = db.transaksi.find(x => x.idTransaksi === id); t.status = status;
  const k = kend(t.idKendaraan);
  if (k) { if (status === 'Disetujui') k.status = 'Disewa'; if (['Selesai','Ditolak'].includes(status) && k.status === 'Disewa') k.status = 'Tersedia'; }
  save(); notify('Status transaksi #' + id + ' menjadi ' + status + '.');
}

/* ====== VIEW ====== */
function renderNav(){
  const items = !user ? [['kendaraan','Kendaraan'],['login','Login'],['daftar','Daftar']]
    : user.role === 'admin' ? [['admKendaraan','Kelola Kendaraan'],['admTransaksi','Kelola Transaksi']]
    : [['kendaraan','Kendaraan'],['riwayat','Riwayat Saya']];
  $('nav').innerHTML = items.map(([v,l]) => `<button class="${view===v?'on':''}" onclick="view='${v}';sewaId=null;editId=null;flash=null;render()">${l}</button>`).join('')
    + (user ? `<button onclick="logout()">Keluar (${esc(user.nama)})</button>` : '');
}

function vKendaraan(){
  const list = db.kendaraan.filter(k => (k.nama + k.plat).toLowerCase().includes(q.toLowerCase()) && (!filterStatus || k.status === filterStatus));
  return `<h2>Daftar Kendaraan</h2>
  <div class="search"><input id="q" placeholder="Cari nama atau plat kendaraan" value="${esc(q)}" oninput="q=this.value;render(true)" aria-label="Cari kendaraan">
  <select onchange="filterStatus=this.value;render()" aria-label="Filter status"><option value="">Semua status</option>${['Tersedia','Disewa','Perawatan'].map(s=>`<option ${filterStatus===s?'selected':''}>${s}</option>`).join('')}</select></div>
  ${list.length ? `<div class="grid">${list.map(k => `<div class="card"><span class="plat">${esc(k.plat)}</span><h3 style="margin:0">${esc(k.nama)}</h3>
    <p class="mut" style="margin:4px 0 8px">${rp(k.harga)} / hari</p><span class="badge ${k.status}">${k.status}</span>
    <div class="row"><button class="btn" ${cekStatus(k)?'':'disabled'} onclick="mulaiSewa(${k.idKendaraan})">Sewa kendaraan ini</button></div></div>`).join('')}</div>`
    : '<p class="mut">Tidak ada kendaraan yang cocok. Ubah kata kunci atau filter.</p>'}`;
}
function mulaiSewa(id){
  if (!user) { view = 'login'; return notify('Login dulu untuk mengajukan penyewaan.', true); }
  if (user.role === 'admin') return notify('Admin tidak dapat menyewa. Gunakan akun penyewa.', true);
  sewaId = id; view = 'sewa'; render();
}
function vSewa(){
  const k = kend(sewaId), today = new Date().toISOString().slice(0,10);
  return `<h2>Formulir Penyewaan</h2><div class="card form"><span class="plat">${esc(k.plat)}</span><h3 style="margin:0">${esc(k.nama)}</h3>
  <p class="mut">${rp(k.harga)} / hari</p>
  <form onsubmit="ajukanSewa(event)"><label for="tgl">Tanggal sewa</label><input id="tgl" name="tgl" type="date" min="${today}" value="${today}" required>
  <label for="lama">Lama sewa (hari)</label><input id="lama" name="lama" type="number" min="1" max="60" value="1" required oninput="previewBiaya()">
  <p>Perkiraan biaya: <strong id="biaya">${rp(k.harga)}</strong></p>
  <div class="row"><button class="btn" type="submit">Kirim permintaan</button><button class="btn alt" type="button" onclick="view='kendaraan';sewaId=null;render()">Pilih kendaraan lain</button></div></form></div>`;
}
function vRiwayat(){
  const list = db.transaksi.filter(t => t.idPenyewa === user.idPenyewa).reverse();
  return `<h2>Riwayat Penyewaan</h2>` + (list.length ? tabelTransaksi(list, false)
    : '<p class="mut">Belum ada penyewaan. Pilih kendaraan di menu Kendaraan untuk memulai.</p>');
}
function tabelTransaksi(list, admin){
  return `<div class="wrap"><table><thead><tr><th>ID</th>${admin?'<th>Penyewa</th>':''}<th>Kendaraan</th><th>Periode</th><th>Biaya</th><th>Status</th>${admin?'<th>Ubah status</th>':''}</tr></thead><tbody>
  ${list.map(t => { const k = kend(t.idKendaraan), p = penyewa(t.idPenyewa);
    return `<tr><td>#${t.idTransaksi}</td>${admin?`<td>${esc(p?.nama||'-')}<br><span class="mut">${esc(p?.noTelepon||'')}</span></td>`:''}
    <td>${esc(k?.nama||'(dihapus)')}</td><td>${fmtTgl(t.tanggalSewa)}<br><span class="mut">${t.lamaSewa} hari</span></td><td>${rp(hitungBiaya(t))}</td>
    <td><span class="badge ${t.status}">${t.status}</span></td>
    ${admin?`<td><select onchange="ubahStatus(${t.idTransaksi},this.value)" aria-label="Ubah status">${['Menunggu','Disetujui','Ditolak','Selesai'].map(s=>`<option ${t.status===s?'selected':''}>${s}</option>`).join('')}</select></td>`:''}</tr>`; }).join('')}</tbody></table></div>`;
}
function vAdmKendaraan(){
  const e = editId ? kend(editId) : {nama:'',plat:'',harga:'',status:'Tersedia'};
  return `<h2>Kelola Data Kendaraan</h2>
  <div class="card form" style="margin-bottom:18px"><h3 style="margin:0 0 4px">${editId?'Ubah kendaraan':'Tambah kendaraan'}</h3>
  <form onsubmit="simpanKendaraan(event)"><label for="nama">Nama kendaraan</label><input id="nama" name="nama" value="${esc(e.nama)}" required>
  <label for="plat">Plat nomor</label><input id="plat" name="plat" value="${esc(e.plat)}" required>
  <label for="harga">Harga per hari (Rp)</label><input id="harga" name="harga" type="number" min="1000" value="${e.harga}" required>
  <label for="status">Status</label><select id="status" name="status">${['Tersedia','Disewa','Perawatan'].map(s=>`<option ${e.status===s?'selected':''}>${s}</option>`).join('')}</select>
  <div class="row"><button class="btn" type="submit">${editId?'Simpan perubahan':'Tambah kendaraan'}</button>${editId?'<button class="btn alt" type="button" onclick="editId=null;render()">Batal</button>':''}</div></form></div>
  <div class="wrap"><table><thead><tr><th>Kendaraan</th><th>Plat</th><th>Harga/hari</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
  ${db.kendaraan.map(k=>`<tr><td>${esc(k.nama)}</td><td>${esc(k.plat)}</td><td>${rp(k.harga)}</td><td><span class="badge ${k.status}">${k.status}</span></td>
  <td><div class="row" style="margin:0"><button class="btn alt" onclick="editId=${k.idKendaraan};render();scrollTo(0,0)">Ubah</button><button class="btn del" onclick="hapusKendaraan(${k.idKendaraan})">Hapus</button></div></td></tr>`).join('')}</tbody></table></div>`;
}
function vAdmTransaksi(){
  const list = [...db.transaksi].reverse();
  return `<h2>Kelola Transaksi</h2>` + (list.length ? tabelTransaksi(list, true) : '<p class="mut">Belum ada transaksi masuk.</p>');
}
const authForm = (title, daftarMode) => `<h2>${title}</h2><div class="card form"><form onsubmit="${daftarMode?'daftar':'login'}(event)">
  ${daftarMode?'<label for="nama">Nama lengkap</label><input id="nama" name="nama" required><label for="telp">No. telepon</label><input id="telp" name="telp" type="tel" required>':''}
  <label for="username">Username</label><input id="username" name="username" required autocomplete="username">
  <label for="password">Password</label><input id="password" name="password" type="password" minlength="4" required>
  <div class="row"><button class="btn" type="submit">${daftarMode?'Buat akun':'Masuk'}</button></div></form>
  </div>`;

function render(keepFocus){
  renderNav();
  const guard = (['riwayat','sewa'].includes(view) && (!user || user.role==='admin')) || (view.startsWith('adm') && user?.role !== 'admin');
  if (guard) view = 'kendaraan';
  const pages = {kendaraan:vKendaraan, sewa:vSewa, riwayat:vRiwayat, admKendaraan:vAdmKendaraan, admTransaksi:vAdmTransaksi,
    login:()=>authForm('Login', false), daftar:()=>authForm('Registrasi Akun', true)};
  const pos = keepFocus ? $('q')?.selectionStart : null;
  $('app').innerHTML = (flash ? `<div class="msg ${flash.err?'err':''}" role="status">${esc(flash.text)}</div>` : '') + pages[view]();
  flash = null;
  if (keepFocus && $('q')) { $('q').focus(); $('q').setSelectionRange(pos, pos); }
}
render();
