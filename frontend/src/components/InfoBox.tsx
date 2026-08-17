import type { ReactNode } from "react";

type InfoVariant = "info" | "tip" | "warning" | "success";

interface Props {
  variant?: InfoVariant;
  title?: string;
  children: ReactNode;
}

const labels: Record<InfoVariant, string> = {
  info: "Bilgi",
  tip: "İpucu",
  warning: "Dikkat",
  success: "Durum",
};

export function InfoBox({ variant = "info", title, children }: Props) {
  return (
    <div className={`info-box info-box--${variant}`} role="note">
      <span className="info-box__badge">{title ?? labels[variant]}</span>
      <div className="info-box__body">{children}</div>
    </div>
  );
}

interface PanelHeaderProps {
  icon?: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function PanelHeader({ icon, title, subtitle, action }: PanelHeaderProps) {
  return (
    <div className="panel-header">
      <div className="panel-header__text">
        <h2>
          {icon ? <span className="panel-icon" aria-hidden>{icon}</span> : null}
          {title}
        </h2>
        <p className="panel-subtitle">{subtitle}</p>
      </div>
      {action ? <div className="panel-header__action">{action}</div> : null}
    </div>
  );
}

interface FormFieldProps {
  label: string;
  hint: string;
  children: ReactNode;
}

export function FormField({ label, hint, children }: FormFieldProps) {
  return (
    <label className="form-field">
      <span className="form-field__label">{label}</span>
      <span className="form-field__hint">{hint}</span>
      {children}
    </label>
  );
}
