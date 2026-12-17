const jenisLabel=j=>j==='RITL'?'Rawat Inap':'Rawat Jalan';
/* ================= INSTRUMEN ================= */
const OPT_L=[{v:'L',t:'Lengkap',l:'Lengkap',g:'Ada',pos:1},{v:'TL',t:'Tidak Lengkap',l:'Tidak Lengkap',g:'Ada'},{v:'TA',t:'Tidak Ada',l:'Tidak Ada'}];
const OPT_B=[{v:'B',t:'Benar',l:'Benar',g:'Ada',pos:1},{v:'TB',t:'Tidak Benar',l:'Tidak Benar',g:'Ada'},{v:'TA',t:'Tidak Ada',l:'Tidak Ada'}];
const OPT_Y=[{v:'Ya',t:'Ya',l:'Ya',pos:1},{v:'Tidak',t:'Tidak',l:'Tidak Sesuai'},{v:'TDD',t:'TDD',l:'Tidak Dapat Dinilai',neu:1}];
const mk=a=>a.map(x=>typeof x==='string'?{n:x}:{n:x[0],d:x[1]});
const RME1=[
 {k:'A',title:'A. Identifikasi',short:'Identifikasi',cat:'Dokumen RME',opts:OPT_L,items:mk([
  ['Nomor RM','Nomor rekam medis tercantum pada lembar dokumen'],['Nama','Nama lengkap pasien tercantum dan terbaca'],['Jenis Kelamin','Jenis kelamin pasien tercantum'],
  ['Tanggal Lahir','Tanggal lahir pasien tercantum lengkap (tanggal-bulan-tahun)'],['Umur','Umur pasien tercantum dan sesuai tanggal lahir'],['Alamat','Alamat tempat tinggal pasien tercantum'],
  ['Pendidikan','Pendidikan terakhir pasien tercantum'],['Agama','Agama pasien tercantum']])},
 {k:'B',title:'B. Laporan yang Penting',short:'Laporan penting',cat:'Dokumen RME',opts:OPT_L,items:mk([
  ['Diagnosa Sementara','Diagnosis awal saat pasien masuk tercantum'],['Diagnosa Utama','Diagnosis utama saat pasien keluar tercantum'],['Keadaan Keluar','Kondisi pasien saat keluar (sembuh/membaik/dll) tercantum'],
  ['Tanggal Masuk','Tanggal pasien masuk perawatan tercantum'],['Tanggal Keluar','Tanggal pasien keluar perawatan tercantum'],['Jenis Operasi','Jenis operasi/tindakan bedah tercantum bila dilakukan'],
  ['Laporan Operasi','Laporan operasi tersedia dan terisi lengkap bila ada operasi'],['Laporan Anestesi','Laporan anestesi tersedia dan terisi lengkap bila ada anestesi'],['Informed Consent','Persetujuan tindakan tersedia dan terisi lengkap']])},
 {k:'C',title:'C. Autentikasi (Tanda Tangan dan Nama Terang)',short:'Autentikasi',cat:'Dokumen RME',opts:OPT_L,items:mk([
  ['Ringkasan Masuk dan Keluar','Ringkasan masuk dan keluar bertanda tangan dan bernama terang'],['Resume Medis','Resume medis bertanda tangan dan bernama terang DPJP'],
  ['Perintah Dokter','Perintah dokter bertanda tangan dan bernama terang'],['Asuhan / Catatan Keperawatan','Catatan keperawatan bertanda tangan/paraf dan bernama terang perawat'],
  ['Informed Consent','Persetujuan tindakan bertanda tangan pasien/keluarga dan dokter'],['Laporan Operasi','Laporan operasi bertanda tangan dan bernama terang operator'],
  ['Laporan Anestesi','Laporan anestesi bertanda tangan dan bernama terang pelaksana anestesi']])},
 {k:'D',title:'D. Pendokumentasian yang Benar',short:'Pendokumentasian',cat:'Dokumen RME',opts:OPT_B,items:mk([
  ['Identifikasi','Identitas pasien ditulis benar, terbaca, dan tidak tertukar'],['Diagnosis','Diagnosis ditulis benar, terbaca, dan tanpa singkatan tidak baku']])}
];
const BP_RJTL=[
 ["SEP ditandatangani peserta/keluarga atau dibubuhi sidik jari","Dokumen SEP tersedia dan memiliki tanda tangan/sidik jari sesuai ketentuan."],
 ["Bukti pelayanan yang mencantumkan diagnosis dan tindakan ditandatangani DPJP","Bukti pelayanan tersedia dan ditandatangani DPJP."],
 ["Hasil pemeriksaan penunjang jika dilakukan","Hasil pemeriksaan penunjang tersedia bila pemeriksaan dilakukan."],
 ["Surat pernyataan pemeriksaan klaim oleh tim pencegahan kecurangan RS","Dokumen pernyataan pemeriksaan klaim tersedia."],
 ["Checklist klaim rumah sakit","Checklist klaim tersedia dan terisi."],
 ["Output SI claim yang diunggah ke sistem BPJS","Output sistem klaim tersedia sebagai bukti pengajuan."]];
const BP_RITL=[
 ["SEP ditandatangani peserta/keluarga atau dibubuhi sidik jari","Dokumen SEP tersedia dan memiliki tanda tangan/sidik jari sesuai ketentuan."],
 ["Resume medis dengan diagnosis dan tindakan ditandatangani DPJP","Resume medis tersedia dan ditandatangani DPJP."],
 ["Laporan tindakan/prosedur/operasi","Laporan tindakan/prosedur/operasi tersedia bila tindakan dilakukan."],
 ["Hasil pemeriksaan penunjang jika dilakukan","Hasil pemeriksaan penunjang tersedia bila pemeriksaan dilakukan."],
 ["Surat perintah rawat inap","Surat perintah rawat inap tersedia."],
 ["Surat pernyataan pemeriksaan klaim oleh tim pencegahan kecurangan RS","Dokumen pernyataan pemeriksaan klaim tersedia."],
 ["Checklist klaim rumah sakit","Checklist klaim tersedia dan terisi."],
 ["Output SI claim yang diunggah ke sistem BPJS","Output sistem klaim tersedia sebagai bukti pengajuan."]];
const rmSpec2=r=>[{k:'P',title:'Berkas Pendukung Klaim — '+jenisLabel(r.jenis),short:'Berkas pendukung',cat:'Dokumen RME',opts:OPT_Y,items:mk(r.jenis==='RJTL'?BP_RJTL:BP_RITL)}];
const rmSpecs=r=>[...RME1,...rmSpec2(r)];
const CODE=[
 {k:'doc',title:'A. Audit Pendokumentasian Klinis',short:'Pendokumentasian klinis',cat:'Pendokumentasian klinis',opts:OPT_Y,items:mk([
  ["Diagnosis utama terdokumentasi dengan jelas","Diagnosis utama terdokumentasi dengan jelas dan dapat terbaca"],
  ["Diagnosis utama ditetapkan sesuai kondisi klinis pada episode pelayanan","Terdapat bukti klinis untuk mendukung diagnosis sesuai pada episode perawatan"],
  ["Diagnosis sekunder terdokumentasi dengan jelas","Diagnosis sekunder terdokumentasi dengan jelas dan dapat terbaca"],
  ["Urutan diagnosis sesuai ketentuan ICD 10","Urutan diagnosis sesuai dengan ketentuan ICD"],
  ["Diagnosis didukung bukti klinis","Diagnosis didukung bukti klinis yang cukup"],
  ["Tidak terdapat kontradiksi pada dokumentasi antar PPA","Dokumen hanya berupa resume medis, catatan PPA lain tidak tersedia untuk pembanding"],
  ["Hasil pemeriksaan penunjang mendukung diagnosis","Terdapat hasil pemeriksaan penunjang untuk mendukung diagnosis"],
  ["Kondisi komorbid/komplikasi terdokumentasi","Terdapat dokumentasi kondisi komplikasi"],
  ["Terapi dan rencana tindakan terdokumentasi dengan jelas","Terdapat terapi tetapi rencana tindakan tidak terdokumentasi"],
  ["Tindakan medis terdokumentasi dengan jelas","Tidak terdapat terapi dan rencana tindakan yang terdokumentasi"],
  ["Ada kesesuaian diagnosis dengan tindakan","Tindakan pemeriksaan sesuai dengan diagnosis"],
  ["Dokumentasi cukup spesifik untuk dikode","Diagnosis terdokumentasi dengan jelas dan cukup spesifik untuk dikode"]])},
 {k:'cod',title:'B. Audit Pemilihan Kode Diagnosis/Tindakan',short:'Pemilihan kode',cat:'Kode diagnosis/tindakan',opts:OPT_Y,items:mk([
  ["Kode ICD-10 sesuai dengan diagnosis (terdokumentasi)","Kode ICD-10 sesuai dengan diagnosis yang terdokumentasi"],
  ["Kode ICD-9-CM sesuai dengan tindakan (terdokumentasi)","Kode ICD-9-CM sesuai dengan tindakan/prosedur yang terdokumentasi"],
  ["Kode menggunakan tingkat spesifisitas maksimal","Kode menggunakan tingkat spesifisitas maksimal yang didukung dokumentasi"],
  ["Acute/chronic, terbuka/tertutup dibedakan (Jika tersedia)","Pembedaan acute/chronic atau terbuka/tertutup diterapkan jika tersedia"],
  ["Lokasi anatomi dikode secara tepat","Lokasi/topografi dikode sesuai dokumentasi"],
  ["NEC/ NOS/Note digunakan sesuai ketentuan","NEC/NOS/Note digunakan sesuai ketentuan"],
  ["Excludes/Include diterapkan","Instruksi Includes/Excludes diterapkan dalam pengkodean"]])},
 {k:'cli',title:'C. Audit Klinis',short:'Audit klinis',cat:'Audit klinis',opts:OPT_Y,items:mk([
  ["Terapi sesuai dengan diagnosis dan kondisi klinis pasien","Terapi sesuai dengan diagnosis dan kondisi klinis pasien"],
  ["Obat yang diberikan sesuai resep/instruksi dokter","Obat yang diberikan sesuai resep/instruksi dokter"],
  ["Diagnosis dan terapi sesuai Clinical Pathway/Panduan Praktik Klinik","Penilaian berdasarkan Clinical Pathway/Panduan Praktik Klinik yang tersedia"]])}
];
const REKAP=[['sesuai','Sesuai'],['over','Overcoding Diagnosis'],['under','Undercoding Diagnosis'],['mis','Miscoding Diagnosis'],['tind','Ketidaksesuaian Tindakan'],['undt','Undercoding Tindakan'],['dok','Dokumen Tidak Lengkap']];
const ROOTS=['Dokumen belum lengkap','Dokumentasi kurang spesifik','Ketidaksesuaian coding','Belum ada bukti pendukung'];
const ROOT_DEF={'Dokumen belum lengkap':'Berkas wajib belum tersedia, belum diisi, atau belum ditandatangani','Dokumentasi kurang spesifik':'Penulisan diagnosis/tindakan kurang jelas sehingga sulit dikode','Ketidaksesuaian coding':'Kode yang dipilih tidak sesuai dengan isi rekam medis','Belum ada bukti pendukung':'Tidak ada hasil penunjang atau dokumen pembanding untuk menilai'};
const CATS=['Dokumen RME','Pendokumentasian klinis','Kode diagnosis/tindakan','Audit klinis'];
const CAT_DEF={'Dokumen RME':'Berkas atau isian RME yang belum ada, belum lengkap, atau belum ditandatangani','Pendokumentasian klinis':'Diagnosis, terapi, atau tindakan yang kurang jelas atau kurang spesifik di rekam medis','Kode diagnosis/tindakan':'Kode ICD-10 / ICD-9-CM yang belum tepat atau belum sesuai dokumentasi','Audit klinis':'Terapi atau obat yang belum sesuai diagnosis, instruksi dokter, atau panduan klinis'};
function score(secs,ans){let tot=0,a=0,pos=0,neg=0,tdd=0;secs.forEach(s=>s.items.forEach((it,i)=>{tot++;const v=ans[s.k+i];if(!v)return;a++;const o=s.opts.find(o=>o.v===v);if(o.pos)pos++;else if(o.neu)tdd++;else neg++}));return{tot,ans:a,pos,neg,tdd,pct:(tot-tdd)>0?Math.round(pos/(tot-tdd)*100):0}}
function defRoot(scope,s,o){if(o&&o.neu)return 'Belum ada bukti pendukung';if(scope==='rme')return s.k==='D'?'Dokumentasi kurang spesifik':s.k==='P'?'Belum ada bukti pendukung':'Dokumen belum lengkap';return s.k==='doc'?'Dokumentasi kurang spesifik':s.k==='cod'?'Ketidaksesuaian coding':'Belum ada bukti pendukung'}

export { jenisLabel, RME1, rmSpec2, rmSpecs, CODE, REKAP, ROOTS, ROOT_DEF, CATS, CAT_DEF, score, defRoot };
