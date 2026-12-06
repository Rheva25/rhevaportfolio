"use client";
import { clearSampleAction, seedSampleAction } from "@/app/actions/founder";
import { ActionButton } from "./ui";

export default function SampleButtons({ has }: { has: boolean }) {
  return has ? (
    <ActionButton action={clearSampleAction} className="btn sec" confirm="Hapus semua project contoh beserta aktivitas dan emailnya?" confirmLabel="Ya, hapus">
      Hapus data contoh
    </ActionButton>
  ) : (
    <ActionButton action={seedSampleAction} className="btn sec">
      Isi data contoh
    </ActionButton>
  );
}
