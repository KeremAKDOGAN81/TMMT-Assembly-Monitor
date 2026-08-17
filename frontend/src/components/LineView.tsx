import type { Station } from "../api";
import { InfoBox, PanelHeader } from "./InfoBox";

const statusColors: Record<string, string> = {
  running: "#22c55e",
  idle: "#94a3b8",
  down: "#f59e0b",
  jidoka_stop: "#ef4444",
};

const statusLabels: Record<string, string> = {
  running: "Çalışıyor",
  idle: "Beklemede",
  down: "Arızalı",
  jidoka_stop: "Jidoka Durdurma",
};

const andonColors: Record<string, string> = {
  green: "#22c55e",
  yellow: "#f59e0b",
  red: "#ef4444",
};

const andonLabels: Record<string, string> = {
  green: "Normal",
  yellow: "Uyarı",
  red: "Acil",
};

interface Props {
  stations: Station[];
  lineRunning?: boolean;
  unitsCompleted?: number;
}

export function LineView({ stations, lineRunning, unitsCompleted }: Props) {
  return (
    <section className="panel line-view">
      <PanelHeader
        icon="🏭"
        title="Montaj Hattı"
        subtitle="6 istasyonlu sanal üretim hattının anlık durumu. Kart kenar rengi Andon seviyesini gösterir."
      />

      <InfoBox variant="info">
        <strong>Ne görüyorsunuz?</strong> Her kart bir istasyonu temsil eder.{" "}
        <em>Cycle</em> gerçek/hedef çevrim süresini, <em>Defect rate</em> hata oranını,{" "}
        <em>Downtime</em> duruş süresini gösterir. Veriler WebSocket ile saniyede güncellenir.
      </InfoBox>

      <div className="line-summary">
        <div className="summary-chip">
          <span>Hat durumu</span>
          <strong className={lineRunning ? "text-green" : "text-red"}>
            {lineRunning === undefined ? "—" : lineRunning ? "Çalışıyor" : "Durduruldu"}
          </strong>
        </div>
        <div className="summary-chip">
          <span>Tamamlanan ünite</span>
          <strong>{unitsCompleted ?? "—"}</strong>
        </div>
        <div className="summary-chip">
          <span>İstasyon sayısı</span>
          <strong>{stations.length || "—"}</strong>
        </div>
      </div>

      <div className="legend-row">
        <span><i className="dot dot--green" /> Yeşil Andon — Normal</span>
        <span><i className="dot dot--amber" /> Sarı Andon — İzle</span>
        <span><i className="dot dot--red" /> Kırmızı Andon — Müdahale</span>
      </div>

      <div className="station-grid">
        {!stations.length ? (
          <div className="empty-state">
            <strong>Canlı veri bekleniyor…</strong>
            <p>Backend çalışıyorsa birkaç saniye içinde istasyon kartları görünür.</p>
          </div>
        ) : null}
        {stations.map((station) => (
          <article
            key={station.id}
            className="station-card"
            style={{ borderColor: andonColors[station.andon_level ?? "green"] }}
          >
            <div className="station-top">
              <div>
                <h3>{station.name}</h3>
                <span className="station-andon">
                  Andon: {andonLabels[station.andon_level ?? "green"] ?? station.andon_level}
                </span>
              </div>
              <span
                className="status-pill"
                style={{ backgroundColor: statusColors[station.status] ?? "#64748b" }}
                title={station.status}
              >
                {statusLabels[station.status] ?? station.status}
              </span>
            </div>
            <dl>
              <div>
                <dt>Çevrim süresi</dt>
                <dd>{station.last_cycle_time}s / {station.target_cycle_time}s hedef</dd>
              </div>
              <div>
                <dt>İşlenen ünite</dt>
                <dd>{station.units_processed}</dd>
              </div>
              <div>
                <dt>Hata oranı</dt>
                <dd>{(station.defect_rate * 100).toFixed(1)}%</dd>
              </div>
              <div>
                <dt>Duruş süresi</dt>
                <dd>{station.downtime_seconds}s</dd>
              </div>
            </dl>
            {station.checklist?.length ? (
              <div className="checklist">
                <strong>PHEV Kontrol Listesi</strong>
                <ul>
                  {station.checklist.slice(0, 3).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
