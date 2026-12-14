# GrowVerse Online — Sağlıklı Ekonomi Tasarımı

Tarih: 2026-12-14
Durum: Onaylandı (2026-12-14)

## 1. Amaç ve neden

Growtopia ve Pixel Worlds gibi oyunların ekonomisi çöktü. Ana sebep **botlar ve farm hesapları**: tekrar eden işler (kır, ek, topla) otomatikleştiriliyor, çok sayıda hesabın ürettiği gem ve eşya piyasaya akıyor, fiyatlar şişiyor ve gerçek oyuncunun emeği değersizleşiyor.

GrowVerse Online'ın ayırt edici özelliği **uzun vadede ayakta kalan bir ekonomi** olacak:
- Oyuncunun emeği ve eşyaları zamanla değer kaybetmez.
- Bot ya da çoklu hesap açmak kârlı değildir.
- Gerçek parayla gem ve kilit satılır (gelir modeli), ama bu ekonomiyi enflasyona sürüklemez.
- Ekonominin sağlığı bir yönetim panelinden ölçülür ve ayarlanır.

## 2. Hedefler, hedef dışı olanlar, kırmızı çizgiler

**Hedefler**
1. Ticaret hakkı kazanılarak açılır. Yeni hesaplar değer aktaramaz.
2. Kırma ve hasattan gelen gem günlük olarak azalan getiriye tabidir.
3. Kilitler sabit oranlı bir para birimidir ve mağaza fiyatları bu çapaya bağlıdır (arbitraj yok).
4. Hiçbir işlemde eşya ya da gem kopyalanamaz (dupe yok). Sunucu çökse bile.
5. Sunucu, blok kırmayı ve eylem hızını kendisi denetler. Script ile anında kırma yapılamaz.
6. Her gem girişi ve çıkışı kaynağıyla birlikte kaydedilir. Yönetim paneli bunları gösterir.
7. Mağaza fiyatları yeni gem kazanç hızına göre yeniden ayarlanır.

**Bu belgenin kapsamı dışında (ayrı projeler)**
- Gerçek parayla gem satın alma (ödeme altyapısı). Bu belge sadece kayıt (ledger) tarafında `purchase` kaynağını hazırlar.
- Balıkçılık, günlük görevler, mini-oyunlar, pet sistemi, oylama. Bu belge sadece bunların uyması gereken ekonomi kurallarını koyar (bölüm 9).
- Otomat (vending) ve takas masası. Henüz canlı sunucuda yoklar. Eklendiklerinde ticaret kilidine tabi olacaklar (bölüm 5).
- Growtopia'dan alınmış isimlerin (World Lock, Diamond Lock, `gt_` önekli kanatlar, "Growtopia Fried Wings" ve gerçek kişi adı içeren eşyalar gibi) değiştirilmesi. Gelir elde edilecekse **ödeme sistemi açılmadan önce yapılması gereken** ayrı bir iş olarak not edildi.

**Kırmızı çizgiler (teknik olarak çalışsa bile başarısızlık sayılır)**
- Gerçek oyuncunun normal oyununun cezalandırılması: zorunlu bakım ücreti, satış kesintisi, dünya çalıştırma ücreti **olmayacak** (oyun sahibinin kararı).
- Gerçek parayla alınan bir şeyin bir hata yüzünden kaybolması ya da çoğalması.
- Yeni oyuncunun ilk saatlerinin anlamsız ve kısıtlayıcı hissettirmesi. Kilit sadece değer aktarımını kısıtlar, oynamayı kısıtlamaz.

## 3. Oyun sahibinin aldığı kararlar

- Sadece **kazanılan ticaret hakkı** uygulanır. Eşyaların hesaba bağlanması (ticarete hiç girmemesi) **yok**. Tüm eşyalar ticarete açık.
- Kilitler hem dünya koruması hem oyuncular arası ticaretin para birimi.
- Gem ve kilitler gerçek parayla satılacak.
- Gem yutucular: mağazadan sabit fiyatlı kilit ve paket alımı, isteğe bağlı kozmetik harcamaları.
- Kilidin mağazadaki gem fiyatı sabittir (çapa).
- Otomat satışlarında **kesinti yok**. Takasta da kesinti yok (otomatla tutarlı olsun diye, benim önerim, kabul edildi).
- Özel blokları (hava makinesi, portal vb.) çalıştırmak **ücretsiz**.
- Dünya genişletme **yok**.
- Petler **sadece görsel**: bonus vermez, bir şey toplamaz.
- Oyun telefon ve bilgisayarda (tarayıcıda) oynanır.
- Yönetim paneli olacak.
- Gem kaynağı ve mağaza fiyatlarının ayarlanması tasarımcıya bırakıldı.

## 4. Mevcut durum (koddan tespitler)

Kaynak: `server.js`, `catalog.js` (commit `c449ca6`).

1. **Gem kaynağı:** Blok kırmak (`tile_update`, ~%72–92 ihtimalle `gems` aralığında drop) ve ağaç hasadı (`tree_update` harvest). Kıyafetlerdeki `gemMult` çarpımsal olarak birikiyor (`getProfileGemMult`).
2. **Farm hızı çok yüksek:** Ağaçlar 12–28 saniyede büyüyor (`growTime` saniye). Bir elmas blok ağacının hasadı ve bloklarının kırılması yaklaşık 200 gem veriyor. Bu da neredeyse 1 World Lock (250 gem).
3. **Blok kırma sunucuda denetlenmiyor:** Vuruş sayısı istemcide tutuluyor. Tek bir `tile_update` mesajı bloğu kırıyor. Hız sınırı yok. Uzaklık kontrolü (`isWithinTileReach`) istemcinin gönderdiği konuma göre yapılıyor.
4. **Yeni hesap 1.000 gem ile başlıyor** (`createDefaultProfile`). Bu 4 WL eder ve `drop_spawn` ile başka hesaba aktarılabiliyor. Şu anki en ucuz bot yolu bu.
5. **Değer aktarma yolları:** Yere eşya atma (`drop_spawn` → başkası `drop_pickup`) ve başkasının dünyasındaki sandığa koyma (`chest_deposit`). Ayrı bir takas sistemi yok.
6. **Kilit fiyat arbitrajı:** DL 12.000 gem, ama 100 WL'ye bozduruluyor (100 WL = 25.000 gem). 5'li WL paketi indirimli (1.150). Bunlar çapayı bozuyor.
7. **Dupe riski:** Hesaplar (`accounts.json`, 1,5 sn gecikmeli) ve dünyalar/droplar (`worlds.json`) ayrı ayrı ve farklı zamanlarda kaydediliyor. Örneğin yerden gem alındıktan sonra dünya kaydedilip hesap kaydedilmeden çökme olursa gem kaybolur. Ters sırada olursa drop hem hesapta hem yerde kalır. Ayrıca açılışta Upstash/Gist bulut kopyası yerel kaydın üzerine yazılıyor. Bulut 2 sn geride kalabildiği için son işlemler geri alınabiliyor.
8. **`admin_giveall`** 999.999 gem ve tüm eşyaları basıyor, hiçbir kayıt tutulmuyor.
9. Kayıtta sadece kullanıcı adı ve şifre var. E-posta yok.

## 5. Tasarım

### 5.1 Veri saklama: SQLite ve atomik kayıt

**Seçilen yaklaşım:** Node'un yerleşik `node:sqlite` modülü (harici paket yok, "sıfır bağımlılık" kuralı korunuyor). `package.json` → `"engines": { "node": ">=22.13.0" }` (modülün bayraksız geldiği sürüm).

Tablolar (taslak, ayrıntı uygulayıcıya bırakıldı):
- `accounts(uid PK, username_lower UNIQUE, data JSON, created_at, trade_unlocked_at, active_seconds)`
- `worlds(name PK, data JSON, updated_at)`: drop'lar dünya verisinin içinde.
- `gem_ledger(id, uid, delta, source, ref, ts)`: her gem değişimi. `source`: `break`, `harvest`, `start_bonus`, `shop`, `rename`, `admin`, `purchase`, `quest`, `fishing`…
- `item_ledger(id, uid, item_id, delta, source, ref, ts)`: sadece kilitler ve mağaza eşyaları için (tüm blokları kaydetmek gereksiz).
- `daily_gems(uid, day, earned_raw, earned_paid)`: günlük eşik için.

**Kayıt kuralı:** Bellekteki durum aynen kalıyor (oyun hızı için). Ama "kirli" (değişmiş) tüm hesaplar ve dünyalar **tek bir işlem (transaction) içinde** periyodik olarak yazılıyor (hedef: her 1 saniye). Aynı anın görüntüsü birlikte yazıldığı için çökmede en fazla son ~1 saniye kaybolur, ama **hiçbir zaman yarım durum (dupe) oluşmaz**. Mağaza alımı ve kilit dönüştürme gibi gem/kilit harcayan işlemler, bu işlemden hemen sonra kayıt tetikler (gecikme yok).

**Ledger tutarlılığı:** Gem değişimleri tek bir yardımcı fonksiyondan geçer (`changeGems(acc, delta, source, ref)`). Doğrudan `prof.gems +=` yazılmaz. Ledger kayıtları aynı kayıt işleminde yazılır.

**Bulut senkronu (Upstash/Gist):** Açılışta yerel kaydın üzerine yazma davranışı kaldırılır. Bulut, sadece veritabanı dosyasının periyodik **yedeği** olur. Yerel veritabanı yoksa (ilk kurulum ya da kalıcı diski olmayan sunucu) yedekten geri yüklenir. Kalıcı disk sorusu açık soru olarak bölüm 10'da.

**Taşıma (migration):** İlk açılışta `data/accounts.json` ve `data/worlds.json` varsa SQLite'a bir kez aktarılır, dosyalar `.migrated` uzantısıyla saklanır. Mevcut gem bakiyeleri ledger'a `source='migration'` olarak tek satır girer.

### 5.2 Sunucu tarafı eylem denetimi

- **Vuruş sayımı sunucuda:** Her blok türünün kaç vuruşta kırıldığı katalogda tanımlı olur (yoksa varsayılan değer). Sunucu, oyuncu başına "şu an vurulan kare ve vuruş sayısı"nı tutar. İki vuruş arası en az ~180 ms (uygulayıcı mevcut istemci hissine göre ayarlar). Yeterli vuruş gelmeden kırma kabul edilmez.
- **Eylem hız sınırı:** Oyuncu başına saniyedeki kırma/koyma/hasat mesajı sayısı sınırlanır. Aşan mesajlar sessizce düşürülür ve sayaç artar (panelde şüpheli göstergesi).
- **Hareket denetimi (2. aşama):** `move` mesajlarında geçen süreye göre izin verilen azami mesafe kontrol edilir. Yay, fan, portal, knockback gibi durumlar için pay bırakılır. Fizik modları çok olduğu için önce sadece **ölçüp panelde gösterme**, sonra reddetme. İlk sürümde reddetme yok.

### 5.3 Gem kaynakları ve günlük eşik

- Kırma ve hasat gem'i **hesap başına günlük azalan getiriye** tabidir. Ölçü, o gün o kaynaklardan kazanılan gem miktarıdır (`gemMult` uygulandıktan sonra):
  - 0 – 2.000: %100
  - 2.000 – 5.000: %25
  - 5.000 üzeri: %5
  - Gün, Türkiye saatiyle 00:00'da sıfırlanır.
- Eşik gem drop'u **alınırken** uygulanır: yerdeki drop ham miktarı taşır, alan hesabın o günkü durumuna göre azaltılmış miktar hesabına geçer ve onun eşiğine işlenir. Drop'u kimin oluşturduğu önemsizdir. Böylece bir hesabın kırıp başkasının toplaması eşiği aşmanın yolu olmaz.
- Kıyafetlerin `gemMult` değeri kalıyor (oyuncu parasını vermiş), ama eşiğe ulaşmayı hızlandırmaktan öte etkisi olmuyor.
- Başlangıç gem'i **2.000**'e çıkar, yani tam 1 WL (yeni oyuncu ilk dünyasını kilitleyebilir). Ticaret kilidi sayesinde bu gem başka hesaba aktarılamaz.
- Beceriye dayalı kaynaklar (balıkçılık, parkur, görevler) eklendiğinde kendi ayrı günlük eşiklerine sahip olur (bölüm 9).

### 5.4 Ticaret hakkı (ticaret kilidi)

**Ticaret hakkı açılma şartı:**
- Hesap en az **3 günlük** olacak ve
- En az **10 saat aktif oyun** olacak. Aktif: son 60 saniyede en az bir kırma, koyma, hasat, ya da hareket mesajı göndermiş olmak. Bir dünyada AFK durmak sayılmaz.
- E-posta/telefon doğrulaması **şimdilik yok**. Bunun için e-posta gönderme altyapısı gerekiyor. Ödeme sistemiyle birlikte eklenmesi önerilir.
- Sayılar panelde gösterilir ve `catalog.js`'teki bir sabitten ayarlanır.
- **Mevcut hesaplar:** Gerçek oyuncu olmadığı için istisna yok. Tüm hesaplar şartları normal yoldan tamamlar. `ADMIN_USERNAMES` içindeki hesaplar test için ticaret kilidinden muaftır.

**Ticaret hakkı olmayan hesap:**
- Yere **hiçbir eşya atamaz** (`drop_spawn` reddedilir, istemcide "Ticaret hakkın X saat sonra açılacak" mesajı gösterilir).
- **Hiçbir sandığa** eşya koyamaz (kendi dünyasındaki sandık dahil, çünkü dünyaya admin atanıp sandık boşaltılabilir).
- Otomat ve takas eklendiğinde bunları kullanamaz.
- Oynamaya, kırmaya, ekmeye, inşa etmeye, mağazadan almaya devam eder.
- Eşyaları çöpe atabilir.

**Yerleştirilen değerli eşyalar (tasarımcının kararı):** Bir kilit ya da mağaza eşyası (hava makinesi gibi) kırıldığında kıranın envanterine gidiyor. Ticaret hakkı olmayan hesap bunu bir dünyaya koyup başka hesaba kırdırarak aktarım yapabilirdi. Bu yüzden ticaret hakkı olmayan bir hesabın yerleştirdiği kilit ve mağaza eşyalarında karenin verisine `placedBy` yazılır. Bu eşya kırıldığında, yerleştiren hesap hâlâ ticaret haksızsa eşya **kırana değil, yerleştirene** geri döner.

Kalan bilinen yol: bot, kendi dünyasına blok koyup başka hesap kırabilir ya da ağaç ekip başka hesap hasat edebilir. Bu kabul edilebilir: blok kırınca eşya düşme ihtimali düşük, gem ise **alanın** günlük eşiğine yazılıyor.

### 5.5 Kilit para birimi ve mağaza fiyatları

**Çapa:** 1 World Lock = **2.000 gem** (oyun sahibinin kararı). Kilit dönüşümleri sabit ve kayıpsız: 100 WL = 1 DL, 100 DL = 1 GL.

Sonuç: Günlük eşik altında aktif bir oyuncu farmdan günde ~2.000–2.750 gem kazanır, yani günde yaklaşık 1 WL. Bir kilit "bir günlük emek" değerindedir. Mevcut 250 gem ile elmas ağacından ~1 hasatta WL çıkıyordu.

| Ürün | Eski fiyat | Yeni fiyat | Not |
|---|---|---|---|
| World Lock | 250 | 2.000 | Çapa |
| 5x World Lock paketi | 1.150 | **kaldırılır** | İndirim çapayı bozar |
| Diamond Lock | 12.000 | 200.000 | = 100 WL |
| Gem Lock | 1.200.000 | **mağazadan kaldırılır** | Sadece dönüşümle |
| Emerald Lock | 25.000 | 10.000 | Dönüşüm zincirinde yok. Görsel WL türü olarak 5 WL değeri |
| Small Lock | 50 | 100 | Alan kilidi |
| Big Lock | 150 | 300 | |
| Huge Lock | 320 | 700 | |
| Güvenlik Kapısı | 120 | 400 | |
| Hava makineleri | 250–310 | 3.000 | Hepsi aynı fiyat |
| Tema yapı paketleri | 350 | 1.500 | |
| Büyüme İksiri (x5) | 60 | 250 | |
| Başlangıç Farm Paketi | 90 | 300 | |
| Pepper & Pinball | 180 | 600 | |
| Laser Grid | 300 | 1.000 | |
| Chandelier & Sorcerer | 520 | 1.800 | |
| Farm Kurulum Paketi | 110 | 400 | |
| Unstable Tesseract | 1.500 | 6.000 | |
| MAGPLANT 5000 | 2.200 | 8.000 | |
| İsim değiştirme | 50.000 | 50.000 | Değişmedi |

**Kıyafetler:** Mevcut fiyata göre dört kademe:

| Mevcut fiyat | Kademe | Yeni fiyat |
|---|---|---|
| ≤ 550 | Sıradan | 2.000 |
| 551 – 900 | Nadir | 5.000 |
| 901 – 1.250 | Epik | 12.000 |
| > 1.250 | Efsanevi | 30.000 |

`gemMult` veren iki el eşyası (1.4 ve 1.35) mevcut fiyatlarına göre kademelerine girer.

Kilit dışındaki ürün fiyatları WL'ye bağlı değil, gem cinsinden sabit kalır (tabloda yazıldığı gibi).

**Kural:** Bundan sonra katalogdaki her kilit fiyatı ve her paket, `WL_PRICE` sabitinden hesaplanır. Hiçbir paket, içindekilerin tek tek fiyatından ucuz olamaz (indirimli paket = arbitraj).

**Mevcut oyuncular:** Oyunda gerçek oyuncu yok (oyun sahibi teyit etti). Yeni ekonomiye geçerken **ekonomi sıfırlanır**: tüm hesapların gem'i başlangıç değerine (2.000) çekilir, envanterlerdeki kilitler ve mağaza eşyaları silinir. Dünyalar ve yerleştirilmiş bloklar kalır. Yerleştirilmiş dünya kilitleri sahipliği korur.

### 5.6 Kayıt ve `admin_giveall`

- `admin_giveall` kalır, ama ledger'a `source='admin'` olarak yazılır ve panelde ayrı gösterilir.
- Kayıt işlemine IP başına hesap oluşturma sınırı eklenir (ör. IP başına günde 3 hesap). Mobil ağlarda birçok kişi aynı IP'yi paylaşabildiği için sınır `catalog.js`'teki bir sabitten ayarlanır.

### 5.7 Yönetim paneli

- Adres: `/admin`. Sadece `ADMIN_USERNAMES` içindeki hesaplar, normal giriş token'ı ile erişir.
- İlk sürüm **sadece okuma** (tasarımcının kararı). Tüm ayarlar (eşik, ticaret kilidi şartları, IP sınırı, fiyatlar) `catalog.js` sabitlerinde durur ve yeniden başlatmayla değişir. Panelden ayar değiştirme ayrı bir sonraki iş:
  - Bugün/son 7 gün: kaynağa göre gem girişi ve yutucuya göre gem çıkışı. Net değişim.
  - Dolaşımdaki toplam gem, toplam WL eşdeğeri kilit (envanterlerde + dünyalarda yerleştirilmiş + sandıklarda + yerde).
  - Mağaza satışları (ürün bazında).
  - Şüpheli hesaplar: art arda günlerde eşiğe ulaşanlar, hız sınırına takılanlar, aynı IP'den çok hesap, hareket denetiminde sapma.
  - Ticaret kilidi bekleyen/açılmış hesap sayısı.
- Panel `public/admin.html` olarak tek dosya, veriyi `GET /admin/api/...` uç noktalarından JSON olarak alır.

### 5.8 Barındırma (Render)

Mevcut durum: `growverse-online` servisi Render'ın **ücretsiz** planında, `main` dalına her commit'te otomatik yayınlanıyor. Ücretsiz planda:
- **Kalıcı disk yok:** Her yayında ve yeniden başlatmada `data/` silinir. Bu yüzden bugün Upstash/Gist yedeği kullanılıyor.
- **15 dakika boşta kalınca uyku:** Sunucu uyur, ilk giren oyuncu ~1 dakika bekler.

SQLite bu planda yine çalışır, ama veritabanı her açılışta buluttan geri yüklenir ve son yedekten sonraki her şey kaybolur.

**Karar:**
- **Geliştirme sürecinde** ücretsiz plan kalabilir. SQLite dosyası her 30 saniyede bir ve kapanış sinyalinde (`SIGTERM`) Upstash'e yedeklenir. Açılışta yerel dosya yoksa yedekten geri yüklenir.
- **Gerçek parayla satış açılmadan önce** Render **Starter** plan ve **kalıcı disk** zorunludur. `DATA_DIR` diske bağlanır. Bulut yedeği ikincil güvenlik olarak kalır.
- Kod, iki durumda da aynı çalışır (`DATA_DIR` ve yedek ayarları ortam değişkenlerinden).
- Not: Kalıcı diskli Render servislerinde yayın sırasında birkaç saniyelik kesinti olur. Bu kabul edilebilir.

## 6. Değerlendirilen yaklaşımlar (veri saklama)

1. **`node:sqlite` (seçildi):** Yerleşik, bağımlılık yok, işlem (transaction) desteği dupe'u kökten çözer, panel sorguları kolay. Bedeli: Node 22.13+ ve tek seferlik taşıma.
2. **JSON'da kalıp güvenli yazma:** En az değişiklik. Ama hesap ve dünyayı tek dosyada tutmadan atomik yazılamaz, büyüdükçe tüm dosyanın tekrar yazılması yavaşlar, panel sorguları zor.
3. **PostgreSQL:** En sağlam, çoklu sunucuya ölçeklenir. Harici paket ve ayrı veritabanı sunucusu gerektirir. Şu ölçek için fazla. İleride gerekirse SQLite'tan taşımak kolay.

Oyun sahibi bu kararı tasarımcıya bıraktı.

## 7. Aşamalar ve sıra

1. SQLite, atomik kayıt, `changeGems` ve ledger, JSON'dan taşıma, bulut yedeğinin yeni rolü.
2. Sunucu tarafı vuruş sayımı ve eylem hız sınırı.
3. Günlük gem eşiği.
4. Ticaret kilidi (drop ve sandık), aktif süre sayacı, IP kayıt sınırı.
5. Mağaza fiyatlarının yeniden ayarlanması, DL/GL/paket düzeltmesi, `WL_PRICE` sabiti.
6. Yönetim paneli.
7. (Sonra) Hareket denetimi: önce ölçme, sonra reddetme.

Her aşama tek başına yayınlanabilir. 1. aşama diğerlerinin temeli.

## 8. Doğrulama

- GDD'deki "önce offline test" kuralı oynanış mekanikleri için. Bu işler sunucu tarafı olduğu için doğrulama `node:test` (yerleşik, bağımlılık yok) ile yazılan testlerle yapılır: ledger toplamı = bakiye, çökme simülasyonunda dupe olmaması, eşik hesaplaması, ticaret kilidinin drop/sandığı reddetmesi, vuruş denetimi, paket fiyatı ≥ içerik toplamı.
- İstemci değişiklikleri (yeni hata mesajları, ticaret kilidi geri sayımı, vuruş hissi) tarayıcıda elle denenir.

## 9. Gelecek sistemler için ekonomi kuralları

Yol haritasındaki sistemler eklendiğinde şu kurallara uyacak:
- **Balıkçılık, parkur, mini-oyunlar, günlük görevler:** Gem verirlerse kendi günlük eşikleri olur ve ledger'a kendi `source`'larıyla yazılır. Ödüller zamanlama ve karar gerektirmeli, sadece beklemekle alınmamalı.
- **Şans kasaları:** Ağırlıklı olarak kozmetik verir. Gem ödülü nadir ve küçüktür.
- **Petler:** Sadece görsel. Bonus vermez, hiçbir şey toplamaz.
- **Otomat ve takas:** Kesinti yok, ticaret kilidine tabi, her satış `item_ledger`'a yazılır.
- **Yeni yutucular:** Sadece isteğe bağlı harcamalar (kozmetik mağazası, kozmetik yükseltmeleri, kişiselleştirme). Zorunlu ücret yok.
- **Gerçek parayla gem:** Ledger'a `source='purchase'` ile yazılır. Gem fiyatı WL çapasıyla tutarlı tutulur.

## 10. Açık sorular

1. Render ücretli plana (Starter + kalıcı disk) ne zaman geçilecek? (bkz. 5.8)

## Notlar

- Sunulan istemci `public/index.html`. Kök dizindeki `index.html` farklı ve kullanılmayan bir istemci.
- Hedef 7'deki fiyat ayarı, 5. aşamadaki tek seferlik yeniden fiyatlandırmadır. Otomatik ve sürekli fiyatlandırma değildir.

## 11. Uygulayıcıya bırakılanlar

- Tablo şemasının ayrıntıları, indeksler.
- Blok türü başına vuruş sayıları ve iki vuruş arası süre (mevcut istemci hissini bozmadan).
- Hız sınırlarının kesin değerleri.
- Panelin görsel tasarımı.
- Hata mesajlarının metni (Türkçe, mevcut üslupla).
