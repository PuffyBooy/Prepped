/**
 * MP3-Stücke sauber aneinanderhängen.
 *
 * ElevenLabs liefert jede Zeile als eigene MP3-Datei. Am Anfang kann ein ID3-Tag und ein „Xing“/„Info“-Rahmen stehen,
 * der die Länge DIESES Stücks angibt. Hängt man die Stücke einfach hintereinander, lesen Safari und Firefox die Länge
 * aus dem ersten Rahmen: Der ganze Podcast scheint dann nur so lang wie die erste Zeile – Zeitanzeige, Kapitel und
 * Springen stimmen nicht. Darum behalten wir nur die reinen Audio-Rahmen und zählen die Dauer genau aus.
 */

const BITRATE_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BITRATE_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const ABTASTRATE: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

type Rahmen = { laenge: number; sekunden: number; kopf: boolean };

/** Ein MPEG-Audio-Layer-III-Rahmen an Stelle i, oder null */
function rahmenLesen(b: Buffer, i: number): Rahmen | null {
  if (i + 4 > b.length || b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null;
  const version = (b[i + 1] >> 3) & 3; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
  const schicht = (b[i + 1] >> 1) & 3; // 1 = Layer III
  const br = b[i + 2] >> 4;
  const sr = (b[i + 2] >> 2) & 3;
  if (version === 1 || schicht !== 1 || br === 0 || br === 15 || sr === 3) return null;
  const v1 = version === 3;
  const bitrate = (v1 ? BITRATE_V1 : BITRATE_V2)[br] * 1000;
  const rate = ABTASTRATE[version][sr];
  const fuell = (b[i + 2] >> 1) & 1;
  const laenge = Math.floor(((v1 ? 144 : 72) * bitrate) / rate) + fuell;
  if (laenge < 24 || i + laenge > b.length) return null;
  const proben = v1 ? 1152 : 576;
  // Xing/Info steht direkt nach den Seiteninfos, VBRI immer an Stelle 36
  const mono = (b[i + 3] >> 6) === 3;
  const seite = v1 ? (mono ? 17 : 32) : mono ? 9 : 17;
  const marke = b.toString("latin1", i + 4 + seite, i + 8 + seite);
  const kopf = marke === "Xing" || marke === "Info" || b.toString("latin1", i + 36, i + 40) === "VBRI";
  return { laenge, sekunden: proben / rate, kopf };
}

/** Größe eines ID3v2-Tags an Stelle i (0, wenn keiner da ist) */
function id3Laenge(b: Buffer, i: number) {
  if (i + 10 > b.length || b.toString("latin1", i, i + 3) !== "ID3") return 0;
  const groesse = ((b[i + 6] & 0x7f) << 21) | ((b[i + 7] & 0x7f) << 14) | ((b[i + 8] & 0x7f) << 7) | (b[i + 9] & 0x7f);
  return 10 + groesse + (b[i + 5] & 0x10 ? 10 : 0);
}

/**
 * Nur die Audio-Rahmen behalten (ohne ID3-Tags und Xing/Info/VBRI-Rahmen) und die Dauer genau zählen.
 * `teile`: Dauer der einzelnen Stücke – ein neues Stück beginnt bei jedem Tag/Kopf-Rahmen (für alte, schon
 * zusammengeklebte Dateien).
 */
export function mp3Saeubern(b: Buffer): { daten: Buffer; sekunden: number; teile: number[] } {
  const stuecke: Buffer[] = [];
  const teile: number[] = [];
  let sekunden = 0;
  let aktuell = 0;
  let neuesStueck = false;
  const stueckEnde = () => {
    if (aktuell > 0) teile.push(aktuell);
    aktuell = 0;
  };
  let i = 0;
  while (i < b.length) {
    const tag = id3Laenge(b, i);
    if (tag) {
      i += tag;
      neuesStueck = true;
      continue;
    }
    // ID3v1 am Ende eines Stücks
    if (b.toString("latin1", i, i + 3) === "TAG" && i + 128 <= b.length) {
      i += 128;
      continue;
    }
    const r = rahmenLesen(b, i);
    if (!r) {
      i++; // Müll überspringen, bis wieder ein Rahmen kommt
      continue;
    }
    if (r.kopf) neuesStueck = true;
    else {
      if (neuesStueck) stueckEnde();
      neuesStueck = false;
      stuecke.push(b.subarray(i, i + r.laenge));
      sekunden += r.sekunden;
      aktuell += r.sekunden;
    }
    i += r.laenge;
  }
  stueckEnde();
  return { daten: Buffer.concat(stuecke), sekunden, teile };
}

/** Hat die Datei am Anfang einen ID3-Tag oder Kopf-Rahmen? (dann ist sie noch nicht gesäubert) */
export function mp3HatKopf(anfang: Buffer) {
  if (id3Laenge(anfang, 0)) return true;
  const r = rahmenLesen(anfang, 0);
  return Boolean(r?.kopf);
}
