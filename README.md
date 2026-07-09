# Femergy

Femergy, hibrit yenilenebilir enerji santralleri için hazırlanmış demo seviyesinde bir karar destek ve dijital ikiz arayüzüdür. Uygulama; santral seçimi, gerçek harita üzerinde RES/GES/HES işaretleri, üretim tahmini, senaryo simülasyonu, XAI açıklamaları, finansal analiz ve mini chatbot bölümlerini içerir.

## Özellikler

- Santral seçimi ve Türkiye haritası üzerinde santral gösterimi
- RES, GES ve HES için görsel harita ikonları
- Seçilen santral için dashboard ve üretim tahmini grafikleri
- Dijital ikiz/senaryo simülasyonu
- AI önerileri ve XAI karar açıklama kartı
- Tahmini maliyet, gelir ve geri dönüş analizi
- Rapor ekranı
- Profil ve API key yönetimi
- Mini chatbot

## Teknolojiler

- Next.js
- React
- TypeScript
- Tailwind CSS
- Leaflet / React Leaflet
- Recharts
- Lucide React
- OpenAI Responses API entegrasyonu için Next.js API route yapısı

## Kurulum

Node.js yüklü olmalıdır.

```bash
npm install
```

## Yerelde Çalıştırma

```bash
npm run dev
```

Varsayılan adres:

```text
http://localhost:3000
```

Aynı port doluysa çalışan eski süreci kapatıp tekrar başlatmak gerekir.

## Build

```bash
npm run build
```

Production modunda çalıştırmak için:

```bash
npm run start
```

## Lint

```bash
npm run lint
```

Not: Bazı ortamlarda lint süreci uzun sürebilir. Build kontrolü uygulamanın TypeScript ve Next.js tarafında derlenebilir olduğunu doğrular.

## API Key Kullanımı

Uygulama API key olmadan da çalışır. API key girilmezse AI önerileri ve chatbot mock/demo cevap döndürür.

OpenAI API key kullanmak için:

1. Uygulamayı aç.
2. Sol menüden `Profil` ekranına git.
3. `OpenAI API Key` alanına key gir.
4. `API key kaydet` butonuna bas.

API key yalnızca tarayıcı oturumunda `sessionStorage` içinde tutulur. Canlı ortamda API key kullanıcı tarafında saklanmamalı; sunucu tarafında güvenli şekilde yönetilmelidir.

İsteğe bağlı model ayarı:

```env
OPENAI_MODEL=gpt-5.5
```

## Proje Yapısı

```text
src/
  app/
    api/
      chat/
      recommendation/
    globals.css
    layout.tsx
    page.tsx
  components/
    forms/
    map/
    screens/
    FemergyApp.tsx
    Header.tsx
    Sidebar.tsx
  config/
    navigation.ts
    screens.ts
  data/
    enerjisaPlants.ts
  lib/
    mockEngine.ts
    newSite.ts
    scoring.ts
    types.ts
```

## Ekran Ekleme

Yeni bir ekran eklemek için genelde şu dosyalar güncellenir:

- `src/config/screens.ts`: ekran anahtarı ve başlığı
- `src/config/navigation.ts`: sol menü kaydı
- `src/components/screens/`: yeni ekran componenti
- `src/components/FemergyApp.tsx`: ekranı render eden `switch` bloğu

## Santral Verisi Ekleme

Santral listesi:

```text
src/data/enerjisaPlants.ts
```

Yeni santral eklerken `Plant` tipindeki alanlar doldurulmalıdır:

- `id`
- `name`
- `type`
- `city`
- `lat`
- `lng`
- `capacityMW`
- `commissioningYear`
- `iconType`
- `source`
- `notes`

## Harita İkonları

Haritada kullanılan ikonlar `public` klasöründedir:

- `public/icon-wind.png`
- `public/icon-solar.png`
- `public/icon-hydro.png`

İkon eşleşmeleri:

```text
src/components/TurkeyMap.tsx
```

Yeni görsel eklendiğinde dosya `public` altına konulmalı ve `markerMeta` içindeki ilgili `src` değeri güncellenmelidir.

## Mock Hesaplama Mantığı

Demo simülasyon ve finansal analiz hesapları şu dosyada tutulur:

```text
src/lib/mockEngine.ts
```

Yeni alan inceleme hesapları:

```text
src/lib/newSite.ts
```

Skor formatlama ve yardımcı hesaplar:

```text
src/lib/scoring.ts
```

## GitHub'a Hazırlık

Push öncesinde önerilen kontroller:

```bash
npm run build
npm run lint
```

Ardından git repo hazırsa:

```bash
git add .
git commit -m "Organize Femergy project structure"
git push
```

Bu proje demo/prototip amaçlıdır. Üretim ortamına alınmadan önce gerçek veri kaynakları, güvenli API key yönetimi, kullanıcı yetkilendirme ve hata izleme altyapısı eklenmelidir.
