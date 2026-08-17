import { useEffect, useState, type FormEvent } from "react";
import { FormField, InfoBox, PanelHeader } from "./InfoBox";

interface Props {
  stations: Array<{ id: string; name: string }>;
  token: string;
  onSubmit: (payload: { station_id: string; defect_type: string; notes: string }) => Promise<void>;
}

const defectTypes = [
  { value: "surface", label: "Yüzey hatası", hint: "Çizik, boya hatası, leke" },
  { value: "dimension", label: "Ölçü sapması", hint: "Tolerans dışı boyut" },
  { value: "assembly", label: "Montaj uyumsuzluğu", hint: "Parça eksik veya yanlış montaj" },
  { value: "electrical", label: "Elektrik test hatası", hint: "PHEV / elektrik testi başarısız" },
];

export function QualityForm({ stations, token, onSubmit }: Props) {
  const [stationId, setStationId] = useState(stations[0]?.id ?? "quality");
  const [defectType, setDefectType] = useState("surface");
  const [notes, setNotes] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (stations.length && !stations.find((s) => s.id === stationId)) {
      setStationId(stations[0].id);
    }
  }, [stations, stationId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSubmit({ station_id: stationId, defect_type: defectType, notes });
    setNotes("");
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  const selectedDefect = defectTypes.find((d) => d.value === defectType);

  return (
    <section className="panel">
      <PanelHeader
        icon="✅"
        title="Kalite Kaydı"
        subtitle="Tespit edilen hataları kayıt altına alın — Jidoka ve SPC analizleri için veri oluşturur."
      />

      <InfoBox variant="info">
        <strong>Ne zaman kullanılır?</strong> Operatör veya kalite teknisyeni hat üzerinde fiziksel hata tespit ettiğinde.
        Not alanına parça numarası, lot, gözlem detayı yazın. Örn:{" "}
        <em>&quot;Sol kapı panelinde 2mm çizik, lot #4821&quot;</em>
      </InfoBox>

      {!token ? (
        <InfoBox variant="warning">
          Kayıt göndermek için <strong>giriş yapmanız</strong> gerekir.
        </InfoBox>
      ) : null}

      {saved ? (
        <InfoBox variant="success">Kalite kaydı başarıyla gönderildi.</InfoBox>
      ) : null}

      <form className="form-grid" onSubmit={handleSubmit}>
        <FormField
          label="Hatanın görüldüğü istasyon"
          hint="Hatanın tespit edildiği veya oluştuğu istasyonu seçin"
        >
          <select value={stationId} onChange={(e) => setStationId(e.target.value)} disabled={!token}>
            {stations.map((station) => (
              <option key={station.id} value={station.id}>{station.name}</option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Hata tipi"
          hint={selectedDefect?.hint ?? "Hata kategorisini seçin"}
        >
          <select value={defectType} onChange={(e) => setDefectType(e.target.value)} disabled={!token}>
            {defectTypes.map((type) => (
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Gözlem notları"
          hint="Parça no, lot, konum, fotoğraf referansı — ne kadar detay o kadar iyi"
        >
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sol ön kapı panelinde boya akması. Lot: 2026-0818-A. Operatör: Ali K."
            disabled={!token}
          />
        </FormField>

        <button type="submit" disabled={!token}>Hata Kaydet</button>
      </form>
    </section>
  );
}
