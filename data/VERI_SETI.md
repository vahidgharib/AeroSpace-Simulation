# space_station.json — Veri Seti Dokümantasyonu

Aurora-26 görev kontrol uygulaması için hazır kurgusal veri seti. Gerçek robot, uzay aracı, fizik motoru veya API entegrasyonu gerektirmez. Tüm takımlar aynı başlangıç durumunu kullanır. İlgili bölümleri kullanabilir, yeni alanlar ekleyebilirsiniz; ortak temel görev kurallarını değiştirmeyin.

## Genel Kurallar

- Tarihler ISO 8601 ve UTC (`Z`) formatındadır.
- Başlangıç zamanı `meta.as_of` = 2026-12-24T22:00:00Z. Simülasyon saati = başlangıç + `elapsed_min` dakika. Gerçek bilgisayar saatini kullanmayın.
- Dünya'ya varış son tarihi 25 Aralık 06.00 UTC. Dönüş yolculuğu 120 dakika, en geç ayrılış başlangıçtan 360 dakika sonra.
- Enerji, oksijen ve batarya birimleri kurgusal, soyut simülasyon birimleridir; gerçek fiziksel ölçümler değildir. Süreler dakika, stok miktarları tam sayıdır.
- Kayıtlar sabit `id` ile ilişkilendirilir. Başlangıç verisini değiştirmek yerine çalışma durumunun kopyasını tutun.

## Bölümler

| Alan | Açıklama |
|---|---|
| `meta` | Veri seti adı, sürüm, referans zamanı, dil ve kurgu işareti |
| `mission` | İstasyon, görev kimliği, AI çekirdeği, mürettebat sayısı, zaman sınırları, kapsül durumu, geçen süre ve ayrılış bilgisi |
| `crew` | Dört astronotun kimliği, adı, görevi, güvenlik durumu ve aile mesajı |
| `resources` | Başlangıç enerjisi, oksijen rezervi, iki oksijen tüketim hızı ve ayrılış için asgari rezervler |
| `inventory` | Parça kimliği, adı ve stok miktarı |
| `modules` | Altı istasyon modülünün durumu, sağlık yüzdesi ve sensör ölçümü |
| `bots` | Üç robotun kimliği, adı, bataryası, yetenekleri ve durumu |
| `telemetry` | 36 tarihsel sensör ölçümü; grafik ve teşhis için |
| `event_logs` | Altı geçmiş sistem olayı ve uyarısı |
| `repair_actions` | Dokuz uygulanabilir görev ve maliyetleri |
| `launch_requirements` | Ayrılış için gerekli modüller, tamamlanmış görevler ve mürettebat durumu |
| `nova_messages` | Üç hazır AI önerisi; gerçek AI API'si gerekmez |
| `simulation_rules` | Ortak yürütme kurallarının makine okunabilir özeti |
| `initial_state` | Başlangıçta tamamlanan görevlerin boş listesi ve mürettebatın durumu |

### `modules`

| Alan | Açıklama |
|---|---|
| `id`, `name` | Modül kimliği ve adı |
| `status` | `critical`, `degraded`, `blocked`, `nominal` |
| `health_percent` | Başlangıç sağlık yüzdesi (0–100) |
| `metric`, `reading`, `nominal_reading`, `unit` | Sensör adı, son değer, hedef değer, birim |

Bir görev modülü `nominal` durumuna geçirirse sağlık yüzdesini 100, ölçümü `nominal_reading` yapın. Geçmiş telemetriyi değiştirmeyin. Yeni ölçümleri ayrı çalışma kaydında tutabilirsiniz. `co2_index` kurgusal bir göstergedir; `boolean_01` için 0 hayır, 1 evet demektir.

### `bots`

`id`, `name`, `battery_units`, `skills`, `status`. Yetenekler: `electrical`, `mechanical`, `diagnostic`, `calibration`. Başlangıçta tüm robotlar `idle`; komut sırasında `busy`, tamamlandığında `idle` olarak gösterilebilir. Şarj mümkün değildir. Batarya ile istasyon enerjisi ayrı kaynaklardır.

### `telemetry` ve `event_logs`

Telemetride `id`, `timestamp`, `module_id`, `metric`, `value`, `unit`; olaylarda `id`, `timestamp`, `module_id`, `severity`, `message` bulunur. Olay önem seviyeleri `info`, `warning`, `critical`. Bunlar geçmiş kayıtlarıdır; otomatik olarak tekrar gerçekleşmezler.

### `repair_actions`

| Alan | Açıklama |
|---|---|
| `id`, `name`, `module_id` | Görev kimliği, adı, ilgili modül |
| `required_skill` | Atanacak robotun sahip olması gereken yetenek |
| `duration_min` | Görev süresi |
| `energy_cost`, `battery_cost` | İstasyon enerjisi ve seçilen robot bataryasından düşülecek birimler |
| `parts_required` | Parça ID → ihtiyaç duyulan miktar eşlemesi; boş nesne parça gerektirmez |
| `depends_on` | Önceden tamamlanmış olması gereken görev ID'leri |
| `module_updates` | Tamamlandığında uygulanacak modül ID → yeni durum eşlemesi; boş nesne doğrudan durum değiştirmez |
| `exclusive_with` | Varsa aynı plan içinde uygulanamayacak alternatif görevler |
| `required_nominal_modules` | Varsa komuttan önce nominal olması gereken modüller |

## Ortak simülasyon mantığı

1. Komut biçimi örneği: `{ "bot_id": "scout", "action_id": "scan" }`. Bu bir yerel veri nesnesidir, gerçek API adresi değildir.
2. Görevleri sırayla çalıştırın. Paralel yürütme temel senaryoda yoktur. Planlama arayüzü bir komut dizisini aynı kurallarla önceden hesaplayabilir.
3. Görev kimliği, robot yeteneği, önceki görevler, modül ön koşulları, alternatif görev çakışması, stok, batarya, enerji ve görev bitiş zamanı kontrol edilir. Aynı görev ikinci kez uygulanamaz.
4. Görev süresince oksijen tüketimi = `duration_min × rate`. Yaşam destek modülü henüz nominal değilse `oxygen_rate_faulted_per_min`, aksi halde `oxygen_rate_restored_per_min` kullanılır. Yaşam destek onarımının kendi süresinde eski hız geçerlidir. İşlem sonunda oksijen sıfırın altına inemez.
5. Geçerli komutta süreyi artırın, stokları, enerji, batarya ve oksijeni düşürün. Ardından modül güncellemelerini yapıp görev ID'sini tamamlananlara ekleyin. Geçersiz komut hiçbir kaynak veya süre tüketmez; nedenini gösterin. 360 dakikayı aşacak komut reddedilir.
6. Temel modelde kullanıcı arayüzünde geçirilen gerçek zaman, boşta bekleme veya geçmiş kayıtlar kaynak tüketmez. Enerji yalnızca görev maliyetleriyle azalır. Rastgele arıza veya otomatik hasar yoktur. Mürettebat güvenlik durumu temel modelde sabittir; yetersiz rezerv ayrılışı engeller.
7. Ayrılış ön koşulları: kapsül `ready`, henüz ayrılmamış, `launch_requirements.required_module_ids` içindeki tüm modüller nominal, gerekli görevler tamamlanmış, tüm mürettebat güvenli, enerji ve oksijen asgari ayrılış rezervlerine eşit veya yüksek, geçen süre + dönüş süresi en fazla 480 dakika.
8. Ayrılış başarıyla onaylanırsa `departed=true`; varış saati = simülasyon saati + 120 dakika. Kapsülün kendi rezervleri dönüşe yeterli varsayılır; istasyon kaynaklarından ek tüketim yapılmaz. Görev sonlanır. Başlangıca dönme/reset imkânı sunun.

### Örnek kaynak hesabı

Başlangıçta 220 enerji ve 460 oksijen vardır. SCOUT ile `scan` komutu 15 dakika, 8 enerji, 8 batarya harcar. Yaşam destek arızalı olduğu için oksijen tüketimi 30 birimdir. Sonuç: 212 enerji, 430 oksijen, SCOUT bataryası 42, geçen süre 15 dakika. Bu yalnızca ilk komut örneğidir, tam çözüm değildir.

## Kullanım

```js
import data from './space_station.json';
const state = structuredClone(data);
const simulationTime = new Date(Date.parse(data.meta.as_of) + state.mission.elapsed_min * 60000);
```

Alternatif olarak dosyayı uygulamanın public dizininden okuyabilirsiniz:

```js
const data = await fetch('./space_station.json').then(r => {
  if (!r.ok) throw new Error('Veri seti yüklenemedi');
  return r.json();
});
```

Temel senaryo gerçek uzay operasyonu değildir. İsteğe bağlı ileri seviye senaryolarda paralel görevler, yeni arızalar veya AI önerileri eklenebilir; bunları ortak başlangıç senaryosundan ayrı tutun.
