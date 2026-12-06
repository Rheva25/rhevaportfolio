import type { Settings } from "./types";
import { DEFAULT_NUMBERING, normalizeNumbering } from "./numfmt";

export const DEFAULT_SETTINGS: Settings = {
  site: {
    whatsapp: "",
    priceShow: false,
    priceNote: { id: "", en: "" },
    tiers: [],
  },
  todos: [],
  intake: { open: true, closedNote: { id: "", en: "" } },
  content: { catalog: { services: [], features: [], budgets: [] }, emails: {}, clauses: { id: [], en: [] } },
  business: { name: "Iqbalabs", address: "", npwp: "", phone: "", signoff: "Rheva\nIqbalabs" },
  rate: 650000,
  contingencyPct: 12,
  ppnPct: 11,
  weeklyCapacity: 30,
  monthlyTarget: 25000000,
  proposalValidDays: 14,
  revisionLimit: 0,
  invoiceDueDays: 7,
  plans: [
    { id: "30-40-30", label: "3 termin (30-40-30)", splits: [30, 40, 30] },
    { id: "50-50", label: "2 termin (50-50)", splits: [50, 50] },
    { id: "25x4", label: "4 termin (25 x 4)", splits: [25, 25, 25, 25] },
  ],
  defaultPlanId: "30-40-30",
  bank: { name: "", account: "", holder: "" },
  notifyEmail: "",
  ai: {
    autoAnalyze: true,
    autoAck: true,
    autoEstimateChanges: true,
    draftUpdates: true,
    notes: "",
  },
  counter: { year: new Date().getFullYear(), n: 0 },
  numbering: DEFAULT_NUMBERING,
};

export function withDefaults(s: Partial<Settings> | undefined): Settings {
  const base = structuredClone(DEFAULT_SETTINGS);
  if (!s) return base;
  return {
    ...base,
    ...s,
    site: { ...base.site, ...(s.site ?? {}), priceNote: { ...base.site.priceNote, ...(s.site?.priceNote ?? {}) }, tiers: s.site?.tiers ?? base.site.tiers },
    todos: s.todos ?? [],
    intake: { ...base.intake, ...(s.intake ?? {}), closedNote: { ...base.intake.closedNote, ...(s.intake?.closedNote ?? {}) } },
    content: {
      catalog: {
        services: s.content?.catalog?.services ?? [],
        features: s.content?.catalog?.features ?? [],
        budgets: s.content?.catalog?.budgets ?? [],
      },
      emails: { ...(s.content?.emails ?? {}) },
      clauses: { id: s.content?.clauses?.id ?? [], en: s.content?.clauses?.en ?? [] },
    },
    business: { ...base.business, ...(s.business ?? {}) },
    bank: { ...base.bank, ...(s.bank ?? {}) },
    ai: { ...base.ai, ...(s.ai ?? {}) },
    counter: { ...base.counter, ...(s.counter ?? {}) },
    numbering: normalizeNumbering(s.numbering),
    plans: s.plans && s.plans.length ? s.plans : base.plans,
  };
}
