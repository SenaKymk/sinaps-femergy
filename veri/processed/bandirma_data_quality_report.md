# Bandırma Veri Hazırlama Raporu

- Satır sayısı: 8784
- Tarih aralığı: 2025-06-30 00:00:00 - 2026-06-30 23:00:00
- Kolon sayısı: 73
- Eğitim için hazır satır: 6566
- Temel alan eksiği olan satır: 34
- Sıfır toplam üretim satırı: 2120
- Sıfır fiyat satırı: 401

## Önerilen Model Hedefleri

- `rt_gunes`: Bandırma hibrit GES üretim tahmini için ana hedef.
- `rt_toplam`: tesis toplam üretim tahmini için hedef.
- `target_rt_gunes_next_1h`: 1 saat sonrası GES üretim tahmini hedefi.
- `target_ptf_usd_next_1h`: 1 saat sonrası fiyat tahmini hedefi.
- `battery_action`: fiyat, GES üretimi ve saat etkisine göre demo karar etiketi (`charge`, `discharge`, `hold`).

## Kritik Kolon Dolulukları

- `rt_toplam`: eksik=21, sıfır=2120
- `rt_dogal_gaz`: eksik=21, sıfır=3742
- `rt_gunes`: eksik=21, sıfır=4846
- `ptf_usd_mwh`: eksik=0, sıfır=401
- `shortwave_radiation_wm2`: eksik=0, sıfır=4093
- `wind_speed_10m_kmh`: eksik=0, sıfır=2
- `temperature_c`: eksik=0, sıfır=3
- `model_train_ready`: eksik=0, sıfır=2218

## Not

Bu çıktı model eğitimi için doğrudan kullanılabilir bir saatlik master dataset üretir. Ancak sıfır üretim saatleri gerçek duruş/bakım mı yoksa veri eksikliği mi kontrol edilmelidir.