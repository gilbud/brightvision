// Membaca teks hasil Ctrl+A, Ctrl+C dari halaman kurs BRI
export const MATA_UANG = [
  { kode: "USD", bendera: "us" },
  { kode: "GBP", bendera: "gb" },
  { kode: "JPY", bendera: "jp" },
  { kode: "SGD", bendera: "sg" },
  { kode: "EUR", bendera: "eu" },
  { kode: "AUD", bendera: "au" },
  { kode: "CNY", bendera: "cn" },
  { kode: "HKD", bendera: "hk" },
  { kode: "PHP", bendera: "ph" },
  { kode: "SAR", bendera: "sa" },
  { kode: "NZD", bendera: "nz" },
  { kode: "KRW", bendera: "kr" },
  { kode: "MYR", bendera: "my" },
  { kode: "SEK", bendera: "se" },
  { kode: "CHF", bendera: "ch" },
];

const angka = (s) => {
  const koma = s.lastIndexOf(","),
    titik = s.lastIndexOf(".");
  const desimal = koma > titik ? "," : ".";
  let [bulat, pecahan = ""] =
    s.split(desimal).length === 2 ? s.split(desimal) : [s];
  if (pecahan.length === 3) {
    bulat += pecahan;
    pecahan = "";
  } // "16.156" = ribuan
  return Number(bulat.replace(/[.,]/g, "") + "." + (pecahan || "0"));
};
const format = (n) =>
  n.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function bacaKurs(teks) {
  const hasil = {};
  for (const { kode } of MATA_UANG) {
    // dipakai kemunculan pertama yang diikuti dua angka
    for (const m of teks.matchAll(new RegExp(`\\b${kode}\\b`, "g"))) {
      const potong = teks
        .slice(m.index + 3, m.index + 120)
        .split(/\b(?!IDR)[A-Z]{3}\b/)[0];
      const n = (potong.match(/\d+(?:[.,]\d+)+|\d{3,}/g) || [])
        .slice(0, 2)
        .map(angka);
      if (n.length === 2) {
        hasil[kode] = [format(Math.max(...n)), format(Math.min(...n))]; // [jual, beli]
        break;
      }
    }
  }
  return hasil;
}
