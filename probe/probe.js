import sqlite3InitModule from './index.mjs';

const zeige = (id, zeilen) => document.getElementById(id).replaceChildren(...zeilen.flatMap(([name, wert]) => {
  const dt = document.createElement('dt'), dd = document.createElement('dd');
  dt.textContent = name; dd.textContent = wert;
  return [dt, dd];
}));

const lies = async (datei) => {
  const bytes = new Uint8Array(await datei.arrayBuffer());
  if (new TextDecoder().decode(bytes.subarray(0, 15)) !== 'SQLite format 3') throw new Error('Das ist keine SQLite-Datenbank.');
  const wal = bytes[18] === 2;
  // Im Speicher gibt es kein WAL: nur in der gelesenen Kopie auf den normalen Modus stellen
  if (wal) bytes[18] = bytes[19] = 1;
  const sqlite3 = await sqlite3InitModule();
  const db = new sqlite3.oo1.DB();
  try {
    const zeiger = sqlite3.wasm.allocFromTypedArray(bytes);
    db.checkRc(sqlite3.capi.sqlite3_deserialize(db.pointer, 'main', zeiger, bytes.length, bytes.length,
      sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE));
    const wert = (sql) => db.selectValue(sql);
    return [
      ['Ergebnis', wert('PRAGMA quick_check') === 'ok' ? 'Gelesen und in Ordnung' : 'Gelesen, Prüfung meldet Fehler'],
      ['Buchungen', String(wert('SELECT count(*) FROM transactions'))],
      ['davon mit Beleg', String(wert("SELECT count(*) FROM transactions WHERE receiptImage <> ''"))],
      ['Jahre', String(wert('SELECT group_concat(year, \', \') FROM (SELECT DISTINCT year FROM transactions ORDER BY year)') ?? '–')],
      ['Datenbank-Version', String(wert("SELECT value FROM settings WHERE key = 'schema_version'") ?? '–')],
      ['WAL-Kennung', wal ? 'ja' : 'nein'],
    ];
  } finally { db.close(); }
};

document.getElementById('datei').addEventListener('change', async (e) => {
  const datei = e.target.files[0];
  if (!datei) return;
  const kopf = [['Datei', datei.name], ['Grösse', `${(datei.size / 1048576).toFixed(1)} MB`],
    ['Geändert', new Date(datei.lastModified).toLocaleString('de-CH')]];
  zeige('ergebnis', [...kopf, ['Ergebnis', 'wird gelesen …']]);
  const start = performance.now();
  try {
    const zeilen = await lies(datei);
    zeige('ergebnis', [...kopf, ...zeilen, ['Dauer', `${((performance.now() - start) / 1000).toFixed(1)} s`]]);
  } catch (err) {
    zeige('ergebnis', [...kopf, ['Fehler', err.message]]);
  }
  e.target.value = '';
});

const geraet = async () => {
  let ablage = 'nein';
  try { await navigator.storage.getDirectory(); ablage = 'ja'; } catch { /* nicht verfügbar */ }
  zeige('geraet', [
    ['Vom Home-Bildschirm gestartet', matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'ja' : 'nein'],
    ['Privater Dateispeicher', ablage],
    ['Speicher dauerhaft zugesagt', (await navigator.storage?.persist?.()) ? 'ja' : 'nein'],
    ['Face-ID-Sperre möglich', (await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.()) ? 'ja' : 'nein'],
  ]);
};
geraet();
