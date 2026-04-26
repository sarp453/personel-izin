# Personel İzin Yönetimi

Node.js, Express ve SQLite ile hazırlanmış basit bir izin talep uygulaması.

## Kurulum

```bash
npm install
npm start
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

Örnek verileri yeniden oluşturmak için:

```bash
npm run seed
```

Kod sözdizimi kontrolü için:

```bash
npm run check
```

## API

- `POST /izin-talep`: Yeni izin talebi oluşturur.
- `GET /izinler`: Tüm izin taleplerini listeler.
- `PUT /izin-durum/:id`: Talebi `Onaylandı` veya `Reddedildi` durumuna günceller.

## Klasör Yapısı

- `backend/`: Express API ve SQLite bağlantısı.
- `public/`: Personel ve yönetici arayüzü.
- `scripts/`: Örnek veri üretimi gibi yardımcı scriptler.
- `data/`: SQLite veritabanı dosyası.

SQLite dosyası ilk çalıştırmada `data/izinler.db` altında oluşturulur.

## Değerlendirme Notları

- Frontend ve backend dosyaları ayrı klasörlerde tutulur.
- Eksik veya hatalı form verileri API tarafında `400 Bad Request` ile döner.
- Arayüzde tarih aralığı kontrol edilir; başlangıç tarihi bitiş tarihinden sonra olamaz.
- Yönetici ekranında arama, durum filtresi ve anlık onay/ret güncellemesi bulunur.
