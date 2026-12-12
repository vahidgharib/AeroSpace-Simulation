# Jingle Web Jam ❄️ — Mission: Home for Christmas

## Ana Görev

Bir uzay istasyonunda meydana gelen kritik sistem arızalarını yönetmek, sınırlı kaynakları verimli kullanmak ve mürettebatın güvenli dönüşünü sağlamak için etkileşimli bir web uygulaması geliştirin.

Doğru tek bir arayüz veya çözüm yaklaşımı yok. Bir görev kontrol paneli, strateji oyunu, akıllı karar destek sistemi veya interaktif hikâye tasarlayabilirsiniz. Önemli olan kullanıcının anlamlı kararlar alabilmesi ve bu kararların sonuçlarını görebilmesidir.

## Senaryo: Aurora-26 — Eve Dönüş Operasyonu

> 24 Aralık 2026, 22.00 UTC. Dünya yörüngesindeki Aurora-26 araştırma istasyonunda dört astronot, aylar süren görevlerinin ardından Noel'i aileleriyle geçirmek üzere dönüş kapsülüne hazırlanıyor. Kapsül sağlam; ancak istasyonun güç dağıtımı, yaşam destek sistemi ve kapsülün güvenli ayrılışı için gereken yönelim sistemi arızalanıyor. Otomatik kalkış izni kilitleniyor.
>
> Ana iletişim hattı kesintili. İstasyonda sınırlı enerji, oksijen rezervi, yedek parçalar, üç otonom micro-bot ve yerel yapay zekâ çekirdeği NOVA bulunuyor. Mürettebatın elindeki son umut sizin geliştireceğiniz görev kontrol uygulaması.
>
> Noel sabahı 06.00 UTC'ye kadar Dünya'ya ulaşmaları gerekiyor. Kurgusal dönüş yolculuğu 120 dakika sürüyor; onarım ve ayrılış için yalnızca 360 simülasyon dakikanız var.

Siz, Dünya'daki acil durum görev kontrol ekibisiniz. Sensörleri ve kayıtları inceleyin, arızaları teşhis edin, robotlara doğru görevleri atayın, kaynakları koruyun ve dönüş koşullarını sağlayın.

**Oyun geliştirmek de serbesttir.** Takımlar, senaryoyu Three.js kullanarak tarayıcıda çalışan bir 3D web oyunu veya oyunlaştırılmış web uygulaması olarak geliştirebilir. Oyun formatındaki projeler de görev koşulları ve değerlendirme kriterlerine uymalıdır. Oyun geliştirmek zorunlu değildir.

## Elinizdeki araçlar

| Micro-bot | Uzmanlık | Başlangıç bataryası |
|---|---|---:|
| SPARK | Elektronik ve güç sistemleri | 60 birim |
| PATCH | Mekanik ve yaşam destek onarımı | 60 birim |
| SCOUT | Tarama, kalibrasyon ve doğrulama | 50 birim |

NOVA, kayıtları yorumlayabilir ve öneriler sunabilir; ancak kararları kullanıcı verir. Gerçek bir AI API'si kullanmak zorunlu değildir.

## Beklenen minimum deneyim

- İstasyonun modüllerini, sensörlerini ve kritik uyarılarını uygulamada gösterin; kullanıcı bir arıza hakkında karar verebilsin.
- Kullanıcı en az bir onarım planı oluşturabilsin veya robotlara görev atayabilsin. Görevlerin yetenek, süre, batarya, stok ve bağımlılık koşullarını kontrol edin.
- Planın veya komutların kaynaklar, zaman ve modül durumları üzerindeki etkisini hesaplayın; geçersiz işlemleri açıklayın.
- Dönüşe hazır olup olmadığını veriye dayalı gösterin. Tam görev simülasyonu yapan projelerde başarı ancak tüm dönüş koşulları sağlanınca gerçekleşir.

Tüm modülleri ayrıntılı görselleştirmek, 3D model, gerçek zamanlı sunucu, canlı robot veya makine öğrenmesi geliştirmek zorunlu değildir. Planlama odaklı bir proje de aynı kurallarla planını doğrulayabilir.

## Noel ve Uzay Teması Kuralı

Arayüz, görsel dil ve etkileşimlerde hem uzay görev kontrolü hem de Noel/yeni yıl atmosferi yaratıcı biçimde hissedilmeli. Örneğin yıldızlı arka plan, Dünya'ya dönüş rotası, aile mesajları, kış renkleri veya görev tamamlandığında kutlama animasyonu kullanılabilir. Kritik uyarılar dekorasyondan daha okunaklı olmalıdır.

## İlham Alanları (zorunlu değil)

- Mission Control: telemetri, modül haritası ve alarm önceliklendirme.
- Robot Command Center: görev kuyruğu, yetenek eşleştirme ve plan doğrulama.
- Resource Optimizer: alternatif onarım planlarının enerji, süre ve yedek parça karşılaştırması.
- NOVA Assistant: sensör ve kayıt temelli açıklanabilir öneriler; insan onayı.
- Escape Room: ipuçlarıyla ilerleyen, kararların sonuçlarını gösteren kurtarma oyunu.
- Crew Stories: mürettebatın aile mesajları ve başarıya bağlanan duygusal bir final.

## Teknik Kurallar

1. **Login ve kayıt ekranı yapmayın.** Uygulama doğrudan görev ekranından açılmalı.
2. **Veri kullanımı:** JSON dosyası ve hazır veri seti kullanımı zorunlu değildir. Takımlar isterlerse kendi verilerini oluşturabilir, simüle edebilir veya farklı veri kaynakları ve formatları kullanabilir. Veriler ve kaynak tüketimleri senaryoyla tutarlı olmalıdır.
3. **Simülasyon:** Gerçek saat yerine simülasyon süresini kullanın. Sıfırlama veya planı yeniden deneme imkânı sunun. Yarışma süresi ile hikâyedeki süre birbirinden bağımsızdır.
4. **Araç kullanımı:** AI araçları ve açık kaynak kütüphaneler serbesttir. Oyun formatı tercih edilirse Three.js ile tarayıcıda çalışan bir web uygulaması geliştirilmelidir. API anahtarlarını frontend koduna gömmeyin. Gerçek uzay sistemleriyle bağlantı beklenmez.
5. **Teslimat:** Çalışan, canlıya alınmış veya sorunsuz demo yapılabilen web uygulaması ve kısa ürün sunumu. Vercel, Netlify veya GitHub Pages kullanılabilir. Deploy için son 30 dakikayı ayırmanız önerilir.

## Değerlendirme Kriterleri

| Kriter | Ağırlık | Değerlendirme Odağı |
|---|---:|---|
| Problem Çözümü ve Görev Stratejisi | %25 | Teşhis, önceliklendirme, güvenli ve verimli plan, kararların sonuçları |
| Kullanıcı Deneyimi (UX) ve Arayüz (UI) | %25 | Okunabilirlik, kullanım kolaylığı, geri bildirim, erişilebilirlik |
| Fikrin Özgünlüğü | %15 | Yaratıcı ve akılda kalıcı yaklaşım |
| Teknik İşlevsellik | %15 | Veri ve simülasyon tutarlılığı, doğru durum geçişleri, kısıt kontrolleri, demo sağlamlığı |
| Noel ve Uzay Teması | %10 | Temanın görsel dil ve etkileşimlerle bütünleşmesi |
| Sunum ve Hikâyeleştirme | %10 | Problemin, çözümün ve sonuçların net aktarılması |

Eşitlik durumunda Problem Çözümü ve Görev Stratejisi puanı yüksek olan takım öne geçer. En hızlı simülasyon süresi otomatik olarak yarışma birinciliği sağlamaz. Tek bir deneyimi çok iyi yapan proje, her şeyi biraz yapan projenin önüne geçebilir.

### Özel Ödül: En Yaratıcı Fikir 🎁

Genel sıralamadan bağımsız olarak jürinin en özgün ve cesur bulduğu projeye verilir.

## Sunum Formatı

Her takımın sunum süresi **5 dakikadır.**
