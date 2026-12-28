import { createClient } from "@supabase/supabase-js";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = import.meta.env;
export const sb = url && key ? createClient(url, key) : null; // null = mode demo (data hanya di browser ini)
import { MATA_UANG } from "./kurs";

const rows = (s) => s.split(";").map((r) => r.split("|"));
export const DEFAULT = {
  gambar: [],
  videos: { micro: "", retail: "" },
  durasiGambar: 5,
  slides: [
    {
      nama: "Simpedes",
      rows: rows(
        "< 1 Jt|0,00;1 Jt s.d < 50 Jt|0,00;50 Jt s.d < 500 Jt|0,10;500 Jt s.d < 1 M|0,60;> 1 M|0,70",
      ),
    },
    { nama: "BritAma", rows: rows("Isi saldo|0,00") },
    { nama: "Deposito", rows: rows("Isi tenor|0,00") },
    { nama: "Giro", rows: rows("Isi saldo|0,00") },
  ],
  kurs: {
    ...Object.fromEntries(MATA_UANG.map((m) => [m.kode, ["0,00", "0,00"]])),
    USD: ["16.213,00", "16.156,00"],
    GBP: ["23.794,24", "21.621,39"],
    JPY: ["114,76", "113,55"],
    SGD: ["14.181,43", "14.043,31"],
    EUR: ["20.121,80", "19.923,59"],
  },
  kursUpdate: "",
  biRate: "4,75",
  durasi: 8,
  video: "",
  berjalan: "Selamat datang di Bank BRI {unit}",
};
const local = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const keep = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

export async function load() {
  if (sb) {
    const [a, u] = await Promise.all([
      sb.from("app_data").select("data").eq("id", "global").maybeSingle(),
      sb.from("units").select("*").order("nama"),
    ]);
    if (!a.error && !u.error) {
      const v = { data: { ...DEFAULT, ...a.data?.data }, units: u.data };
      keep("cache", v);
      return v;
    }
  }
  return local("cache", {
    data: DEFAULT,
    units: [{ slug: "kertonatan", nama: "Unit Kertonatan" }],
  });
}
async function run(q) {
  const { error } = await q;
  if (error) throw error;
}
export async function saveData(data, units) {
  if (sb) await run(sb.from("app_data").upsert({ id: "global", data }));
  keep("cache", { data, units });
}
export async function saveUnit(unit) {
  if (sb) await run(sb.from("units").upsert(unit));
}
export async function removeUnit(slug) {
  if (sb) await run(sb.from("units").delete().eq("slug", slug));
}
export async function unggahMedia(file) {
  if (!sb) throw new Error("Hubungkan Supabase dulu");
  const nama = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${file.name.split(".").pop().toLowerCase()}`;
  const { error } = await sb.storage
    .from("media")
    .upload(nama, file, { cacheControl: "31536000" });
  if (error) throw error;
  return sb.storage.from("media").getPublicUrl(nama).data.publicUrl;
}

export async function bersihkanMedia(dipakai) {
  if (!sb) return;
  const { data } = await sb.storage.from("media").list();
  const sisa = (data ?? [])
    .map((f) => f.name)
    .filter((n) => !dipakai.some((u) => u.endsWith("/" + n)));
  if (sisa.length) await sb.storage.from("media").remove(sisa);
}
