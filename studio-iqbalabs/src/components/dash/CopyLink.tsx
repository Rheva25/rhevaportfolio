"use client";
import { useState } from "react";

export default function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn sec"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.origin + path);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {}
      }}
    >
      {done ? "Link tersalin" : "Salin link client"}
    </button>
  );
}
