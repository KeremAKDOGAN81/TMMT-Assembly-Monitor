import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { InfoBox, PanelHeader } from "./InfoBox";

interface Props {
  oeePercent: number;
  availability: number;
  performance: number;
  quality: number;
  spcPoints: Array<{ index: number; value: number; ucl: number; lcl: number; center: number; out_of_control: boolean }>;
  outOfControlCount?: number;
}

export function MetricsCharts({ oeePercent, availability, performance, quality, spcPoints, outOfControlCount }: Props) {
  const metrics = [
    { key: "availability", label: "Kullanılabilirlik", hint: "Hat ne kadar çalışıyor?", value: availability * 100 },
    { key: "performance", label: "Performans", hint: "Hedef hıza ne kadar yakın?", value: performance * 100 },
    { key: "quality", label: "Kalite", hint: "Hatasız üretim oranı", value: quality * 100 },
  ];

  return (
    <section className="panel metrics-panel">
      <PanelHeader
        icon="📊"
        title="OEE & SPC Analitiği"
        subtitle="Overall Equipment Effectiveness — hat verimliliğinin üç bileşeni ve istatistiksel proses kontrolü."
      />

      <InfoBox variant="tip">
        <strong>OEE nedir?</strong> Kullanılabilirlik × Performans × Kalite. %85+ dünya klası, %60 altı iyileştirme gerektirir.
        Kırmızı kesikli çizgiler SPC grafiğinde kontrol limitlerini (UCL/LCL) gösterir; çizgi dışına taşan noktalar proses sapmasıdır.
      </InfoBox>

      <div className="metrics-grid">
        <div className="metric-card hero">
          <span>Toplam OEE (Hat)</span>
          <strong>{oeePercent.toFixed(1)}%</strong>
          <p className="metric-hint">Üretim verimliliğinin tek göstergesi</p>
        </div>
        {metrics.map((item) => (
          <div key={item.key} className="metric-card">
            <span>{item.label}</span>
            <strong>{item.value.toFixed(1)}%</strong>
            <p className="metric-hint">{item.hint}</p>
          </div>
        ))}
        <div className="chart-card">
          <div className="chart-card__header">
            <h3>SPC X-bar Grafiği (Boya istasyonu)</h3>
            {outOfControlCount !== undefined ? (
              <span className={`chart-badge ${outOfControlCount > 0 ? "chart-badge--warn" : "chart-badge--ok"}`}>
                {outOfControlCount > 0 ? `${outOfControlCount} limit dışı nokta` : "Proses kontrol altında"}
              </span>
            ) : null}
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={spcPoints}>
              <XAxis dataKey="index" stroke="#64748b" tick={{ fill: "#94a3b8", fontSize: 12 }} label={{ value: "Ölçüm no", position: "insideBottom", offset: -2, fill: "#64748b" }} />
              <YAxis stroke="#64748b" tick={{ fill: "#94a3b8", fontSize: 12 }} label={{ value: "Değer", angle: -90, position: "insideLeft", fill: "#64748b" }} />
              <Tooltip
                contentStyle={{ background: "#151c2c", border: "1px solid #243044", borderRadius: 8, color: "#f1f5f9" }}
                labelStyle={{ color: "#94a3b8" }}
                formatter={(value) => [typeof value === "number" ? value.toFixed(2) : value, "Ölçüm"]}
              />
              <ReferenceLine y={spcPoints[0]?.ucl ?? 0} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "UCL", fill: "#ef4444", fontSize: 11 }} />
              <ReferenceLine y={spcPoints[0]?.center ?? 0} stroke="#64748b" label={{ value: "Merkez", fill: "#64748b", fontSize: 11 }} />
              <ReferenceLine y={spcPoints[0]?.lcl ?? 0} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "LCL", fill: "#ef4444", fontSize: 11 }} />
              <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} dot={false} name="Ölçüm" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
