import React from "react";

function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

export function Card({ className = "", ...props }) {
  return <section className={cx("card", className)} {...props} />;
}

export function CardHeader({ className = "", ...props }) {
  return <div className={cx("card-header", className)} {...props} />;
}

export function CardTitle({ className = "", ...props }) {
  return <h2 className={cx("card-title", className)} {...props} />;
}

export function CardContent({ className = "", ...props }) {
  return <div className={cx("card-content", className)} {...props} />;
}

export function Input({ className = "", ...props }) {
  return <input className={cx("input", className)} {...props} />;
}

export function Textarea({ className = "", ...props }) {
  return <textarea className={cx("textarea", className)} {...props} />;
}

export function Label({ className = "", ...props }) {
  return <label className={cx("label", className)} {...props} />;
}

export function Button({ className = "", variant = "primary", ...props }) {
  return <button className={cx("button", `button-${variant}`, className)} {...props} />;
}

export function Banner({ tone = "neutral", children }) {
  return <div className={cx("banner", `banner-${tone}`)}>{children}</div>;
}
