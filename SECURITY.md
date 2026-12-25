# Güvenlik

Güvenlik sorunlarını herkese açık bir issue içinde paylaşmayın. Depoda özel güvenlik bildirimi etkinse GitHub Security bölümünden bildirin.

## Dağıtım kontrol listesi

- Üretimde güçlü bir `ADMIN_PASSWORD` ve rastgele, en az 32 karakterlik `SESSION_SECRET` tanımlayın.
- HTTPS kullanın ve `COOKIE_SECURE=true` ayarlayın.
- Netgsm anahtarlarını ortam değişkenlerinde saklayın. Anahtarları kaynak koda eklemeyin.
- SQLite ve yüklenen görseller için erişim kontrollü kalıcı disk ve yedekleme sağlayın.
- Müşteri verileri için saklama, silme ve erişim süreçlerini belirleyin.
- Geliştirme sunucusunu internete açık üretim sunucusu olarak kullanmayın.

Yerel geliştirme parolası yalnızca geliştirme ortamında geçerlidir. Üretimde parola ve oturum anahtarı zorunludur.
