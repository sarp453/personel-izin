const express = require("express");
const path = require("path");
const fs = require("fs");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "izinler.db");

const izinTurleri = ["Yıllık İzin", "Sağlık İzni", "Mazeret"];

let db;

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateRequest(body) {
  const adSoyad = String(body.adSoyad || "").trim();
  const izinTuru = String(body.izinTuru || "").trim();
  const baslangicTarihi = String(body.baslangicTarihi || "").trim();
  const bitisTarihi = String(body.bitisTarihi || "").trim();
  const aciklama = String(body.aciklama || "").trim();

  if (!adSoyad) {
    return { error: "Lütfen ad-soyad bilgisini giriniz." };
  }

  if (!izinTuru) {
    return { error: "Lütfen izin türü seçiniz." };
  }

  if (!baslangicTarihi) {
    return { error: "Lütfen başlangıç tarihi seçiniz." };
  }

  if (!bitisTarihi) {
    return { error: "Lütfen bitiş tarihi seçiniz." };
  }

  if (!izinTurleri.includes(izinTuru)) {
    return { error: "Geçersiz izin türü seçildi." };
  }

  if (!isIsoDate(baslangicTarihi) || !isIsoDate(bitisTarihi)) {
    return { error: "Tarihler YYYY-AA-GG formatında olmalıdır." };
  }

  if (baslangicTarihi > bitisTarihi) {
    return { error: "Başlangıç tarihi bitiş tarihinden sonra olamaz." };
  }

  return { value: { adSoyad, izinTuru, baslangicTarihi, bitisTarihi, aciklama } };
}

function mapIzin(row) {
  return {
    id: row.id,
    adSoyad: row.ad_soyad,
    izinTuru: row.izin_turu,
    baslangicTarihi: row.baslangic_tarihi,
    bitisTarihi: row.bitis_tarihi,
    aciklama: row.aciklama,
    durum: row.durum,
    olusturulmaTarihi: row.olusturulma_tarihi,
  };
}

async function initDatabase() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS izinler (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ad_soyad TEXT NOT NULL,
      izin_turu TEXT NOT NULL,
      baslangic_tarihi TEXT NOT NULL,
      bitis_tarihi TEXT NOT NULL,
      aciklama TEXT DEFAULT '',
      durum TEXT NOT NULL DEFAULT 'Beklemede',
      olusturulma_tarihi TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

app.use(express.json());
app.use("/vendor/bootstrap", express.static(path.join(__dirname, "..", "node_modules/bootstrap/dist")));
app.use(express.static(path.join(__dirname, "..", "public")));

app.post("/izin-talep", async (req, res) => {
  const result = validateRequest(req.body || {});

  if (result.error) {
    return res.status(400).json({ message: result.error });
  }

  const { adSoyad, izinTuru, baslangicTarihi, bitisTarihi, aciklama } = result.value;
  const insertResult = await db.run(
    `INSERT INTO izinler
      (ad_soyad, izin_turu, baslangic_tarihi, bitis_tarihi, aciklama)
     VALUES (?, ?, ?, ?, ?)`,
    [adSoyad, izinTuru, baslangicTarihi, bitisTarihi, aciklama]
  );

  const created = await db.get("SELECT * FROM izinler WHERE id = ?", insertResult.lastID);
  return res.status(201).json(mapIzin(created));
});

app.get("/izinler", async (req, res) => {
  const rows = await db.all("SELECT * FROM izinler ORDER BY id DESC");
  return res.json(rows.map(mapIzin));
});

app.put("/izin-durum/:id", async (req, res) => {
  const id = Number(req.params.id);
  const durum = String((req.body || {}).durum || "").trim();

  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ message: "Geçersiz talep id değeri." });
  }

  if (!["Onaylandı", "Reddedildi"].includes(durum)) {
    return res.status(400).json({ message: 'Durum "Onaylandı" veya "Reddedildi" olmalıdır.' });
  }

  const existing = await db.get("SELECT * FROM izinler WHERE id = ?", id);
  if (!existing) {
    return res.status(404).json({ message: "İzin talebi bulunamadı." });
  }

  await db.run("UPDATE izinler SET durum = ? WHERE id = ?", [durum, id]);
  const updated = await db.get("SELECT * FROM izinler WHERE id = ?", id);
  return res.json(mapIzin(updated));
});

app.use((req, res) => {
  res.status(404).json({ message: "Endpoint bulunamadı." });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Sunucuda beklenmeyen bir hata oluştu." });
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Izin sistemi http://localhost:${PORT} adresinde calisiyor.`);
    });
  })
  .catch((error) => {
    console.error("Veritabani baslatilamadi:", error);
    process.exit(1);
  });
