import { InfoBox, PanelHeader } from "./InfoBox";

interface Props {
  events: Array<{ station_id: string; event_type: string; message: string; andon_level: string }>;
  bottleneck?: { station_name: string; gap_seconds: number; kaizen_suggestion: string } | null;
  onResetJidoka: () => void;
}

const eventTypeLabels: Record<string, string> = {
  takt_miss: "Takt kaçırma",
  jidoka_stop: "Jidoka durdurma",
  defect_threshold: "Hata eşiği",
  spc_breach: "SPC ihlali",
  scenario: "Senaryo",
};

export function AndonPanel({ events, bottleneck, onResetJidoka }: Props) {
  return (
    <section className="panel andon-panel">
      <PanelHeader
        icon="🚨"
        title="Andon & Darboğaz"
        subtitle="Hat uyarıları, Jidoka duruşları ve sistem tarafından önerilen iyileştirmeler."
        action={
          <button type="button" className="btn-secondary" onClick={onResetJidoka} title="Jidoka durdurmasını temizleyip hattı yeniden başlatır">
            Jidoka Sıfırla
          </button>
        }
      />

      <InfoBox variant="warning">
        <strong>Andon renkleri:</strong> Yeşil = normal, Sarı = izleme gerekli, Kırmızı = anında müdahale.
        <strong> Jidoka Sıfırla</strong> yalnızca kök neden analizi yapıldıktan sonra kullanılmalıdır.
      </InfoBox>

      {bottleneck ? (
        <div className="kaizen-box">
          <div className="kaizen-box__header">
            <strong>Darboğaz tespit edildi: {bottleneck.station_name}</strong>
            <span className="gap-badge">+{bottleneck.gap_seconds}s hedefin üstünde</span>
          </div>
          <p className="kaizen-box__label">Sistem önerisi (Kaizen ticket açabilirsiniz):</p>
          <p>{bottleneck.kaizen_suggestion}</p>
        </div>
      ) : (
        <InfoBox variant="success">Şu an kritik darboğaz yok. Tüm istasyonlar hedefe yakın çalışıyor.</InfoBox>
      )}

      <h3 className="section-label">Son olaylar ({events.length})</h3>
      {!events.length ? (
        <div className="empty-state compact">Henüz olay kaydı yok. Senaryo butonlarıyla test edebilirsiniz.</div>
      ) : (
        <ul className="event-list">
          {events.slice().reverse().slice(0, 8).map((event, index) => (
            <li key={`${event.station_id}-${index}`} data-level={event.andon_level}>
              <span>{event.andon_level.toUpperCase()}</span>
              <div>
                <strong>{eventTypeLabels[event.event_type] ?? event.event_type}</strong>
                <p className="event-meta">İstasyon: {event.station_id}</p>
                <p>{event.message}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
