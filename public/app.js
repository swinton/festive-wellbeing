import { personnelOutcome } from './hui.js';

const byId = id => document.getElementById(id);
const preview = byId('preview');
const statusLine = byId('status');
const submit = byId('submit');
const retake = byId('retake');
const pick = byId('pick');
const result = byId('result');
const labels = {
  completeness: 'Completeness',
  mapping: 'Colour placement',
  palette: 'Authorised palette',
  craftsmanship: 'Craftsmanship'
};
let photo;

function showMode(mode) {
  byId('mode').textContent = mode === 'mock' ? 'Mock · fixed example grade' :
    mode === 'ollama' ? 'AI · Ollama' : 'Service unconfirmed';
}

fetch('/health').then(response => response.json())
  .then(data => showMode(data.mode)).catch(() => showMode());

function reset() {
  photo = null;
  URL.revokeObjectURL(preview.src);
  preview.removeAttribute('src');
  preview.hidden = submit.hidden = retake.hidden = result.hidden = true;
  pick.hidden = false;
  submit.textContent = 'Assess my tree';
  statusLine.textContent = '';
  byId('camera').focus();
}
retake.onclick = reset;

for (const input of pick.querySelectorAll('input')) {
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 8388608) {
      statusLine.textContent = 'Please choose a JPEG, PNG or WebP up to 8 MiB.';
      return;
    }
    pick.hidden = true;
    preview.src = URL.createObjectURL(file);
    try {
      await preview.decode();
    } catch {
      reset();
      statusLine.textContent = 'We could not open that photo. Please choose another.';
      return;
    }
    const {naturalWidth: w, naturalHeight: h} = preview;
    if (Math.min(w,h) < 128 || w*h > 25000000) {
      reset();
      statusLine.textContent = 'Please choose at least 128 pixels each way, up to 25 megapixels.';
      return;
    }
    photo = file;
    preview.hidden = submit.hidden = retake.hidden = false;
    statusLine.textContent = '';
    submit.focus();
  };
}

function display(data) {
  const graded = data.evidence === 'sufficient';
  if (!graded && data.evidence !== 'insufficient') throw new Error();
  showMode(data.mode);
  const outcome = graded ? personnelOutcome(data.score) : null;
  byId('outcome').textContent = graded ?
    'Human Utility Index (HUI) · ' + data.score + '/100' : 'A clearer view, please';
  byId('personnel').hidden = !graded;
  byId('grade').textContent = graded ?
    (data.mode === 'mock' ? 'Example grade ' : 'Grade ') + data.grade : '';
  byId('classification').textContent = outcome?.classification ?? '';
  byId('decision').textContent = outcome?.decision ?? '';
  byId('feedback').textContent = data.feedback;
  const scores = byId('scores');
  scores.replaceChildren();
  if (graded) {
    for (const [key,label] of Object.entries(labels)) {
      const row = document.createElement('div');
      row.append(document.createElement('dt'),document.createElement('dd'));
      row.firstChild.textContent = label;
      row.lastChild.textContent = data.scores[key] + '%';
      scores.append(row);
    }
  }
  byId('notes').replaceChildren(...data.observations.map(note => {
    const li = document.createElement('li');
    li.textContent = note;
    return li;
  }));
  submit.hidden = true;
  statusLine.textContent = '';
  result.hidden = false;
  result.focus();
}

byId('form').onsubmit = async event => {
  event.preventDefault();
  if (!photo || submit.disabled) return;
  submit.disabled = retake.disabled = true;
  statusLine.textContent = 'The Centre is considering your tree. Please take a moment for yourself.';
  const body = new FormData();
  body.append('image', photo, 'tree');
  try {
    const response = await fetch('/verify', {method:'POST', body, signal:AbortSignal.timeout(180000)});
    const data = await response.json();
    if (response.ok) display(data);
    else statusLine.textContent = data.error || 'Assessment unavailable. Please try again.';
  } catch {
    statusLine.textContent = 'We could not complete the assessment. Please try again.';
  } finally {
    submit.disabled = retake.disabled = false;
    if (!submit.hidden) submit.textContent = 'Try again';
  }
};
