import { parseNote, identify, transpose, field, analyzeKey, SCALES } from './theory.js';
const $ = id => document.getElementById(id);
const NAMES = ['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const load = k => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

function tab(id) {
  document.querySelectorAll('section').forEach(s => s.classList.toggle('on', s.id === id));
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === id));
  save('tab', id);
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => tab(b.dataset.tab));

const typed = () => $('notes').value.trim().split(/[\s,]+/).filter(Boolean);
function showChord() {
  const list = typed(), notes = list.map(parseNote), on = new Set(notes.filter(Boolean).map(n => n.pc));
  [...$('keys').children].forEach((b, i) => b.setAttribute('aria-pressed', on.has(i)));
  $('neck').innerHTML = '<tr><th>Casa</th>' + [...Array(13).keys()].map(f => `<th>${f}</th>`).join('') + '</tr>' +
    $('inst').value.split(' ').map(s => `<tr><th>${s}</th>` + [...Array(13).keys()].map(f => {
      const pc = (parseNote(s).pc + f) % 12, n = notes.find(x => x?.pc === pc);
      return n ? `<td class="hit">${n.name}</td>` : '<td></td>';
    }).join('') + '</tr>').join('');
  try {
    const found = identify(list);
    $('idOut').innerHTML = found.length ? found.slice(0, 4).map((c, i) => `<div class="result">${i ? 'Outro nome: ' : ''}<b>${c.name}</b>${c.omit ? ' (sem a 5ª)' : ''}<br>Fundamental: ${c.root}. Notas: ${c.tones.join(' ')}. Intervalos: ${c.formula}.${c.inversion ? ' Baixo diferente da fundamental (inversão).' : ''}</div>`).join('')
      : `<p>${on.size < 3 ? 'Escolha pelo menos três notas diferentes.' : 'Nenhum acorde conhecido com essas notas.'}</p>`;
  } catch (e) { $('idOut').textContent = e.message; }
}
NAMES.forEach((n, pc) => {
  const b = document.createElement('button');
  b.textContent = n;
  b.onclick = () => {
    const list = typed(), rest = list.filter(x => parseNote(x)?.pc !== pc);
    $('notes').value = (rest.length < list.length ? rest : [...list, n]).join(' ');
    showChord();
  };
  $('keys').append(b);
});
$('notes').oninput = $('inst').onchange = showChord;
$('clear').onclick = () => { $('notes').value = ''; showChord(); };

function showKey() {
  save('prog', $('prog').value);
  try {
    const k = analyzeKey($('prog').value);
    $('keyOut').innerHTML = !k.length ? '<p>Digite uma progressão.</p>' :
      (k[0].score - k[1].score < 1.5 ? '<p>Ambíguo: considere a melodia e o baixo.</p>' : '<p>Estimativa pelos acordes, não uma certeza.</p>') +
      k.map(x => `<div class="result"><b>${x.name}</b><br>Escala: ${x.notes.join(' ')}<br>${x.degrees.map(esc).join('<br>')}</div>`).join('');
  } catch (e) { $('keyOut').textContent = e.message; }
}
$('prog').oninput = showKey;

for (const id of ['tonic','from','to']) $(id).innerHTML = NAMES.map(n => `<option>${n}</option>`).join('');
$('scale').innerHTML = Object.keys(SCALES).map(n => `<option>${n}</option>`).join('');
function showField() {
  $('fieldOut').innerHTML = '<table><tr><th>Grau</th><th>Acorde</th><th>Notas</th><th>Função</th></tr>' +
    field($('tonic').value, $('scale').value, $('sev').checked).map(c => `<tr><td>${c.roman}</td><td>${c.chord}</td><td>${c.tones.join(' ')}</td><td>${c.fn}</td></tr>`).join('') + '</table>';
}
$('tonic').onchange = $('scale').onchange = $('sev').onchange = showField;

function showTr() {
  const { result, bad } = transpose($('text').value, $('from').value, $('to').value);
  $('trOut').textContent = result + (bad.length ? `\n\nNão reconhecidos (mantidos): ${bad.join(', ')}` : '');
}
$('text').oninput = $('from').onchange = $('to').onchange = showTr;

$('prog').value = load('prog') || '';
tab(load('tab') || 'id'); showChord(); showKey(); showField();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
