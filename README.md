# MedTrack — Klinik Randevu ve Hasta Takip Sistemi

Web Tasarım ve Programlama dersi final projesi için **HTML5, CSS3, JavaScript (ES6+), Bootstrap 5, Node.js (Express) ve yerleşik SQLite (`node:sqlite`)** kullanılarak geliştirilmiş tam yığın (full-stack) web uygulamasıdır. (Node.js `>=22.13.0` gerektirir; harici C++ derleme aracı gerektirmez.)

## 1. Proje Düzeni

```text
medtrack-klinik/
├── server.js                    # Express sunucu giriş noktası
├── package.json                 # Bağımlılıklar ve çalıştırma komutları
├── src/
│   ├── config/constants.js      # Poliklinik, kan grubu ve durum sabitleri
│   ├── database/
│   │   ├── schema.sql           # SQLite tablo tanımları
│   │   └── db.js                # SQLite bağlantısı ve otomatik örnek veri (seed)
│   ├── middleware/
│   │   ├── authMiddleware.js    # HMAC token doğrulama ve rol kontrolü
│   │   └── errorHandler.js      # Merkezi hata yakalayıcı
│   ├── controllers/             # İş mantığı ve sunucu doğrulamaları
│   ├── routes/                  # REST API yönlendirmeleri
│   └── utils/
│       ├── date.js              # Türkiye saat dilimi (Europe/Istanbul) tarih yardımcısı
│       └── validators.js        # Sunucu tarafı ortak doğrulama fonksiyonları
└── public/
    ├── index.html               # 1. Genel Bakış ve Randevu Sorgulama Formu
    ├── login.html               # 2. Personel Giriş ve Kayıt Formu
    ├── patients.html            # 3. Hasta Kayıt, Arama ve Düzenleme Formu
    ├── doctors.html             # 4. Doktor & Poliklinik Yönetim Formu
    ├── appointments.html        # 5. Çakışma Kontrollü Randevu Formu
    ├── medical-notes.html       # 6. Muayene, Tanı ve Reçete Notu Formu
    ├── contact-feedback.html    # 7. İletişim, Harita Çerçevesi ve Görüş Formu
    ├── css/
    │   └── main.css             # Sade Bootstrap 5 yardımcı stilleri
    └── js/
        ├── api/apiClient.js     # Merkezi fetch() istemcisi
        ├── components/          # Tekrar kullanılabilir UI bileşenleri
        ├── utils/validators.js  # İstemci tarafı form doğrulamaları
        └── pages/               # Sayfa bazlı modüler JS dosyaları
```

## 2. Yerelde Çalıştırma

```bash
npm install
npm start
```

Tarayıcıdan `http://localhost:3000` adresini açın. İlk çalıştırmada `data/medtrack.db` veritabanı ve örnek veriler otomatik olarak oluşturulur.

* **Demo Giriş E-posta:** `dr.ayse@medtrack.local`
* **Demo Giriş Şifre:** `Klinik2026!`

## 3. Ücretsiz Platformda Yayına Alma (Render / Railway)

* **Build Command:** `npm install`
* **Start Command:** `npm start`
* **Not:** Sunucu açılışında `initializeDatabase()` otomatik çalışır; veritabanı boşsa örnek doktor, hasta, randevu ve muayene notlarını yükler. Kalıcı veri saklamak için **Railway Free Plan + Volume** (`/app/data` yoluna `DB_DIR=/app/data` ortam değişkeni ile) veya kredi kartsız test yayını için **Render Web Service** kullanabilirsiniz.
