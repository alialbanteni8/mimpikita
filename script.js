// Ganti KUNCI dengan Publishable key Anda (diawali sb_publishable_)
const URL_PROYEK = 'https://plfefnihubsbhdqkvxqf.supabase.co';
const KUNCI = 'sb_publishable_BA2RzVIeUdNUQVMSJLDf3A_JPcFDHI6';
const db = supabase.createClient(URL_PROYEK, KUNCI);

const $ = (id) => document.getElementById(id);
const rupiah = (n) => 'Rp' + n.toLocaleString('id-ID');
const keAngka = (teks) => Number(String(teks).replace(/\D/g, ''));

$('target').oninput = () => {
    const angka = keAngka($('target').value);
    $('target').value = angka ? angka.toLocaleString('id-ID') : '';
};

function buat(tag, teks, kelas) {
    const el = document.createElement(tag);
    el.textContent = teks || '';
    if (kelas) el.className = kelas;
    return el;
}

// Tampilkan pesan kalau database menolak
function gagal(error) {
    if (error) alert('Gagal: ' + error.message);
    return Boolean(error);
}

async function muat() {
    const wishlist = await db.from('wishlist').select().order('id');
    const riwayat = await db.from('riwayat').select().order('id', { ascending: false });
    if (gagal(wishlist.error) || gagal(riwayat.error)) return;

    const grid = $('grid');
    grid.innerHTML = '';
    if (wishlist.data.length === 0) {
        grid.append(buat('p', 'Belum ada wishlist. Isi formulir di atas.'));
    }
    wishlist.data.forEach((item) => grid.append(kartu(item)));

    const daftar = $('daftar-riwayat');
    daftar.innerHTML = '';
    if (riwayat.data.length === 0) {
        daftar.append(buat('li', 'Belum ada setoran.'));
    }
    riwayat.data.forEach((r) => {
        const tanggal = new Date(r.tanggal).toLocaleDateString('id-ID');
        daftar.append(buat('li', tanggal + ': ' + r.nama + ', ' + rupiah(r.jumlah)));
    });
}

function kartu(item) {
    const persen = Math.min(100, Math.floor(item.terkumpul / item.target * 100));
    const el = buat('article', '', 'card');
    const bar = buat('div', '', 'progress');
    const isi = buat('div');
    isi.style.width = persen + '%';
    bar.append(isi);

    const setor = buat('button', 'Tambah setoran');
    setor.onclick = async () => {
        const jumlah = keAngka(prompt('Jumlah setoran, contoh: 25.000'));
        if (!jumlah) return;
        const ubah = await db.from('wishlist')
            .update({ terkumpul: item.terkumpul + jumlah })
            .eq('id', item.id);
        if (gagal(ubah.error)) return;
        const catat = await db.from('riwayat').insert({ wishlist_id: item.id, nama: item.nama, jumlah: jumlah });
        gagal(catat.error);
        muat();
    };

   const hapus = buat('button', 'Hapus');
    hapus.onclick = async () => {
        if (!confirm('Hapus wishlist ini beserta riwayatnya?')) return;
        const { error } = await db.from('wishlist').delete().eq('id', item.id);
        gagal(error);
        muat();
    };

    el.append(
        buat('h3', item.nama),
        buat('p', rupiah(item.terkumpul) + ' dari ' + rupiah(item.target)),
        bar,
        buat('p', persen + '% terkumpul', 'percent'),
        setor,
        ' ',
        hapus
    );

    if (persen === 100){
        el.classList.add('tercapai');
        el.append(buat('p', 'Selamat, target kalian tercapai!', 'selamat'));
    }
    return el;
}

$('form-wishlist').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await db.from('wishlist').insert({
        nama: $('nama').value,
        target: keAngka($('target').value)
    });
    if (gagal(error)) return;
    $('form-wishlist').reset();
    muat();
};

function atur(sudahMasuk) {
    $('bagian-login').hidden = sudahMasuk;
    $('daftar').hidden = !sudahMasuk;
    $('riwayat').hidden = !sudahMasuk;
    if (sudahMasuk) muat();
}

$('form-login').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await db.auth.signInWithPassword({
        email: $('email').value,
        password: $('password').value
    });
    if (gagal(error)) return;
    $('form-login').reset();
    atur(true);
};

$('keluar').onclick = async () => {
    await db.auth.signOut();
    location.reload();
};

db.auth.getSession().then(({ data }) => atur(Boolean(data.session)));