export const id = {
  language: "Bahasa",
  title: "64 petak. Dua raja. Satu pemenang.",
  play: "Main",
  pause: "Jeda",
  paused: "Dijeda",
  resume: "Lanjutkan",
  home: "Beranda",
  rematch: "Main lagi",
  retry: "Ulangi pulau",
  copy: "Salin hasil",
  copied: "Tersalin!",
  round: "Ronde",
  tiles: "Petak",
  island: "Pulau",
  opponent: "Bot",
  you: "Giliranmu",
  thinking: "Giliran Hitam",
  win: "Kamu menang!",
  lose: "Kamu kalah",
  draw: "Seri",
  knight: "Kuda Terakhir",
  captures: "Tangkapan",
  lost: "Bidakmu jatuh",
  critical: "Runtuh setelah giliran Hitam",
  white: "Putih",
  black: "Hitam",
  hint: "Pilih bidak, lalu ketuk petak yang menyala.",
  countdown: (n: number) => "Runtuh dalam " + n + " ronde",
  pass: (who: string) => who + " tidak bisa bergerak. Giliran dilewati.",
  result: (king: string, captured: boolean, at: string, round: number) =>
    "Raja " +
    king +
    (captured ? " tertangkap" : " jatuh") +
    " di " +
    at +
    " pada ronde " +
    round +
    ".",
  both: (a: string, b: string, n: number) =>
    "Kedua raja jatuh di " + a + " dan " + b + " pada ronde " + n + ".",
  pieces: {
    p: "Pion",
    k: "Raja",
    n: "Kuda",
    q: "Menteri",
    r: "Benteng",
    b: "Gajah",
  },
};
export type Labels = typeof id;
