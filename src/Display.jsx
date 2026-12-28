import { useEffect, useState } from "react";
import { load } from "./db";
import { MATA_UANG } from "./kurs";

const FLAG = { USD: "🇺🇸", GBP: "🇬🇧", JPY: "🇯🇵", SGD: "🇸🇬", EUR: "🇪🇺" };

export default function Display({ q }) {
  const [s, setS] = useState(null);
  const [now, setNow] = useState(new Date());
  const [size, setSize] = useState([innerWidth, innerHeight]);
  const rot = q.get("rotate"); // 90 atau 270 jika TV tidak bisa diputar dari pengaturan

  useEffect(() => {
    const get = () => load().then(setS);
    const resize = () => setSize([innerWidth, innerHeight]);
    get();
    const a = setInterval(get, 300000); // data: tiap 5 menit
    const b = setInterval(() => setNow(new Date()), 1000); // jam dan slide
    addEventListener("resize", resize);
    return () => {
      clearInterval(a);
      clearInterval(b);
      removeEventListener("resize", resize);
    };
  }, []);

  if (!s) return null;
  const { data: d, units } = s;
  const unit =
    units.find((u) => u.slug === q.get("unit"))?.nama ??
    (q.get("unit") ? "Unit tidak ditemukan" : units[0]?.nama);
  const i = Math.floor(now / 1000 / d.durasi) % d.slides.length;
  const slide = d.slides[i];
  const [w, h] = rot ? [size[1], size[0]] : size;
  const scale = Math.min(w / 1080, h / 1920);

  const gambar = Array.isArray(d.gambar) ? d.gambar : [];
  const g = gambar.length
    ? gambar[Math.floor(now / 1000 / d.durasiGambar) % gambar.length]
    : null;

  const kursTampil = MATA_UANG.slice(
    (Math.floor(now / 1000 / d.durasi) % Math.ceil(MATA_UANG.length / 5)) * 5,
    (Math.floor(now / 1000 / d.durasi) % Math.ceil(MATA_UANG.length / 5)) * 5 +
      5,
  );
  const nKurs =
    Math.floor(now / 1000 / d.durasi) % Math.ceil(MATA_UANG.length / 5);
  const halamanKurs = Math.ceil(MATA_UANG.length / 5);

  const slug = q.get("unit") || units[0]?.slug || "";

  const tipe =
    q.get("tipe") ?? (/^(kc|kcp|kk)-/.test(slug) ? "retail" : "micro");
  const srcVideo = d.videos?.[tipe] || `/promo-${tipe}.mp4`;

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#00387a]">
      <div
        className="absolute left-1/2 top-1/2 flex h-[1920px] w-[1080px] flex-col bg-gradient-to-br from-white via-sky-50 to-sky-200 text-[#00387a]"
        style={{
          transform: `translate(-50%,-50%) rotate(${+rot || 0}deg) scale(${scale})`,
        }}
      >
        <header className="flex h-32 items-center gap-8 bg-[#00529c] px-10 text-white">
          <img
            src="/logo.png"
            alt="BRI"
            className="h-20 text-6xl font-black italic"
          />
          <div className="flex-1 border-l-2 border-white/60 pl-8 text-2xl font-semibold">
            PT. BANK RAKYAT INDONESIA (PERSERO) Tbk.
            <div className="mt-1 uppercase">{unit}</div>
          </div>
          <div className="text-right tabular-nums">
            <div className="text-2xl uppercase">
              {now.toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </div>
            <div className="text-5xl font-bold">
              {now.toLocaleTimeString("en-GB")}
            </div>
          </div>
        </header>

        <section className="flex min-h-0 flex-1 flex-col px-10 pt-8">
          <h1 className="text-center text-6xl font-extrabold uppercase">
            Suku Bunga {slide.nama}
          </h1>
          <div className="mt-4 flex justify-center gap-3">
            {d.slides.map((x, n) => (
              <span
                key={n}
                className={`h-2 rounded-full ${n === i ? "w-24 bg-[#00529c]" : "w-8 bg-sky-300"}`}
              />
            ))}
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center py-4">
            <img
              key={slide.nama}
              src={`/logo/${slide.nama.toLowerCase().replace(/\s+/g, "")}.png`}
              alt={slide.nama}
              className="max-h-full max-w-[40%] object-contain"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          </div>
          <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-lg">
            <div className="flex justify-between bg-[#00529c] px-10 py-5 text-4xl font-bold text-white">
              <span>
                {slide.nama === "Deposito"
                  ? "Jangka Waktu / Nominal"
                  : "Saldo Rupiah"}
              </span>
              <span>Suku Bunga %p.a</span>
            </div>
            {slide.rows.map(([label, rate], n) => (
              <div
                key={n}
                className="flex items-center justify-between border-b border-sky-100 px-10 py-3 text-4xl font-bold"
              >
                <span>{label}</span>
                <span className="w-72 rounded-2xl bg-[#00529c] py-2 pr-6 text-right text-5xl text-white tabular-nums">
                  {rate} %
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="flex h-[520px] gap-6 px-10 py-6">
          {/* Kolom kiri */}
          <div className="flex flex-[2] items-center justify-center overflow-hidden rounded-3xl bg-white shadow-lg">
            <video
              key={srcVideo}
              src={srcVideo}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-fill"
            />
          </div>

          {/* Kolom kanan */}
          <div className="grid flex-1 grid-rows-[1fr_2fr] gap-4">
            {/* Bagian atas 1/3 */}
            <div className="flex-col text-center items-center justify-center rounded-3xl bg-[#00529c] text-white ">
              <div className="text-4xl font-bold mt-4">BI RATE</div>
              <div className="text-7xl font-black">{d.biRate}%</div>
            </div>

            {/* Bagian bawah 2/3 */}
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-3xl bg-white shadow-lg">
              {g ? (
                <img
                  key={g}
                  src={g}
                  alt="Promo"
                  className="h-full w-full object-fit"
                />
              ) : (
                <p className="px-6 text-center text-3xl font-bold">
                  Unggah gambar promo di halaman admin
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="mx-10 mb-2 rounded-3xl bg-[#00529c] p-3 text-white">
          <div className="grid grid-cols-[1fr_repeat(5,1.5fr)] text-center">
            <div className="grid grid-rows-[5rem_4rem_4rem] items-center text-3xl font-bold">
              <span />
              <span>JUAL</span>
              <span>BELI</span>
            </div>
            {kursTampil.map(({ kode, bendera }) => {
              const [jual, beli] = d.kurs?.[kode] ?? ["-", "-"];
              return (
                <div
                  key={kode}
                  className="grid grid-rows-[5rem_4rem_4rem] items-center border-l border-white/30 text-3xl font-semibold tabular-nums"
                >
                  <span className="flex items-center justify-center gap-2 font-bold">
                    <img
                      src={`https://flagcdn.com/w80/${bendera}.png`}
                      alt=""
                      className="h-8 w-12 rounded-sm object-cover"
                    />
                    {kode}
                  </span>
                  <span className="text-white font-bold">{jual}</span>
                  <span className="text-white font-bold">{beli}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex justify-center gap-2">
            {Array.from({ length: halamanKurs }, (_, n) => (
              <span
                key={n}
                className={`h-2 rounded-full ${n === nKurs ? "w-12 bg-white" : "w-4 bg-white/40"}`}
              />
            ))}
          </div>
        </section>
        <div className="pb-4 text-center text-2xl font-bold">
          {d.kursUpdate && `Last Update: ${d.kursUpdate}`}
        </div>
        <footer className="overflow-hidden whitespace-nowrap bg-[#00529c] py-6 text-5xl font-bold italic uppercase text-white">
          <div className="inline-block animate-[jalan_20s_linear_infinite] pl-[1080px]">
            {(d.berjalan || "").replaceAll("{unit}", unit)}
          </div>
          <style>{`@keyframes jalan{to{transform:translateX(-100%)}}`}</style>
        </footer>
      </div>
    </div>
  );
}
