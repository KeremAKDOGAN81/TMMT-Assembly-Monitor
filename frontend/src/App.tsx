import { useEffect, useMemo, useState } from "react";
import {
  applyScenario,
  closeKaizen,
  createKaizen,
  createQuality,
  fetchKaizen,
  login,
  getWsBase,
  resetJidoka,
  type DashboardData,
  type KaizenTicket,
} from "./api";
import { AndonPanel } from "./components/AndonPanel";
import { InfoBox } from "./components/InfoBox";
import { KaizenPanel } from "./components/KaizenPanel";
import { LineView } from "./components/LineView";
import { MetricsCharts } from "./components/MetricsCharts";
import { QualityForm } from "./components/QualityForm";
import "./App.css";

const SCENARIOS = [
  {
    id: "bottleneck" as const,
    label: "Darboğaz",
    desc: "Montaj istasyonunu yavaşlatır — OEE düşer, darboğaz paneli aktifleşir",
  },
  {
    id: "jidoka" as const,
    label: "Jidoka",
    desc: "Kalite istasyonunda otomatik duruş — kırmızı Andon tetiklenir",
  },
  {
    id: "spc_drift" as const,
    label: "SPC Sapması",
    desc: "Boya istasyonunda hata oranı artar — SPC grafiği limit dışına çıkar",
  },
];

function App() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [tickets, setTickets] = useState<KaizenTicket[]>([]);
  const [token, setToken] = useState<string>(() => localStorage.getItem("tmmt_token") ?? "");
  const [username, setUsername] = useState("engineer");
  const [password, setPassword] = useState("engineer123");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  const stations = dashboard?.snapshot.stations ?? [];
  const lineOee = dashboard?.oee.line;

  useEffect(() => {
    fetchKaizen().then(setTickets).catch(() => setTickets([]));
  }, []);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout>;

    function connect() {
      if (!active) return;
      socket = new WebSocket(getWsBase());

      socket.onopen = () => {
        if (!active) return;
        setConnected(true);
        socket?.send("ready");
      };

      socket.onmessage = (event) => {
        if (!active) return;
        const payload = JSON.parse(event.data);
        if (payload.type === "dashboard") setDashboard(payload.data);
      };

      socket.onclose = () => {
        if (!active) return;
        setConnected(false);
        retryTimer = setTimeout(connect, 2000);
      };

      socket.onerror = () => {
        if (!active) return;
        setConnected(false);
      };
    }

    connect();

    return () => {
      active = false;
      clearTimeout(retryTimer);
      socket?.close();
    };
  }, []);

  async function handleLogin() {
    try {
      const result = await login(username, password);
      setToken(result.access_token);
      localStorage.setItem("tmmt_token", result.access_token);
      setError("");
    } catch {
      setError("Giriş başarısız. engineer / engineer123 deneyin.");
    }
  }

  function handleLogout() {
    setToken("");
    localStorage.removeItem("tmmt_token");
  }

  async function handleCreateKaizen(payload: { title: string; description: string; station_id: string }) {
    if (!token) return setError("Kaizen işlemleri için giriş yapmalısınız.");
    await createKaizen(token, payload);
    setTickets(await fetchKaizen());
    setError("");
  }

  async function handleCloseKaizen(ticketId: number) {
    if (!token) return;
    await closeKaizen(token, ticketId);
    setTickets(await fetchKaizen());
  }

  async function handleQuality(payload: { station_id: string; defect_type: string; notes: string }) {
    if (!token) return setError("Kalite kaydı için giriş yapmalısınız.");
    await createQuality(token, payload);
    setError("");
  }

  const stationOptions = useMemo(
    () => stations.map((station) => ({ id: station.id, name: station.name })),
    [stations],
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">TMMT</div>
          <div>
            <p className="eyebrow">Assembly Line Digital Twin</p>
            <h1>Montaj Hattı İzleme Paneli</h1>
          </div>
        </div>

        <div className="status-bar">
          <span className={`status-pill-live ${connected ? "live" : "offline"}`}>
            {connected ? "Canlı bağlantı" : "Bağlantı yok"}
          </span>
          {token ? (
            <span className="status-pill-user">Giriş: {username}</span>
          ) : (
            <span className="status-pill-user muted-user">Misafir modu</span>
          )}
        </div>
      </header>

      {showGuide ? (
        <section className="guide-banner">
          <div className="guide-banner__content">
            <h2>Hızlı Başlangıç</h2>
            <ol className="guide-steps">
              <li><strong>İzle</strong> — Montaj hattı kartları ve OEE metrikleri otomatik güncellenir</li>
              <li><strong>Test et</strong> — Demo senaryolarından birini tetikleyerek sistemi deneyin</li>
              <li><strong>Giriş yap</strong> — engineer / engineer123 ile Kaizen ve kalite kaydı açın</li>
              <li><strong>Müdahale et</strong> — Andon uyarılarına göre ticket açın veya Jidoka sıfırlayın</li>
            </ol>
          </div>
          <button type="button" className="btn-ghost" onClick={() => setShowGuide(false)} aria-label="Rehberi kapat">
            ✕
          </button>
        </section>
      ) : (
        <button type="button" className="guide-toggle" onClick={() => setShowGuide(true)}>
          Rehberi göster
        </button>
      )}

      <section className="control-panel panel">
        <div className="control-panel__section">
          <h2 className="control-title">Demo Senaryoları</h2>
          <p className="control-desc">Sanal hatta yapay sorun tetikleyerek dashboard&apos;u test edin.</p>
          <div className="scenario-grid">
            {SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                className="scenario-card"
                onClick={() => applyScenario(scenario.id)}
              >
                <strong>{scenario.label}</strong>
                <span>{scenario.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="control-panel__divider" />

        <div className="control-panel__section">
          <h2 className="control-title">Kullanıcı Girişi</h2>
          <p className="control-desc">Kaizen ticket ve kalite kaydı için mühendis hesabıyla giriş yapın.</p>
          <InfoBox variant="tip">
            Demo hesaplar: <strong>engineer</strong>/engineer123 · <strong>operator</strong>/operator123 · <strong>admin</strong>/admin123
          </InfoBox>
          <div className="login-row">
            <label className="login-field">
              <span>Kullanıcı adı</span>
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="engineer" />
            </label>
            <label className="login-field">
              <span>Şifre</span>
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="••••••••" />
            </label>
            {token ? (
              <button type="button" className="btn-secondary" onClick={handleLogout}>Çıkış</button>
            ) : (
              <button type="button" onClick={handleLogin}>Giriş Yap</button>
            )}
          </div>
        </div>
      </section>

      {error ? <div className="error-banner" role="alert">{error}</div> : null}

      <main className="dashboard-grid">
        <LineView
          stations={stations}
          lineRunning={dashboard?.snapshot.line_running}
          unitsCompleted={dashboard?.snapshot.units_completed}
        />
        {lineOee ? (
          <MetricsCharts
            oeePercent={lineOee.oee_percent}
            availability={lineOee.availability}
            performance={lineOee.performance}
            quality={lineOee.quality}
            spcPoints={dashboard?.spc.xbar ?? []}
            outOfControlCount={dashboard?.spc.summary.out_of_control_count}
          />
        ) : (
          <section className="panel">
            <InfoBox variant="info">OEE verileri yükleniyor… Backend&apos;in çalıştığından emin olun.</InfoBox>
          </section>
        )}
        <AndonPanel
          events={dashboard?.snapshot.events ?? []}
          bottleneck={dashboard?.bottleneck.bottleneck}
          onResetJidoka={() => resetJidoka()}
        />
        <KaizenPanel
          tickets={tickets}
          stations={stationOptions}
          token={token}
          onCreate={handleCreateKaizen}
          onClose={handleCloseKaizen}
        />
        <QualityForm stations={stationOptions} token={token} onSubmit={handleQuality} />
      </main>

      <footer className="site-footer">
        <p>TMMT Assembly Monitor — Toyota Production System (TPS) dijital ikiz demo uygulaması</p>
        <div className="footer-legend">
          <span><strong>JIT</strong> Takt zamanı</span>
          <span><strong>Jidoka</strong> Otomatik durdurma</span>
          <span><strong>Andon</strong> Görsel uyarı</span>
          <span><strong>Kaizen</strong> Sürekli iyileştirme</span>
          <span><strong>OEE</strong> Ekipman verimliliği</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
