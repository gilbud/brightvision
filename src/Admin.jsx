import { useEffect, useState } from "react";
import {
  sb,
  load,
  saveData,
  saveUnit,
  removeUnit,
  unggahMedia,
  bersihkanMedia,
} from "./db";
import { bacaKurs, MATA_UANG } from "./kurs";

const input =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none transition focus:border-[#00529c] focus:ring-2 focus:ring-[#00529c]/20";
const btn =
  "rounded-lg bg-[#00529c] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#003f78] disabled:opacity-50";
const btnGhost =
  "rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100";
const card = "space-y-4 rounded-2xl border border-slate-200 bg-white p-5";
const toText = (r) => r.map((x) => x.join(" | ")).join("\n");
const TABS = [
  ["kurs", "Kurs"],
  ["bunga", "Suku bunga"],
  ["media", "Media"],
  ["unit", "Unit"],
  ["umum", "Umum"],
];

const Field = ({ label, children }) => (
  <label className="block space-y-1">
    <span className="text-sm text-slate-500">{label}</span>
    {children}
  </label>
);

export default function Admin() {
  const [login, setLogin] = useState(!sb);
  const [s, setS] = useState(null);
  const [teks, setTeks] = useState([]);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState("kurs");

  useEffect(() => {
    sb?.auth.getSession().then(({ data }) => setLogin(!!data.session));
  }, []);
  useEffect(() => {
    if (login)
      load().then((v) => {
        setS(v);
        setTeks(v.data.slides.map((x) => toText(x.rows)));
      });
  }, [login]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 5000);
    return () => clearTimeout(t);
  }, [msg]);

  async function masuk(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await sb.auth.signInWithPassword({
      email: f.get("email"),
      password: f.get("password"),
    });
    error ? setMsg("Email atau password salah") : (setMsg(""), setLogin(true));
  }

  if (!login)
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
        <form onSubmit={masuk} className={`${card} w-full max-w-sm`}>
          <h1 className="text-xl font-semibold text-slate-800">Masuk admin</h1>
          <input
            name="email"
            type="email"
            placeholder="Email"
            className={input}
          />
          <input
            name="password"
            type="password"
            placeholder="Password"
            className={input}
          />
          <button className={`${btn} w-full`}>Masuk</button>
          <p role="status" className="text-sm text-red-600">
            {msg}
          </p>
        </form>
      </main>
    );
  if (!s) return <p className="p-6 text-slate-500">Memuat…</p>;

  const { data: d, units } = s;
  const daftar = Array.isArray(d.gambar) ? d.gambar : [];
  const set = (patch) => setS((l) => ({ ...l, data: { ...l.data, ...patch } }));
  const setUnits = (u) => setS((l) => ({ ...l, units: u }));
  const coba = async (fn, ok) => {
    try {
      await fn();
      setMsg(ok);
    } catch (e) {
      setMsg("Gagal menyimpan: " + e.message);
    }
  };

  const simpan = () =>
    coba(() => {
      const slides = d.slides.map((x, i) => ({
        ...x,
        rows: teks[i]
          .split("\n")
          .filter((l) => l.trim())
          .map((l) => {
            const [a, b = ""] = l.split("|");
            return [a.trim(), b.trim()];
          }),
      }));
      return saveData({ ...d, slides }, units).then(() =>
        bersihkanMedia(
          [...daftar, d.videos?.micro, d.videos?.retail].filter(Boolean),
        ),
      );
    }, "Data tersimpan. Semua TV diperbarui dalam 1 menit.");

  async function unggah(files) {
    setMsg("Mengunggah…");
    try {
      const baru = [];
      for (const f of files) {
        if (f.size > 5 * 1024 * 1024)
          throw new Error(`${f.name} lebih dari 5 MB`);
        baru.push(await unggahMedia(f));
      }
      setS((l) => ({
        ...l,
        data: {
          ...l.data,
          gambar: [
            ...(Array.isArray(l.data.gambar) ? l.data.gambar : []),
            ...baru,
          ],
        },
      }));
      setMsg("Unggahan selesai. Klik Simpan.");
    } catch (e) {
      setMsg("Gagal mengunggah: " + e.message);
    }
  }

  async function unggahVideo(jenis, file) {
    if (!file) return;
    if (file.type !== "video/mp4") return setMsg("Gunakan file MP4");
    if (file.size > 20 * 1024 * 1024) return setMsg("Ukuran maksimal 20 MB");
    setMsg("Mengunggah video…");
    try {
      const url = await unggahMedia(file);
      setS((l) => ({
        ...l,
        data: { ...l.data, videos: { ...l.data.videos, [jenis]: url } },
      }));
      setMsg("Video terunggah. Klik Simpan.");
    } catch (e) {
      setMsg("Gagal mengunggah: " + e.message);
    }
  }

  const geser = (i, k) => {
    const a = [...daftar];
    const j = i + k;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    set({ gambar: a });
  };

  function unggahJson(file) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        const baris = Array.isArray(j) ? j : j.data;
        if (!Array.isArray(baris)) throw new Error("format tidak dikenali");

        const kurs = {};
        baris.forEach((x) => {
          const kode = String(x.mata_uang || "")
            .trim()
            .toUpperCase();
          if (MATA_UANG.some((m) => m.kode === kode) && x.jual && x.beli)
            kurs[kode] = [String(x.jual).trim(), String(x.beli).trim()]; // [jual, beli]
        });

        const n = Object.keys(kurs).length;
        if (!n) throw new Error("tidak ada data kurs yang cocok");

        const waktu = new Date(j.waktu_scraping);
        set({
          kurs: { ...d.kurs, ...kurs },
          kursUpdate: (isNaN(waktu) ? new Date() : waktu).toLocaleString(
            "id-ID",
            {
              dateStyle: "medium",
              timeStyle: "short",
            },
          ),
        });
        setMsg(
          `${n} dari ${MATA_UANG.length} mata uang dibaca dari file. Periksa angkanya, lalu klik Simpan.`,
        );
      } catch (e) {
        setMsg("File tidak valid: " + e.message);
      }
    };
    r.readAsText(file);
  }

  function tempel(t) {
    const k = bacaKurs(t);
    const n = Object.keys(k).length;
    if (n)
      set({
        kurs: { ...d.kurs, ...k },
        kursUpdate: new Date().toLocaleString("id-ID", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      });
    setMsg(
      `${n} dari ${MATA_UANG.length} mata uang terbaca. Periksa angkanya, lalu simpan.`,
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <h1 className="font-semibold">Admin layar informasi</h1>
          <button
            className={btn}
            onClick={() =>
              confirm("Simpan perubahan ke semua TV dan unit?") && simpan()
            }
          >
            Simpan
          </button>
        </div>
        <nav className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4">
          {TABS.map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`border-b-2 px-3 py-2 text-sm whitespace-nowrap ${
                tab === k
                  ? "border-[#00529c] font-semibold text-[#00529c]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {l}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 p-4 pb-24">
        {!sb && (
          <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">
            Mode demo: perubahan hanya tersimpan di browser ini.
          </p>
        )}

        {tab === "kurs" && (
          <section className={card}>
            <Field label="Unggah file JSON hasil scraping (bri-tt-counter.json)">
              <input
                type="file"
                accept=".json,application/json"
                className={input}
                onChange={(e) => {
                  unggahJson(e.target.files[0]);
                  e.target.value = "";
                }}
              />
            </Field>
            <Field label="Tempel isi halaman kurs BRI (Ctrl+A, Ctrl+C, lalu Ctrl+V di sini)">
              <textarea
                className={input}
                rows="3"
                onChange={(e) => tempel(e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-[2rem_3rem_1fr_1fr] items-center gap-2 text-sm">
              <span />
              <span />
              <span className="font-medium text-green-700">Jual</span>
              <span className="font-medium text-red-700">Beli</span>
              {MATA_UANG.map(({ kode, bendera }) => {
                const v = d.kurs?.[kode] ?? ["", ""];
                return [
                  <img
                    key={kode + "f"}
                    src={`https://flagcdn.com/w40/${bendera}.png`}
                    alt=""
                    className="h-5 w-8 rounded-sm"
                  />,
                  <b key={kode + "k"}>{kode}</b>,
                  ...[0, 1].map((i) => (
                    <input
                      key={kode + i}
                      aria-label={`${i ? "Beli" : "Jual"} ${kode}`}
                      className={input}
                      value={v[i]}
                      onChange={(e) =>
                        set({
                          kurs: {
                            ...d.kurs,
                            [kode]: [0, 1].map((j) =>
                              j === i ? e.target.value : v[j],
                            ),
                          },
                        })
                      }
                    />
                  )),
                ];
              })}
            </div>
            {d.kursUpdate && (
              <p className="text-sm text-slate-500">
                Terakhir ditempel: {d.kursUpdate}
              </p>
            )}
          </section>
        )}

        {tab === "bunga" && (
          <section className={card}>
            <p className="text-sm text-slate-500">
              Satu baris: keterangan | bunga
            </p>
            {d.slides.map((x, i) => (
              <Field key={x.nama} label={x.nama}>
                <textarea
                  className={`${input} font-mono text-sm`}
                  rows="6"
                  value={teks[i] ?? ""}
                  onChange={(e) =>
                    setTeks(teks.map((t, j) => (j === i ? e.target.value : t)))
                  }
                />
              </Field>
            ))}
          </section>
        )}

        {tab === "media" && (
          <>
            {[
              ["micro", "Video Kantor Unit (Micro)"],
              ["retail", "Video KK / KCP / KC (Retail)"],
            ].map(([jenis, judul]) => (
              <section key={jenis} className={card}>
                <h2 className="font-semibold">{judul}</h2>
                <video
                  key={d.videos?.[jenis] || jenis}
                  src={d.videos?.[jenis] || `/promo-${jenis}.mp4`}
                  muted
                  controls
                  className="h-48 rounded-xl bg-slate-100"
                />
                <p className="text-sm text-slate-500">
                  {d.videos?.[jenis]
                    ? "Memakai video unggahan."
                    : "Memakai video bawaan."}
                </p>
                <input
                  type="file"
                  accept="video/mp4"
                  className={input}
                  onChange={(e) => {
                    unggahVideo(jenis, e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                {d.videos?.[jenis] && (
                  <button
                    className={btnGhost}
                    onClick={() =>
                      confirm("Kembali ke video bawaan?") &&
                      set({ videos: { ...d.videos, [jenis]: "" } })
                    }
                  >
                    Kembali ke video bawaan
                  </button>
                )}
                <p className="text-sm text-slate-500">MP4, maksimal 20 MB.</p>
              </section>
            ))}

            <section className={card}>
              <Field label="Durasi tiap gambar (detik)">
                <input
                  className={`${input} max-w-32`}
                  value={d.durasiGambar}
                  onChange={(e) =>
                    set({ durasiGambar: Math.max(1, +e.target.value || 1) })
                  }
                />
              </Field>
              <div className="space-y-2">
                {daftar.length === 0 && (
                  <p className="text-sm text-slate-500">Belum ada gambar.</p>
                )}
                {daftar.map((u, i) => (
                  <div
                    key={u}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 p-2"
                  >
                    <img
                      src={u}
                      alt=""
                      className="h-14 w-24 rounded-lg object-cover"
                    />
                    <span className="flex-1 text-sm text-slate-500">
                      Gambar {i + 1}
                    </span>
                    <button
                      className={btnGhost}
                      onClick={() => geser(i, -1)}
                      aria-label="Naik"
                    >
                      ↑
                    </button>
                    <button
                      className={btnGhost}
                      onClick={() => geser(i, 1)}
                      aria-label="Turun"
                    >
                      ↓
                    </button>
                    <button
                      className="px-2 text-sm text-red-600"
                      onClick={() =>
                        confirm("Hapus gambar?") &&
                        set({ gambar: daftar.filter((x) => x !== u) })
                      }
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className={input}
                onChange={(e) => {
                  unggah([...e.target.files]);
                  e.target.value = "";
                }}
              />
              <p className="text-sm text-slate-500">
                JPG, PNG, atau WebP, maksimal 5 MB per gambar.
              </p>
            </section>
          </>
        )}

        {tab === "unit" && (
          <section className={card}>
            {units.map((u, i) => (
              <div key={u.slug} className="flex items-center gap-2">
                <input
                  className={input}
                  value={u.nama}
                  onChange={(e) =>
                    setUnits(
                      units.map((x, j) =>
                        j === i ? { ...x, nama: e.target.value } : x,
                      ),
                    )
                  }
                />
                <button
                  className={btn}
                  onClick={() =>
                    confirm(`Simpan nama unit "${u.nama}"?`) &&
                    coba(
                      () => saveUnit(u).then(() => saveData(d, units)),
                      "Nama unit tersimpan",
                    )
                  }
                >
                  Simpan
                </button>
                <a
                  className={btnGhost}
                  href={`/?unit=${u.slug}`}
                  target="_blank"
                >
                  Buka
                </a>
                <button
                  className="px-2 text-sm text-red-600"
                  onClick={() =>
                    confirm(`Hapus ${u.nama}?`) &&
                    coba(async () => {
                      await removeUnit(u.slug);
                      setUnits(units.filter((x) => x !== u));
                    }, "Unit dihapus")
                  }
                >
                  Hapus
                </button>
              </div>
            ))}
            <button
              className={btnGhost}
              onClick={() => {
                const nama = prompt("Nama unit")?.trim();
                if (!nama) return;
                const slug = nama
                  .toLowerCase()
                  .replace(/^unit\s+/, "")
                  .replace(/[^a-z0-9]+/g, "-");
                if (units.some((u) => u.slug === slug))
                  return setMsg("Unit sudah ada");
                coba(async () => {
                  await saveUnit({ slug, nama });
                  setUnits([...units, { slug, nama }]);
                }, "Unit ditambahkan");
              }}
            >
              + Tambah unit
            </button>
          </section>
        )}

        {tab === "umum" && (
          <section className={card}>
            <Field label="Durasi slide (detik)">
              <input
                className={`${input} max-w-32`}
                value={d.durasi}
                onChange={(e) =>
                  set({ durasi: Math.max(1, +e.target.value || 1) })
                }
              />
            </Field>
            <Field label="Teks berjalan (gunakan {unit} untuk nama kantor)">
              <input
                className={input}
                value={d.berjalan || ""}
                onChange={(e) => set({ berjalan: e.target.value })}
              />
            </Field>
          </section>
        )}
      </main>

      {msg && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2 text-sm text-white shadow-lg"
        >
          {msg}
        </div>
      )}
    </div>
  );
}
