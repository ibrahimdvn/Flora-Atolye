<p align="center">
  <img src="docs/brand-banner.svg" alt="Flora Atölye marka görseli" width="100%">
</p>

<p align="center">
  <a href="https://github.com/ibrahimdvn/Flora-At-lye/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/ibrahimdvn/Flora-At-lye/ci.yml?branch=main&label=CI&style=flat-square&color=254635" alt="CI durumu"></a>
  <img src="https://img.shields.io/badge/Next.js-16-254635?style=flat-square" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-Strict-526650?style=flat-square" alt="TypeScript">
  <img src="https://img.shields.io/badge/SQLite-Persistent-73866f?style=flat-square" alt="SQLite">
  <img src="https://img.shields.io/badge/Playwright-Tested-526650?style=flat-square" alt="Playwright">
</p>

<p align="center">
  <a href="#özellikler">Özellikler</a> ·
  <a href="#ekranlar">Ekranlar</a> ·
  <a href="#hızlı-başlangıç">Hızlı başlangıç</a> ·
  <a href="#mimari">Mimari</a> ·
  <a href="#güvenlik">Güvenlik</a>
</p>

Flora Atölye, İstanbul merkezli kurgusal bir butik çiçek ve hediye işletmesi için geliştirilmiş uçtan uca sipariş uygulamasıdır. Müşteri vitrini, teslimat planlama ve işletme operasyonları ortak bir katalog ve kalıcı veritabanı üzerinde çalışır.

## Özellikler

| Müşteri vitrini | İşletme paneli |
| --- | --- |
| 20 ürün ve dört kategori | Ürün ve görsel ekleme |
| Sepet ve canlı not kartı önizlemesi | Stok ve yayın durumu yönetimi |
| Teslimat günü ve saat kapasitesi | Sipariş arama ve durum filtreleri |
| Kopyalanabilir takip kodu | Sipariş silme ve isteğe bağlı stok iadesi |
| Sipariş aşamalarını takip | Ödeme kaydı ve SMS gönderim durumu |

Sipariş aşamaları **Alındı → Hazırlanıyor → Kuryede → Teslim Edildi** sırasını izler. Stok ve teslimat kapasitesi sipariş oluşturulurken sunucuda kontrol edilir.

## Ekranlar

### Müşteri vitrini

![Flora Atölye vitrin ekranı](docs/storefront.png)

### Ürün ve stok yönetimi

![Flora Atölye ürün envanteri](docs/inventory.png)

## Hızlı başlangıç

Node.js **22.13 veya üzeri** ve npm gereklidir.

```bash
npm ci
npm run dev
```

| Adres | Açıklama |
| --- | --- |
| [localhost:3000](http://localhost:3000) | Müşteri vitrini |
| [localhost:3000/admin](http://localhost:3000/admin) | İşletme paneli |
| [localhost:3000/takip](http://localhost:3000/takip) | Sipariş takibi |

Geliştirme ortamındaki demo parolası `flora-demo-2026` değeridir. İlk çalıştırmada katalog `data/flora.sqlite` dosyasına eklenir.

## Yapılandırma

`.env.example` dosyasını `.env.local` olarak kopyalayın.

| Değişken | Açıklama |
| --- | --- |
| `ADMIN_PASSWORD` | Üretim yönetici parolası |
| `SESSION_SECRET` | En az 32 karakterlik rastgele oturum anahtarı |
| `DATABASE_PATH` | SQLite dosyası, varsayılan `./data/flora.sqlite` |
| `MEDIA_DIRECTORY` | Yüklenen görseller, varsayılan `./data/uploads` |
| `COOKIE_SECURE` | HTTPS ortamında `true` |
| `NETGSM_API_KEY` | Netgsm API anahtarı |
| `NETGSM_SENDER` | Onaylı SMS gönderici başlığı |

Ödeme teslimatta alınır. Yönetici sipariş detayında ödemeyi kaydettiğinde Netgsm üzerinden alıcıya takip kodu gönderilir. SMS için yetkili bir hesap gerekir. Gönderim sonucu panelde görüntülenir. Sağlayıcı kabulü teslimat garantisi vermez.

## Mimari

```mermaid
flowchart LR
  V[Müşteri vitrini] --> A[Next.js API]
  P[İşletme paneli] --> A
  A --> S[Sipariş ve stok kuralları]
  S --> D[(SQLite)]
  A --> N[Netgsm SMS]
```

| Teknoloji | Kullanım |
| --- | --- |
| Next.js App Router | Sunucu sayfaları ve API uçları |
| TypeScript | Ortak alan tipleri |
| SQLite | Kalıcı sipariş, stok ve ödeme kayıtları |
| Zod | Sunucu tarafı doğrulama |
| Sharp | Yüklenen görselleri WebP biçimine dönüştürme |
| Playwright | Tarayıcı akış testleri |

```text
src/app/          Sayfalar ve API
src/components/   Vitrin ve işletme arayüzleri
src/lib/          Veri, oturum, görsel ve SMS işlemleri
public/           Yerel görseller ve yazı tipleri
tests/            İş kuralı testleri
e2e/              Tarayıcı testleri
docs/             Ekran görüntüleri ve görsel kaynakları
```

## Kalite kontrolleri

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

GitHub Actions bu kontrolleri push ve pull request işlemlerinde çalıştırır. E2E testleri ayrı bir SQLite dosyası kullanır.

## Güvenlik

Üretimde HTTPS, güçlü oturum anahtarları, erişim kontrollü kalıcı disk ve düzenli yedekleme yapılandırın. Yönetici uçları imzalı HttpOnly oturum çereziyle korunur. Müşteri iletişim bilgileri halka açık takip yanıtlarına dahil edilmez.

Bu uygulama tek sunuculu dağıtım için tasarlanmıştır. Çok sunuculu dağıtımda merkezi veritabanı ve paylaşılan hız sınırlama gerekir. Gerçek müşteri verileri için saklama ve silme süreçlerini belirleyin. Ayrıntılar [SECURITY.md](SECURITY.md) dosyasındadır.

## Tasarım ve kaynaklar

Editoryal tipografi, kırık beyaz zemin ve orman yeşili vurgu butik marka kimliğini oluşturur. [Saleor Storefront](https://github.com/saleor/storefront), [Medusa](https://github.com/medusajs/medusa) ve [shadcn-admin](https://github.com/satnaing/shadcn-admin) yaklaşımından ilham alınmıştır.

Fotoğraf kaynakları ve lisans bağlantıları [docs/ASSETS.md](docs/ASSETS.md) dosyasındadır. Yazı tipi lisansları [public/fonts/licenses](public/fonts/licenses) altında bulunur.
