import { useEffect, useState, type FormEvent } from "react";
import type { KaizenTicket } from "../api";
import { FormField, InfoBox, PanelHeader } from "./InfoBox";

interface Props {
  tickets: KaizenTicket[];
  stations: Array<{ id: string; name: string }>;
  token: string;
  onCreate: (payload: { title: string; description: string; station_id: string }) => Promise<void>;
  onClose: (ticketId: number) => Promise<void>;
}

export function KaizenPanel({ tickets, stations, token, onCreate, onClose }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stationId, setStationId] = useState(stations[0]?.id ?? "assembly");

  useEffect(() => {
    if (stations.length && !stations.find((s) => s.id === stationId)) {
      setStationId(stations[0].id);
    }
  }, [stations, stationId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onCreate({ title, description, station_id: stationId });
    setTitle("");
    setDescription("");
  }

  const openCount = tickets.filter((t) => t.status === "open").length;

  return (
    <section className="panel">
      <PanelHeader
        icon="🔧"
        title="Kaizen Kayıtları"
        subtitle="Sürekli iyileştirme önerilerini kaydedin, takip edin ve tamamlayınca kapatın."
      />

      <InfoBox variant="info">
        <strong>Kaizen nedir?</strong> Toyota&apos;da &quot;sürekli iyileştirme&quot; anlamına gelir.
        Darboğaz veya Andon uyarısı gördüğünüzde burada ticket açın. Örnek başlık:{" "}
        <em>&quot;Montaj cycle time SMED analizi&quot;</em>
      </InfoBox>

      {!token ? (
        <InfoBox variant="warning">
          Ticket açmak için sağ üstten <strong>giriş yapmanız</strong> gerekir. Demo: engineer / engineer123
        </InfoBox>
      ) : null}

      <form className="form-grid" onSubmit={handleSubmit}>
        <FormField
          label="Başlık"
          hint="Kısa ve net — ne iyileştirilecek? Örn: 'Boya istasyonu SPC sapması'"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Montaj istasyonu cycle time iyileştirmesi"
            required
            disabled={!token}
          />
        </FormField>

        <FormField
          label="İlgili istasyon"
          hint="İyileştirmenin uygulanacağı hat bölümünü seçin"
        >
          <select value={stationId} onChange={(e) => setStationId(e.target.value)} disabled={!token}>
            {stations.map((station) => (
              <option key={station.id} value={station.id}>{station.name}</option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Açıklama / Aksiyon planı"
          hint="Ne yapılacak, kim sorumlu, beklenen sonuç — detaylı yazın"
        >
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Operatör hareket analizi yapılacak. SMED ile setup süresi 30s azaltılacak. Sorumlu: üretim mühendisi."
            required
            disabled={!token}
          />
        </FormField>

        <button type="submit" disabled={!token}>Ticket Aç</button>
      </form>

      <h3 className="section-label">
        Açık kayıtlar ({openCount}) · Toplam {tickets.length}
      </h3>

      {!tickets.length ? (
        <div className="empty-state compact">Henüz Kaizen kaydı yok. İlk iyileştirme önerinizi yukarıdan ekleyin.</div>
      ) : (
        <ul className="ticket-list">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <div>
                <strong>{ticket.title}</strong>
                <p>{ticket.description}</p>
                <span>
                  {ticket.station_id} · {ticket.status === "open" ? "Açık" : "Kapalı"} · {ticket.created_by}
                </span>
              </div>
              {ticket.status === "open" ? (
                <button type="button" onClick={() => onClose(ticket.id)} disabled={!token} title="İyileştirme tamamlandığında kapatın">
                  Kapat
                </button>
              ) : (
                <span className="closed-badge">Tamamlandı</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
