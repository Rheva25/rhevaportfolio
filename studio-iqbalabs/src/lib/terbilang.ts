// Angka menjadi kalimat rupiah, untuk kuitansi: 17355960 -> "Tujuh belas juta tiga ratus ... rupiah".
const S = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];

function say(n: number): string {
  if (n < 12) return S[n];
  if (n < 20) return say(n - 10) + " belas";
  if (n < 100) return say(Math.floor(n / 10)) + " puluh" + (n % 10 ? " " + say(n % 10) : "");
  if (n < 200) return "seratus" + (n % 100 ? " " + say(n % 100) : "");
  if (n < 1000) return say(Math.floor(n / 100)) + " ratus" + (n % 100 ? " " + say(n % 100) : "");
  if (n < 2000) return "seribu" + (n % 1000 ? " " + say(n % 1000) : "");
  if (n < 1_000_000) return say(Math.floor(n / 1000)) + " ribu" + (n % 1000 ? " " + say(n % 1000) : "");
  if (n < 1_000_000_000) return say(Math.floor(n / 1_000_000)) + " juta" + (n % 1_000_000 ? " " + say(n % 1_000_000) : "");
  if (n < 1_000_000_000_000) return say(Math.floor(n / 1_000_000_000)) + " miliar" + (n % 1_000_000_000 ? " " + say(n % 1_000_000_000) : "");
  return say(Math.floor(n / 1_000_000_000_000)) + " triliun" + (n % 1_000_000_000_000 ? " " + say(n % 1_000_000_000_000) : "");
}

export function terbilang(n: number): string {
  const v = Math.round(Math.abs(n));
  if (v === 0) return "Nol rupiah";
  const t = say(v);
  return t.charAt(0).toUpperCase() + t.slice(1) + " rupiah";
}
