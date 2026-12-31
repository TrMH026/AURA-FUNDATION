# AURA'yı Cloud Run'da kalıcı veriyle yayınlama

Cloud Run, sunucu durduğunda içindeki dosyaları siler. Bu yüzden veritabanı ve yüklenen dosyalar Google Cloud Storage'da özel bir klasörde (bucket) tutulur. Kurulum bir kez yapılır.

## Başlamadan önce

- **Site zaten yayındaysa ve içinde gerçek kayıt varsa durun.** Yeniden yayınlamak o kayıtları siler. Önce kayıtları kurtarın.
- **Faturalandırması açık bir Google Cloud projesi gerekir.** AI Studio'nun ücretsiz "Starter Tier" yayını yetki ayarlarını değiştirmeye izin vermez.
- `main` dalındaki kodu AI Studio'ya alın: **Settings → GitHub → Pull Changes**.

## 1. Servis adını bulun

Uygulama daha önce hiç yayınlanmadıysa AI Studio'dan bir kez yayınlayın. Bu ilk yayına gerçek kayıt girmeyin.

[Cloud Shell](https://shell.cloud.google.com)'i açın ve proje kimliğinizi yazarak çalıştırın:

```bash
gcloud run services list --project PROJE_KIMLIGI
```

Listeden servis adını ve bölgeyi not edin.

## 2. Bucket'ı oluşturun

`deploy/cloud-storage-setup.sh` dosyasını Cloud Shell'e yükleyin (sağ üstteki üç nokta → **Upload**) ve çalıştırın:

```bash
bash cloud-storage-setup.sh PROJE_KIMLIGI BOLGE SERVIS_ADI
```

Betik özel bir bucket açar, eski sürümleri 7 gün saklar ve siteye erişim verir. Sonunda `GCS_BUCKET=...` satırını yazar.

## 3. Şifreleme anahtarını üretin

```bash
openssl rand -hex 32
```

Çıkan değeri bir parola yöneticisine ve ayrı bir yere (örneğin kâğıda) kaydedin. **Kaybolursa bağışçı bilgileri ve yedekler okunamaz.** Kimseye göndermeyin.

## 4. Üç değeri girin ve yayınlayın

AI Studio'da **Settings → Secrets** bölümüne ekleyin:

| Ad | Değer |
|---|---|
| `GCS_BUCKET` | 2. adımda yazılan ad |
| `FIELD_ENCRYPTION_KEY` | 3. adımda ürettiğiniz anahtar |
| `ADMIN_PASSCODE` | İlk yönetici kurulumu için sizin belirlediğiniz uzun bir kod |

Sonra **Publish** deyin. Değerler siteye geçmezse Cloud Run sayfasında servisi açıp **Edit & deploy new revision → Variables & Secrets** bölümüne girin.

Aynı sayfada **Maximum number of instances** değerini **1** yapın. Uygulama tek kopya çalışacak şekilde yazıldı.

## 5. Kontrol edin

1. `/admin` adresinde ilk yöneticiyi oluşturun, 2FA'yı kurun, kurtarma kodlarını saklayın.
2. Panelde kırmızı **"Do not enter real records yet"** uyarısı görünmemeli. Görünüyorsa `GCS_BUCKET` siteye ulaşmamıştır.
3. Deneme amaçlı bir ortak ekleyin ve siteyi yeniden yayınlayın. Ortak hâlâ duruyorsa kurulum tamamdır; deneme kaydını silin.

Site açılmıyorsa Cloud Run → **Logs** bölümüne bakın. "Cloud Storage could not" ile başlayan satır, bucket adının ya da yetkinin yanlış olduğunu gösterir. Bu durumda site bilerek açılmaz, böylece boş bir site gerçek verinin yerine geçmez.

## Eski bir güne dönmek

Son 7 günün sürümleri bucket'ta durur:

```bash
gcloud storage ls --all-versions --long gs://BUCKET/aura.db
gcloud storage cp "gs://BUCKET/aura.db#SURUM_NUMARASI" gs://BUCKET/aura.db
```

Çalışan site en geç bir dakika içinde, trafik yoksa bir sonraki ziyarette, geri dönülen sürümü yükler. Bu sırada girilen kayıtlar kaybolur, bu yüzden sakin bir saatte yapın.

## Haftada bir

`/admin` → **Encrypted Backups** → **Back Up Now** → **Download**. Dosyayı Google dışında saklayın. Google hesabınıza erişiminizi kaybederseniz elinizdeki tek kopya bu olur.

İndirilen bir yedeği yüklemek için projeyi bilgisayarda açın, aynı `FIELD_ENCRYPTION_KEY` ile `npm run restore -- dosya.aurabk` çalıştırın. Ardından `data/aura.db` dosyasını ve `data/uploads` klasörünün içini bucket'a kopyalayın:

```bash
gcloud storage cp data/aura.db gs://BUCKET/aura.db
gcloud storage cp data/uploads/* gs://BUCKET/uploads/
```

## Tek yönetici hem telefonunu hem kurtarma kodlarını kaybederse

Başka bir Super Administrator varsa bunu panelden (kullanıcılar bölümü) yapabilir. Yoksa projeyi bilgisayarda, `GCS_BUCKET` tanımlı olmadan açın ve sakin bir saatte sırayla çalıştırın. Bilgisayardaki `data` klasöründe başka kayıtlar varsa önce klasörü başka yere taşıyın.

```bash
gcloud storage cp gs://BUCKET/aura.db data/aura.db
npm run reset-2fa -- yonetici@eposta
gcloud storage cp data/aura.db gs://BUCKET/aura.db
```

Bitince bilgisayardaki `data` klasörünü silin; içinde kişisel bilgiler vardır.
