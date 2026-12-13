/* ===== LOGIN ADMIN (ubah di sini) ===== */
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'sewa2026';

/* ===== DATA: memakai localStorage yang sama dengan halaman penyewa ===== */
const KEY = 'sewa_kendaraan_v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
const store = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
function ubah(fn, pesan){          // baca data terbaru -> ubah -> simpan
  const d = load();
  if (!d) return notify('Belum ada data. Buka halaman penyewa dulu.', true);
  const hasil = fn(d);
  if (hasil) return notify(hasil, true);
  store(d); notify(pesan);
}

let view = 'transaksi', flash = null, editId = null, delId = null, masuk = false;
try { masuk = sessionStorage.getItem('admin_ok') === '1'; } catch (e) {}
const $ = id => document.getElementById(id);
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtTgl = d => new Date(d).toLocaleDateString('id-ID', {day:'numeric', month:'short', year:'numeric'});
const notify = (text, err) => { flash = {text, err}; render(); };
const akhir = t => { const d = new Date(t.tanggalSewa); d.setDate(d.getDate() + t.lamaSewa); return d; };

/* ===== AKSI ADMIN ===== */
function login(e){
  e.preventDefault(); const f = e.target;
  if (f.username.value.trim() !== ADMIN_USER || f.password.value !== ADMIN_PASS) return notify('Username atau password admin salah.', true);
  masuk = true; try { sessionStorage.setItem('admin_ok', '1'); } catch (err) {}
  notify('Selamat datang, admin.');
}
function logout(){ masuk = false; try { sessionStorage.removeItem('admin_ok'); } catch (e) {} notify('Anda sudah keluar.'); }

function simpanKendaraan(e){
  e.preventDefault(); const f = e.target, baru = !editId;
  const data = {nama:f.nama.value.trim(), plat:f.plat.value.trim(), harga:parseInt(f.harga.value), status:f.status.value};
  ubah(d => {
    if (editId) Object.assign(d.kendaraan.find(k => k.idKendaraan === editId), data);
    else d.kendaraan.push({idKendaraan: d.seq.kendaraan++, ...data});
  }, baru ? 'Kendaraan ditambahkan.' : 'Data kendaraan diperbarui.');
  editId = null; render();
}
function hapusKendaraan(id){
  if (delId !== id) { delId = id; return notify('Klik Hapus sekali lagi untuk menghapus kendaraan ini.', true); }
  delId = null;
  ubah(d => {
    if (d.transaksi.some(t => t.idKendaraan === id && ['Menunggu','Disetujui'].includes(t.status))) return 'Kendaraan masih punya transaksi aktif dan tidak bisa dihapus.';
    d.kendaraan = d.kendaraan.filter(k => k.idKendaraan !== id);
  }, 'Kendaraan dihapus.');
}
function ubahStatus(id, status){
  ubah(d => {
    const t = d.transaksi.find(x => x.idTransaksi === id), k = d.kendaraan.find(x => x.idKendaraan === t.idKendaraan);
    if (status === 'Disetujui') {
      const a = new Date(t.tanggalSewa), z = akhir(t);
      if (d.transaksi.some(o => o !== t && o.idKendaraan === t.idKendaraan && o.status === 'Disetujui' && a < akhir(o) && new Date(o.tanggalSewa) < z))
        return 'Tidak bisa disetujui: kendaraan sudah disetujui untuk penyewa lain di periode ini.';
    }
    t.status = status;
    if (k && status === 'Disetujui') k.status = 'Disewa';
    if (k && ['Selesai','Ditolak'].includes(status) && k.status === 'Disewa') k.status = 'Tersedia';
  }, 'Status transaksi #' + id + ' menjadi ' + status + '.');
}

/* ===== TAMPILAN ===== */
function vTransaksi(d){
  const list = [...d.transaksi].reverse(), baru = list.filter(t => t.status === 'Menunggu').length;
  const kend = id => d.kendaraan.find(k => k.idKendaraan === id);
  return `<h2>Kelola Transaksi</h2><p class="mut">${baru} permintaan menunggu.</p>` + (list.length ?
  `<div class="wrap"><table><thead><tr><th>ID</th><th>Penyewa</th><th>Kendaraan</th><th>Periode</th><th>Biaya</th><th>Status</th><th>Ubah status</th></tr></thead><tbody>
  ${list.map(t => { const p = d.penyewa.find(x => x.idPenyewa === t.idPenyewa) || {}, k = kend(t.idKendaraan);
    return `<tr><td>#${t.idTransaksi}</td><td>${esc(p.nama || '-')}<br><span class="mut">${esc(p.noTelepon || '')}</span></td><td>${esc(k?.nama || '(dihapus)')}</td>
    <td>${fmtTgl(t.tanggalSewa)}<br><span class="mut">${t.lamaSewa} hari</span></td><td>${rp((k?.harga || 0) * t.lamaSewa)}</td><td><span class="badge ${t.status}">${t.status}</span></td>
    <td><select onchange="ubahStatus(${t.idTransaksi},this.value)" aria-label="Ubah status">${['Menunggu','Disetujui','Ditolak','Selesai'].map(s=>`<option ${t.status===s?'selected':''}>${s}</option>`).join('')}</select></td></tr>`; }).join('')}</tbody></table></div>`
  : '<p class="mut">Belum ada transaksi masuk.</p>');
}
function vKendaraan(d){
  const e = editId ? d.kendaraan.find(k => k.idKendaraan === editId) : {nama:'',plat:'',harga:'',status:'Tersedia'};
  return `<h2>Kelola Data Kendaraan</h2>
  <div class="card form" style="margin-bottom:18px"><h3 style="margin:0 0 4px">${editId?'Ubah kendaraan':'Tambah kendaraan'}</h3>
  <form onsubmit="simpanKendaraan(event)"><label for="nama">Nama kendaraan</label><input id="nama" name="nama" value="${esc(e.nama)}" required>
  <label for="plat">Plat nomor</label><input id="plat" name="plat" value="${esc(e.plat)}" required>
  <label for="harga">Harga per hari (Rp)</label><input id="harga" name="harga" type="number" min="1000" value="${e.harga}" required>
  <label for="status">Status</label><select id="status" name="status">${['Tersedia','Disewa','Perawatan'].map(s=>`<option ${e.status===s?'selected':''}>${s}</option>`).join('')}</select>
  <div class="row"><button class="btn" type="submit">${editId?'Simpan perubahan':'Tambah kendaraan'}</button>${editId?'<button class="btn alt" type="button" onclick="editId=null;render()">Batal</button>':''}</div></form></div>
  <div class="wrap"><table><thead><tr><th>Kendaraan</th><th>Plat</th><th>Harga/hari</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
  ${d.kendaraan.map(k=>`<tr><td>${esc(k.nama)}</td><td>${esc(k.plat)}</td><td>${rp(k.harga)}</td><td><span class="badge ${k.status}">${k.status}</span></td>
  <td><div class="row" style="margin:0"><button class="btn alt" onclick="editId=${k.idKendaraan};render();scrollTo(0,0)">Ubah</button><button class="btn del" onclick="hapusKendaraan(${k.idKendaraan})">Hapus</button></div></td></tr>`).join('')}</tbody></table></div>`;
}
const vLogin = () => `<h2>Login Admin</h2><div class="card form"><form onsubmit="login(event)">
  <label for="username">Username</label><input id="username" name="username" required autocomplete="username">
  <label for="password">Password</label><input id="password" name="password" type="password" required autocomplete="current-password">
  <div class="row"><button class="btn" type="submit">Masuk</button></div></form></div>`;

function render(keep){
  $('nav').innerHTML = masuk ? `<button class="${view==='transaksi'?'on':''}" onclick="view='transaksi';flash=null;render()">Kelola Transaksi</button>
    <button class="${view==='kendaraan'?'on':''}" onclick="view='kendaraan';editId=null;flash=null;render()">Kelola Kendaraan</button>
    <button onclick="logout()">Keluar</button>` : '';
  if (keep && ['INPUT','SELECT'].includes(document.activeElement?.tagName)) return;
  let isi;
  if (!masuk) isi = vLogin();
  else { const d = load(); isi = !d ? '<p class="mut">Belum ada data. Buka halaman penyewa (index.html) sekali, lalu muat ulang halaman ini.</p>' : view === 'kendaraan' ? vKendaraan(d) : vTransaksi(d); }
  $('app').innerHTML = (flash ? `<div class="msg ${flash.err?'err':''}" role="status">${esc(flash.text)}</div>` : '') + isi;
  flash = null;
}
window.addEventListener('storage', e => { if (e.key === KEY) render(true); }); // penyewa mengirim -> admin langsung update
render();