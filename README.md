# TMMT Assembly Monitor

Hybrid portfolio project inspired by **Toyota Motor Manufacturing Turkey (TMMT)** assembly operations.

A six-station **Assembly Line Digital Twin** with live OEE/SPC analytics, Andon/Jidoka events, and a Kaizen ticket workflow — built to demonstrate Toyota Production System (TPS) principles in software.

---

## TR

### Özellikler

- **6 istasyonlu montaj hattı simülasyonu** — Pres, Kaynak, Boya, Montaj, Kalite, PHEV Batarya
- **Canlı dashboard** — WebSocket ile saniyede güncellenen veriler
- **OEE analitiği** — Kullanılabilirlik, performans, kalite ve toplam OEE
- **SPC (X-bar) grafiği** — Proses sapması ve kontrol limitleri (UCL/LCL)
- **Darboğaz analizi** — En yavaş istasyon + otomatik Kaizen önerisi
- **Andon / Jidoka** — Sarı/kırmızı uyarılar ve otomatik hat durdurma
- **Kaizen ticket sistemi** — İyileştirme kayıtları (aç / kapat)
- **Kalite kaydı** — Operatör/mühendis hata girişi
- **Demo senaryoları** — Darboğaz, Jidoka, SPC sapması
- **Türkçe arayüz** — Bilgi kutuları ve form ipuçları ile rehberli kullanım

### Teknoloji

| Katman | Stack |
|--------|-------|
| Backend | Python, FastAPI, SQLAlchemy, SQLite |
| Frontend | React 19, TypeScript, Vite, Recharts |
| Gerçek zamanlı | WebSocket (`/ws/live`) |
| Analitik | NumPy, pandas (OEE, SPC, darboğaz) |

### Gereksinimler

- Python 3.11+
- Node.js 20+

### Kurulum

```powershell
# Depoyu klonla
git clone <repo-url>
cd tmmt-assembly-monitor

# Backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt

# Frontend
cd frontend
npm install
cd ..
```

### Çalıştırma

İki ayrı terminal açın:

```powershell
# Terminal 1 — Backend
cd tmmt-assembly-monitor
.\.venv\Scripts\uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2 — Frontend
cd tmmt-assembly-monitor\frontend
npm run dev
```

| Servis | Adres |
|--------|-------|
| Dashboard | http://localhost:5173 |
| API (Swagger) | http://127.0.0.1:8000/docs |
| Health check | http://127.0.0.1:8000/health |

> Frontend, geliştirme modunda API ve WebSocket isteklerini Vite proxy üzerinden backend'e yönlendirir (`/api`, `/ws`).

### Demo hesapları

| Kullanıcı | Şifre | Rol |
|-----------|-------|-----|
| `engineer` | `engineer123` | Mühendis — Kaizen + kalite kaydı |
| `operator` | `operator123` | Operatör |
| `admin` | `admin123` | Admin |

### Hızlı demo (2 dk)

1. Dashboard'u aç — istasyon kartlarının canlı güncellendiğini doğrula
2. **Darboğaz** senaryosunu tetikle — OEE düşer, Andon panelinde öneri görünür
3. `engineer` ile giriş yap — Kaizen ticket aç
4. **Jidoka** senaryosunu tetikle — kırmızı Andon, hat durur
5. **Jidoka Sıfırla** ile hattı tekrar başlat

Detaylı mülakat scripti: [`docs/demo-scenarios.md`](docs/demo-scenarios.md)

### Proje yapısı

```
tmmt-assembly-monitor/
├── backend/          # FastAPI uygulaması, auth, REST + WebSocket
├── frontend/         # React dashboard
├── simulator/        # Montaj hattı simülasyonu
├── analytics/        # OEE, SPC, darboğaz analizi
├── docs/             # TPS eşlemesi ve demo senaryoları
└── tests/            # Analitik unit testleri
```

### Testler

```powershell
.\.venv\Scripts\python -m pytest tests/ -q
```

### Sorun giderme

| Sorun | Çözüm |
|-------|-------|
| `WinError 10013` (port 8000) | Backend zaten çalışıyor. `netstat -ano \| findstr ":8000"` ile PID bul, `Stop-Process -Id <PID> -Force` ile kapat |
| **Bağlantı yok** (frontend) | Backend'in çalıştığını doğrula: `Invoke-WebRequest http://127.0.0.1:8000/health -UseBasicParsing` |
| Boş istasyon kartları | Backend'i yeniden başlat, sayfayı `Ctrl+Shift+R` ile yenile |

### Mülakat hazırlığı

- [`docs/TPS-mapping.md`](docs/TPS-mapping.md) — Modül → TPS prensibi eşlemesi
- [`docs/demo-scenarios.md`](docs/demo-scenarios.md) — 3 demo senaryosu + konuşma metinleri
- [`docs/interview-pack.md`](docs/interview-pack.md) — CV maddesi, LinkedIn postu, video checklist

### GitHub'a yükleme

Depo henüz commit edilmediyse:

```powershell
cd tmmt-assembly-monitor

# İlk commit
git add .
git status   # .venv, tmmt.db, node_modules listede OLMAMALI
git commit -m "Initial commit: TMMT Assembly Line Digital Twin"

# GitHub'da boş repo oluştur (github.com/new), sonra:
git branch -M main
git remote add origin https://github.com/<kullanici>/<repo>.git
git push -u origin main
```

**Commit edilmemesi gerekenler** (`.gitignore` ile hariç tutulur):

- `.venv/` — Python sanal ortamı
- `tmmt.db` — yerel SQLite veritabanı (ilk çalıştırmada otomatik oluşur)
- `frontend/node_modules/` — npm paketleri
- `.vs/`, `.pytest_cache/` — IDE ve test önbelleği

Alternatif: `start-dev.bat` ile her iki servisi tek tıkla başlatabilirsiniz.

---

## EN

### Features

Six-station assembly line simulation with live OEE/SPC analytics, Andon/Jidoka handling, Kaizen tickets, quality records, and three injectable demo scenarios — packaged as an interview-ready digital twin.

### Quick start

```powershell
# Backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** — demo login: `engineer` / `engineer123`

### Stack

Python · FastAPI · React · TypeScript · Recharts · WebSocket · SQLite

See [`docs/TPS-mapping.md`](docs/TPS-mapping.md) and [`docs/demo-scenarios.md`](docs/demo-scenarios.md) for interview talking points.

---

## License

MIT — portfolio / demo project, free for learning and interview preparation. See [LICENSE](LICENSE).
