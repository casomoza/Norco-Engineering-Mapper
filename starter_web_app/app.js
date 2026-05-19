// Starter web app (no build step).
// Loads JSON from /data and renders a term-by-term map with GE 'Choose 1' blocks.

const STATUS = document.getElementById('status');
const MAP = document.getElementById('map');
const META = document.getElementById('programMeta');

// Temporary selections only (reset on refresh)
const selections = new Map();

function setStatus(msg) {
  STATUS.textContent = msg;
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
}

function badgeClass(category) {
  const c = (category || '').toLowerCase();
  if (c.includes('core')) return 'core';
  if (c.includes('choice')) return 'choice';
  if (c.includes('ge')) return 'ge';
  return '';
}

function prettyCategory(category) {
  if (!category) return 'Course';
  if (category === 'GE_CHOICE') return 'GE (Choice)';
  return category;
}

function buildCourseCard(item, courses, geChoices) {
  const courseId = item.courseId;
  const category = item.category;
  const course = courses[courseId];

  const isChoice = category === 'GE_CHOICE' && item.choiceRef && geChoices[item.choiceRef];
  const geChoiceData = isChoice ? geChoices[item.choiceRef] : null;

  const title = course?.title || '(Title not found)';
  const units = course?.units != null ? `${course.units} units` : '';

  const headerTitle = isChoice ? geChoiceData.label : title;
  const badge = `<span class="badge ${badgeClass(category)}">${escapeHtml(prettyCategory(category))}</span>`;

  let body = '';
  if (!isChoice) {
    body = `
      <div class="card-body">
        <div>${escapeHtml(units)}</div>
      </div>`;
  }

  let choiceUI = '';
  if (isChoice) {
    const choiceKey = geChoiceData.choiceKey;
    const selectedCourseId = selections.get(choiceKey) || '';

    const available = geChoiceData.available || [];
    const unavailable = geChoiceData.unavailable || [];
    const previewCount = geChoiceData.previewCount ?? 5;

    const chosenLabel = selectedCourseId
      ? (available.find(o => o.courseId === selectedCourseId)?.label || '')
      : '';

    const searchId = `search_${choiceKey}`;
    const selectId = `select_${choiceKey}`;

    const optionsHtml = (items) => items.map(o => {
      const selected = selectedCourseId === o.courseId ? 'selected' : '';
      return `<option value="${escapeHtml(o.courseId)}" ${selected}>${escapeHtml(o.label)}</option>`;
    }).join('');

    const chosenHtml = chosenLabel
      ? `<div class="small"><strong>Selected:</strong> ${escapeHtml(chosenLabel)}</div>`
      : `<div class="small">No selection yet (temporary).</div>`;

    const remaining = Math.max(0, unavailable.length - previewCount);

    const summaryText = remaining > 0
      ? `Not yet available (show ${remaining} more)`
      : 'Not yet available';

    const renderList = (list) => `<ul>${list.map(x => `<li>${escapeHtml(x.label)}</li>`).join('')}</ul>`;

    choiceUI = `
      <div class="choice-box">
        ${chosenHtml}
        <div class="choice-row" style="margin-top:8px">
          <input id="${searchId}" type="search" placeholder="Search available options…" aria-label="Search available options" />
          <select id="${selectId}" aria-label="Choose one option">
            <option value="">Select one…</option>
            ${optionsHtml(available)}
          </select>
        </div>
        <div class="small" style="margin-top:6px">Available options shown as local course code + title.</div>

        <details class="unavailable">
          <summary>${escapeHtml(summaryText)}</summary>
          ${renderList(unavailable)}
          <div class="counsel">${escapeHtml(geChoiceData.counselingMessage || '')}</div>
        </details>
      </div>`;
  }

  return `
    <article class="card">
      <div class="card-head">
        <div>
          <div class="card-code">${escapeHtml(courseId)}</div>
          <div class="card-title">${escapeHtml(headerTitle)}</div>
        </div>
        ${badge}
      </div>
      ${body}
      ${choiceUI}
    </article>`;
}

function wireChoiceHandlers(geChoices) {
  Object.values(geChoices).forEach(choice => {
    const search = document.getElementById(`search_${choice.choiceKey}`);
    const select = document.getElementById(`select_${choice.choiceKey}`);
    if (!search || !select) return;

    function rebuildOptions() {
      const q = search.value.trim().toLowerCase();
      const current = selections.get(choice.choiceKey) || '';
      const available = choice.available || [];
      const filtered = q
        ? available.filter(o => (o.label||'').toLowerCase().includes(q) || (o.courseId||'').toLowerCase().includes(q))
        : available;

      const html = [`<option value="">Select one…</option>`].concat(
        filtered.map(o => {
          const selected = current === o.courseId ? 'selected' : '';
          return `<option value="${escapeHtml(o.courseId)}" ${selected}>${escapeHtml(o.label)}</option>`;
        })
      );
      select.innerHTML = html.join('');
    }

    search.addEventListener('input', rebuildOptions);

    select.addEventListener('change', () => {
      const v = select.value || '';
      if (v) selections.set(choice.choiceKey, v);
      else selections.delete(choice.choiceKey);
      render(window.__DATA);
    });

    rebuildOptions();
  });
}

function render(data) {
  window.__DATA = data;
  const { program, terms, programMap, courses, geChoices } = data;

  META.innerHTML = `
    <div><strong>${escapeHtml(program.programName)}</strong></div>
    <div>${escapeHtml(program.catalogYear)} • Fall start • 16-week Fall/Spring, 6-week Winter/Summer</div>`;

  const mapByTerm = new Map((programMap || []).map(t => [t.termId, t.courses]));

  const termCards = (terms || []).slice()
    .sort((a,b) => (a.termOrder||0) - (b.termOrder||0))
    .map(t => {
      const list = (mapByTerm.get(t.termId) || []).slice()
        .sort((a,b) => (a.sequenceOrder||0) - (b.sequenceOrder||0));

      const cards = list.map(item => buildCourseCard(item, courses, geChoices)).join('');

      return `
        <section class="term">
          <div class="term-header">
            <div class="term-title">${escapeHtml(t.termLabel)}</div>
            <div class="term-sub">${escapeHtml(t.termType)} • ${escapeHtml(String(t.durationWeeks))} weeks</div>
          </div>
          <div class="course-list">${cards || '<div class="small">No courses listed.</div>'}</div>
        </section>`;
    }).join('');

  MAP.innerHTML = termCards;
  wireChoiceHandlers(geChoices || {});
}

async function main() {
  try {
    setStatus('Loading program data…');
    const res = await fetch('./data/bundle.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`Failed to load bundle.json (${res.status})`);
    const data = await res.json();
    setStatus('');
    render(data);
  } catch (e) {
    console.error(e);
    setStatus('Could not load data. Run a local server (see README).');
  }
}

main();
