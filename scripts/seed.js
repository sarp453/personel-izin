const path = require("path");
const fs = require("fs");
const sqlite3 = require("sqlite3");
const { open } = require("sqlite");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_PATH = path.join(DATA_DIR, "izinler.db");

const sampleRequests = [
  ["Ayşe Demir", "Yıllık İzin", "2026-05-06", "2026-05-10", "Aile ziyareti için yıllık izin talebi.", "Onaylandı"],
  ["Mehmet Kaya", "Sağlık İzni", "2026-05-13", "2026-05-14", "Kontrol randevusu nedeniyle izin talebi.", "Onaylandı"],
  ["Zeynep Arslan", "Mazeret", "2026-05-20", "2026-05-20", "Resmi işlem için yarım gün izin talebi.", "Reddedildi"],
  ["Burak Yılmaz", "Yıllık İzin", "2026-06-03", "2026-06-07", "Planlı yaz izni.", "Reddedildi"],
  ["Elif Şahin", "Sağlık İzni", "2026-04-28", "2026-04-29", "Tedavi süreci için izin talebi.", "Onaylandı"],
  ["Deniz Aydın", "Yıllık İzin", "2026-07-06", "2026-07-10", "Yaz dönemi planlı izin talebi.", "Beklemede"],
  ["Cemre Koç", "Mazeret", "2026-05-04", "2026-05-04", "Ailevi bir konu nedeniyle izin talebi.", "Onaylandı"],
  ["Mert Özkan", "Sağlık İzni", "2026-05-18", "2026-05-19", "Doktor kontrolü ve dinlenme için izin talebi.", "Beklemede"],
  ["Selin Ergin", "Yıllık İzin", "2026-08-12", "2026-08-16", "Önceden planlanan yıllık izin.", "Reddedildi"],
  ["Kerem Aksoy", "Mazeret", "2026-06-22", "2026-06-23", "Şehir dışı resmi işlem nedeniyle izin talebi.", "Beklemede"],
  ["Nehir Çelik", "Sağlık İzni", "2026-04-30", "2026-05-02", "Tedavi süreci için sağlık izni talebi.", "Onaylandı"],
  ["Ulaş Sarp Kaya", "Sağlık İzni", "2026-04-27", "2026-04-29", "Çok hastalandım bu yüzden izin kullanmak istiyorum.", "Beklemede"],
];

async function seed() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const db = await open({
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

  await db.exec("DELETE FROM izinler");
  await db.exec("DELETE FROM sqlite_sequence WHERE name = 'izinler'");

  const statement = await db.prepare(`
    INSERT INTO izinler
      (ad_soyad, izin_turu, baslangic_tarihi, bitis_tarihi, aciklama, durum)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const request of sampleRequests) {
    await statement.run(request);
  }

  await statement.finalize();
  await db.close();

  console.log(`${sampleRequests.length} örnek izin talebi eklendi.`);
}

seed().catch((error) => {
  console.error("Örnek veri eklenemedi:", error);
  process.exit(1);
});
