import { chromium } from "playwright";

const { SUPABASE_URL, SUPABASE_ANON_KEY, KURS_SECRET } = process.env;
const HALAMAN = "https://bri.co.id/web/guest/kurs-detail";
const TARGET = ["USD","GBP","JPY","SGD","EUR","AUD","CNY","HKD","PHP","SAR","NZD","KRW","MYR","SEK","CHF"];
const MIN_DATA = 10;

const browser = await chromium.launch();
const page = await browser.newPage({ locale: "id-ID" });

try {
  await page.goto(HALAMAN, { waitUntil: "networkidle", timeout: 60000 });
  // Pastikan tab TT COUNTER aktif (sesuaikan teksnya jika berbeda)
  await page.getByText("TT COUNTER").first().click().catch(() => {});
  await page.waitForSelector("div.border-b", { timeout: 30000 });

  const baca = () =>
    page.evaluate((target) => {
      const hasil = [];
      document.querySelectorAll("div.border-b").forEach((row) => {
        const c = [...row.children];
        if (c.length !== 3) return;
        const kode = c[0].innerText.trim().toUpperCase();
        if (target.includes(kode))
          hasil.push({ kode, beli: c[1].innerText.trim(), jual: c[2].innerText.trim() });
      });
      return hasil;
    }, TARGET);
  const tanda = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("div.border-b")].map((e) => e.innerText).join("|"),
    );

  const kurs = {};
  for (let hal = 1; hal <= 20; hal++) {
    (await baca()).forEach((r) => (kurs[r.kode] = [r.jual, r.beli])); // [jual, beli]

    const next = page
      .locator("button:not([disabled]):not(.disabled), a:not(.disabled), [role=button]:not([aria-disabled=true])")
      .filter({ hasText: /^\s*(next|›|»)\s*$/i })
      .first();
    if (!(await next.count())) break;

    const sebelum = await tanda();
    await next.click();
    const berubah = await page
      .waitForFunction(
        (s) => [...document.querySelectorAll("div.border-b")].map((e) => e.innerText).join("|") !== s,
        sebelum,
        { timeout: 8000 },
      )
      .then(() => true)
      .catch(() => false);
    if (!berubah) break;
  }

  const n = Object.keys(kurs).length;
  console.log(`Terbaca ${n} mata uang:`, Object.keys(kurs).join(", "));
  if (n < MIN_DATA) throw new Error(`Hanya ${n} mata uang terbaca, tidak dikirim`);

  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/update_kurs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify({
      p_secret: KURS_SECRET,
      p_kurs: kurs,
      p_waktu: new Date().toLocaleString("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Jakarta",
      }),
    }),
  });
  if (!res.ok) throw new Error("Supabase menolak: " + (await res.text()));
  console.log("Terkirim ke Supabase");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1; // supaya GitHub menandai gagal dan mengirim email
} finally {
  await browser.close();
}