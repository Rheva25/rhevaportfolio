"use client";
export default function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="pb" onClick={() => window.print()}>
      {label}
    </button>
  );
}
