// Saca las notas exactas (altura, inicio en segundos, duración, mano) de partituras MusicXML del proyecto.
const fs = require('fs');
const DIR = require('path').join(__dirname, '../../public/contenido/partituras/');
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function parse(file) {
  const xml = fs.readFileSync(DIR + file + '.musicxml', 'utf8');
  if (xml.includes('<repeat')) throw new Error('tiene repeticiones: ' + file);
  let divisions = 1;
  let tempo = 80;
  let cursor = 0; // en negras
  const notes = [];
  const open = new Map();
  const beats = Number(/<beats>(\d+)<\/beats>/.exec(xml)?.[1] ?? 4);
  const beatType = Number(/<beat-type>(\d+)<\/beat-type>/.exec(xml)?.[1] ?? 4);
  const tokens = xml.matchAll(/<divisions>(\d+)<\/divisions>|<sound tempo="([\d.]+)"|<backup>\s*<duration>(\d+)<\/duration>|<forward>\s*<duration>(\d+)<\/duration>|<note\b[^>]*>(.*?)<\/note>/gs);
  let previousStart = 0;
  for (const m of tokens) {
    if (m[1]) divisions = Number(m[1]);
    else if (m[2]) tempo = Number(m[2]);
    else if (m[3]) cursor -= Number(m[3]) / divisions;
    else if (m[4]) cursor += Number(m[4]) / divisions;
    else {
      const body = m[5];
      if (body.includes('<grace')) continue;
      const duration = Number(/<duration>(\d+)<\/duration>/.exec(body)?.[1] ?? 0) / divisions;
      const chord = body.includes('<chord');
      const start = chord ? previousStart : cursor;
      if (!chord) {
        previousStart = cursor;
        cursor += duration;
      }
      const pitch = /<step>([A-G])<\/step>\s*(?:<alter>(-?\d)<\/alter>\s*)?<octave>(\d)<\/octave>/.exec(body);
      if (!pitch) continue;
      const midi = (Number(pitch[3]) + 1) * 12 + PC[pitch[1]] + Number(pitch[2] ?? 0);
      const staff = Number(/<staff>(\d)<\/staff>/.exec(body)?.[1] ?? 1);
      const tieStop = /<tie type="stop"/.test(body);
      const tieStart = /<tie type="start"/.test(body);
      const key = midi + '|' + staff;
      if (tieStop && open.has(key)) {
        const note = open.get(key);
        note.beats += duration;
        if (!tieStart) open.delete(key);
        continue;
      }
      const note = { midi, startBeats: start, beats: duration, hand: staff === 2 ? 'left' : 'right' };
      notes.push(note);
      if (tieStart) open.set(key, note);
    }
  }
  notes.sort((a, b) => a.startBeats - b.startBeats || a.midi - b.midi);
  return { file, tempo, beats, beatType, notes };
}

module.exports = { parse };
if (require.main === module) {
  for (const f of process.argv.slice(2)) {
    const p = parse(f);
    const last = p.notes.at(-1);
    console.log(`${f}: ${p.notes.length} notas, ${p.tempo} BPM, ${p.beats}/${p.beatType}, ${Math.round(((last.startBeats + last.beats) * 60) / p.tempo)} s, altura ${Math.min(...p.notes.map((n) => n.midi))}–${Math.max(...p.notes.map((n) => n.midi))}, izq ${p.notes.filter((n) => n.hand === 'left').length}`);
  }
}
