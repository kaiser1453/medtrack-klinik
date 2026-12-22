# MedTrack Poliklinik — Proje Teknik Özeti

Bu dosya, **Web Tasarım ve Programlama** dersi final projesi olan **MedTrack Poliklinik (Klinik Randevu ve Hasta Takip Sistemi)** uygulamasının tüm mimarisini, sayfalarını, veritabanı yapısını ve teslim kurallarını özetler.

---

## 1. Genel Bilgiler ve Bağlantılar
* **Proje Adı:** MedTrack Poliklinik — Randevu ve Hasta Takip Sistemi
* **Canlı Site Linki (Render):** `https://medtrack-klinik.onrender.com`
* **GitHub Deposu:** `https://github.com/kaiser1453/medtrack-klinik`
* **Demo Giriş Bilgileri:** `dr.ayse@medtrack.local` / `Klinik2026!`
* **Kullanılan Teknolojiler:** HTML5, CSS3, JavaScript (ES6+), Bootstrap 5 (CDN), Node.js (`v22.14.0`+), Express (`4.21.2`), SQLite (Node yerleşik `node:sqlite`), `bcryptjs`
* **Yasak / Kullanılmayan Teknolojiler:** TypeScript, React, Vue, Tailwind, PHP vb. kesinlikle kullanılmamıştır.

---

## 2. Proje Klasör Düzeni

```text
medtrack-klinik/
├── server.js                    # Express sunucu giriş noktası, statik dosyalar ve API yönlendirmeleri
├── package.json                 # Bağımlılıklar (express, bcryptjs) ve Node >=22.13.0 ayarı
├── .node-version                # Render Node sürümü sabitlemesi (22.14.0)
├── README.md                    # Kurulum ve yayınlama notları
├── src/
│   ├── config/constants.js      # Poliklinikler, kan grupları, randevu durumları ve token sabitleri
│   ├── database/
│   │   ├── schema.sql           # 6 tablolu SQLite veritabanı şeması
│   │   └── db.js                # node:sqlite bağlantısı, transaction yardımcısı ve otomatik örnek veri (seed)
│   ├── middleware/
│   │   ├── authMiddleware.js    # HMAC-SHA256 token oluşturma, requireAuth ve requireRole kontrolü
│   │   └── errorHandler.js      # AppError sınıfı, 404 ve merkezi hata yakalayıcı
│   ├── utils/
│   │   ├── date.js              # Europe/Istanbul saat dilimine göre tarih üretici (localDate)
│   │   └── validators.js        # Sunucu tarafı doğrulamalar (TC kimlik, telefon, tarih, saat, e-posta)
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   ├── patientController.js
│   │   ├── appointmentController.js
│   │   ├── noteController.js
│   │   └── feedbackController.js
│   └── routes/
│       ├── authRoutes.js
│       ├── doctorRoutes.js
│       ├── patientRoutes.js
│       ├── appointmentRoutes.js
│       ├── noteRoutes.js
│       └── feedbackRoutes.js
└── public/
    ├── index.html               # 1. Ana Sayfa & Hızlı Randevu Sorgulama Formu
    ├── login.html               # 2. Personel Girişi & Kayıt Formu
    ├── patients.html            # 3. Hasta Kayıt, Arama ve Güncelleme Formu
    ├── doctors.html             # 4. Doktor & Poliklinik Yönetim Formu
    ├── appointments.html        # 5. Çakışma Kontrollü Randevu Oluşturma Formu
    ├── medical-notes.html       # 6. Muayene, Tanı ve Reçete Notu Formu
    ├── contact-feedback.html    # 7. İletişim, Harita (iframe) ve Hasta Görüş Formu
    ├── css/
    │   └── main.css             # Sade Bootstrap 5 yardımcı stilleri
    └── js/
        ├── api/apiClient.js     # Merkezi fetch() istemcisi ve oturum yönetimi
        ├── utils/validators.js  # İstemci tarafı form doğrulama ve XSS koruması (escapeHtml)
        ├── components/          # Tekrar kullanılabilir bileşenler
        │   ├── navbar.js        # Dinamik üst navigasyon menüsü
        │   ├── footer.js        # Ortak alt bilgi
        │   ├── toast.js         # Bootstrap Toast bildirim bileşeni
        │   ├── confirmModal.js  # Silme onay modalı
        │   ├── statCard.js      # Özet sayı kutusu
        │   └── statusBadge.js   # Randevu/mesaj durum rozeti
        └── pages/               # Sayfa bazlı JS modülleri (home.js, login.js, vb.)
```

---

## 3. Veritabanı Tabloları (`src/database/schema.sql`)

1. **`users`**: `id, full_name, email, password_hash, role, title, created_at`
2. **`doctors`**: `id, full_name, department, room_number, phone, working_hours, is_active, created_at`
3. **`patients`**: `id, full_name, identity_no (UNIQUE), phone, birth_date, blood_type, chronic_notes, created_at`
4. **`appointments`**: `id, patient_id (FK), doctor_id (FK), appointment_date, appointment_time, complaint, status, created_at`
5. **`medical_notes`**: `id, appointment_id (FK), diagnosis, prescription, doctor_notes, recorded_by, created_at`
6. **`feedbacks`**: `id, sender_name, sender_email, subject, rating (1-5), message, status, created_at`

*Not:* Sunucu her açıldığında `initializeDatabase()` çalışır; tablolar boşsa örnek 2 kullanıcı, 5 doktor, 5 hasta, 5 randevu, 2 muayene notu ve 2 geri bildirim otomatik eklenir.

---

## 4. Sayfalar ve Özellikler (7 Ayrı Form Sayfası)

1. **Ana Sayfa (`index.html` / `home.js`)**: Üstte 4 özet sayı kutusu (`statCard.js`), altında tarih/poliklinik/durum/anahtar kelimeye göre randevu arama formu, kenarlıklı randevu tablosu ve aktif doktorlar tablosu.
2. **Personel Girişi & Kayıt (`login.html` / `login.js`)**: Sekmeli giriş ve yeni personel kayıt formu. Şifreler `bcryptjs` ile hashlenir, oturum HMAC-SHA256 token ile yönetilir. Tek tıkla demo doldurma butonu vardır.
3. **Hastalar (`patients.html` / `patients.js`)**: TC Kimlik No (11 hane, 0 ile başlamaz), telefon (10-11 hane), doğum tarihi, kan grubu ve kronik not ile hasta ekleme, arama, düzenleme ve silme. Aynı TC'ye `409 Conflict` döner.
4. **Doktorlar (`doctors.html` / `doctors.js`)**: Branş, oda no, çalışma saati, telefon ve aktif/pasif durumu yönetimi. Pasif doktorlara yeni randevu açılamaz.
5. **Randevular (`appointments.html` / `appointments.js`)**: Hasta ve aktif doktor seçerek randevu alma, durum güncelleme (`Bekliyor`, `Tamamlandı`, `İptal`), silme. Geçmiş tarih engeli ve aynı doktora aynı tarih-saatte çift randevuya karşı `409 Conflict` çakışma kontrolü içerir.
6. **Muayene Notları (`medical-notes.html` / `medicalNotes.js`)**: Randevulara tanı, reçete ve doktor notu ekleme. Not kaydedildiğinde veritabanı transaction'ı içinde randevu durumu otomatik `Tamamlandı` olur.
7. **İletişim & Görüş (`contact-feedback.html` / `contactFeedback.js`)**: 1-5 puanlı memnuniyet/iletişim formu, OpenStreetMap `iframe` harita çerçevesi ve gelen mesajları `İncelendi` yapma / silme listesi.

---

## 5. Hata Kontrolü ve Güvenlik Detayları
* **Yetkilendirme ve Rol Kontrolü:** Kişisel hasta verileri, randevular, muayene notları, doktor ekleme/silme işlemleri ve geri bildirim yönetimi sunucu tarafında `requireAuth` ile korunur; kayıt formundan `admin` rolü seçilemez (`REGISTERABLE_ROLES = ['doktor', 'personel']`) ve personel listesi (`/api/auth/users`) yalnızca `admin` rolüne (`requireRole('admin')`) açıktır. Herkese açık olanlar yalnızca özet sayılar (`/api/appointments/stats`), doktor listesi (`GET /api/doctors`) ve iletişim formu gönderimidir (`POST /api/feedbacks`).
* **İstemci Tarafı:** Bootstrap `is-invalid` / `invalid-feedback` sınıfları ile alan bazlı anlık hata gösterimi + `escapeHtml()` ile XSS koruması + oturumsuz erişimde temiz giriş yönlendirmesi (`enforcePageAuth`).
* **Sunucu Tarafı:** Tüm controller'larda `validators.js` doğrulaması, geçersiz ID için `400`, yetkisiz/oturumsuz istekler için `401`/`403`, bulunamayan kayıt için `404`, çift TC veya iptalden geri alınan randevular dahil saat çakışması için `409 Conflict`, merkezi `errorHandler.js` üzerinden standart JSON hata yanıtları.
* **Saat Dilimi ve Geliştirme Notu:** Türkiye saatinde gece 00:00–03:00 arası UTC kaymasını önlemek için `src/utils/date.js` (`Europe/Istanbul`) kullanılmıştır. Başlangıçta `better-sqlite3` paketi Windows'ta C++ derleyicisi gerektirdiği için Node.js 22+ yerleşik `node:sqlite` modülüne geçilmiştir.

---

## 6. Final Dokümanı Zorunlu Kuralları (Hatırlatma)
* Maksimum **6 sayfa** (arkalı önlü).
* Öğrenci adı, soyadı, numarası, bölümü yazılacak.
* Canlı site linki (`https://medtrack-klinik.onrender.com`) isim ve soy isimden sonra **kalın puntoyla** yazılacak.
* Video linki sayfa tanıtımlarından **önce** eklenecek ve `buketisler@topkapi.edu.tr` adresine erişim yetkisi verilecek.
* Her sayfanın görseli ve ilgili kod parçası düzenli paylaşılacak.
* Teslim hem **ALMS** üzerinden hem de duyurulan günde **elden** yapılacak (ALMS'ye video dosyası değil sadece link konulacak).
