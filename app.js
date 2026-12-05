import { sections } from './booklet.js';

const key = 'vietnam-passport:' + new URL('./', location.href).pathname;
const get = id => document.getElementById(id);
const activities = sections.flatMap(section => section.items);
const defaultState = { version: 1, active: '', travellers: [] };
const blank = { done: {}, ratings: {}, notes: {}, journal: '' };
let state = defaultState;

function notify(message) {
  get('status').textContent = message;
}

function validate(data) {
  if (data?.version !== 1 || !Array.isArray(data.travellers) || data.travellers.length > 50) {
    throw new Error('Unsupported backup format.');
  }
  const seen = new Set();
  const travellers = data.travellers.map(person => {
    if (typeof person?.id !== 'string' || !/^[\w-]{1,80}$/.test(person.id) || seen.has(person.id) ||
        typeof person.name !== 'string' || !person.name.trim() || person.name.length > 60 ||
        typeof person.journal !== 'string' || person.journal.length > 50000) {
      throw new Error('Invalid traveller in backup.');
    }
    seen.add(person.id);
    function entries(record, accept) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid activity data.');
      const pairs = Object.entries(record);
      if (pairs.length > 5000 || pairs.some(([id, value]) => !/^[\w-]{1,100}$/.test(id) || !accept(value))) {
        throw new Error('Invalid activity data.');
      }
      return Object.fromEntries(pairs);
    }
    return {
      id: person.id, name: person.name, journal: person.journal,
      done: entries(person.done, value => typeof value === 'boolean'),
      ratings: entries(person.ratings, value => Number.isInteger(value) && value >= 0 && value <= 5),
      notes: entries(person.notes ?? {}, value => typeof value === 'string' && value.length <= 10000)
    };
  });
  return { version: 1, active: seen.has(data.active) ? data.active : travellers[0]?.id ?? '', travellers };
}

try {
  const saved = localStorage.getItem(key);
  if (saved) state = validate(JSON.parse(saved));
} catch {
  notify('Saved data could not be opened. You can restore a backup below.');
}

function commit(next) {
  try {
    localStorage.setItem(key, JSON.stringify(next));
    state = next;
    return true;
  } catch {
    notify('Could not save on this device. Check browser storage and try again.');
    return false;
  }
}

function update(id, change) {
  return commit({ ...state, travellers: state.travellers.map(person =>
    person.id === id ? { ...person, ...change } : person
  ) });
}

function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}

function progress(person) {
  const trackable = activities.filter(item => item.check);
  const count = trackable.filter(item => Object.hasOwn(person.done, item.id) && person.done[item.id]).length;
  get('progress').textContent = trackable.length ? count + ' of ' + trackable.length + ' activities completed' : '';
}

function render() {
  const person = state.travellers.find(traveller => traveller.id === state.active);
  const select = get('profile');
  select.replaceChildren(...state.travellers.map(traveller => new Option(traveller.name, traveller.id)));
  select.disabled = !person;
  if (!person) select.append(new Option('Add a traveller to get started', ''));
  select.value = state.active;
  get('entry').value = person?.journal ?? '';
  get('entry').disabled = !person;
  get('save').disabled = !person;
  progress(person ?? blank);

  const pages = get('pages');
  const expanded = new Set([...pages.querySelectorAll('details[open]')].map(group => group.dataset.page));
  pages.replaceChildren();
  if (!sections.length) pages.append(node('p', 'The verified booklet is awaiting import.'));
  for (const section of sections) {
    const group = node('details');
    group.dataset.page = section.page ?? section.title;
    group.open = expanded.has(group.dataset.page) || (!expanded.size && section.page === 1);
    group.append(node('summary', section.title + (section.page ? ' · ' + section.page : '')));
    for (const item of section.items) {
      const card = node('article');
      if (item.title) card.append(node('h4', item.title));
      for (const paragraph of item.paragraphs ?? []) card.append(node('p', paragraph));
      if (item.quote) {
        const quote = node('blockquote');
        quote.append(node('p', item.quote), node('footer', item.attribution));
        card.append(quote);
      }
      if (item.check) {
        const label = node('label');
        const check = node('input');
        check.type = 'checkbox';
        check.disabled = !person;
        check.checked = !!(person && Object.hasOwn(person.done, item.id) && person.done[item.id]);
        check.addEventListener('change', () => {
          const current = state.travellers.find(traveller => traveller.id === person.id);
          if (update(person.id, { done: { ...current.done, [item.id]: check.checked } })) {
            progress(state.travellers.find(traveller => traveller.id === person.id));
          } else check.checked = !check.checked;
        });
        label.append(check, 'Completed');
        card.append(label);
      }
      if (item.rate) {
        const label = node('label', 'Rating');
        const rating = node('select');
        rating.replaceChildren(...['Unrated', '★☆☆☆☆', '★★☆☆☆', '★★★☆☆', '★★★★☆', '★★★★★']
          .map((stars, value) => new Option(value ? value + ' of 5 ' + stars : stars, value)));
        rating.disabled = !person;
        rating.value = person && Object.hasOwn(person.ratings, item.id) ? person.ratings[item.id] : 0;
        rating.addEventListener('change', () => {
          const current = state.travellers.find(traveller => traveller.id === person.id);
          if (!update(person.id, { ratings: { ...current.ratings, [item.id]: Number(rating.value) } })) {
            rating.value = Object.hasOwn(current.ratings, item.id) ? current.ratings[item.id] : 0;
          }
        });
        label.append(rating);
        card.append(label);
      }
      if (item.prompt) {
        const label = node('label', item.prompt);
        const answer = node('textarea');
        answer.rows = 2;
        answer.maxLength = 10000;
        answer.disabled = !person;
        answer.value = person && Object.hasOwn(person.notes, item.id) ? person.notes[item.id] : '';
        answer.addEventListener('input', () => {
          const current = state.travellers.find(traveller => traveller.id === person.id);
          update(person.id, { notes: { ...current.notes, [item.id]: answer.value } });
        });
        label.append(answer);
        card.append(label);
      }
      group.append(card);
    }
    pages.append(group);
  }
}

get('traveller').addEventListener('submit', event => {
  event.preventDefault();
  const name = get('name').value.trim();
  if (!name) return;
  if (state.travellers.length >= 50) return notify('This device already has 50 travellers.');
  const id = crypto.randomUUID();
  if (commit({ ...state, active: id, travellers: [...state.travellers, { ...blank, id, name }] })) {
    event.target.reset();
    render();
    notify('Traveller added.');
  }
});
get('profile').addEventListener('change', event => {
  commit({ ...state, active: event.target.value });
  render();
});
get('entry').addEventListener('input', event => {
  if (state.active) update(state.active, { journal: event.target.value });
});
get('save').addEventListener('click', () => {
  if (state.active && update(state.active, { journal: get('entry').value })) notify('Journal saved on this device.');
});
get('export').addEventListener('click', () => {
  const link = node('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  link.download = 'vietnam-passport-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});
get('import').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 10_000_000) throw new Error('Backup exceeds the 10 MB limit.');
    const data = validate(JSON.parse(await file.text()));
    if (confirm('Replace all travellers on this device with this backup?') && commit(data)) {
      render();
      notify('Backup restored.');
    }
  } catch (error) {
    notify('Could not restore backup. ' + error.message);
  } finally {
    event.target.value = '';
  }
});

render();
const offline = get('offline');
if ('serviceWorker' in navigator) {
  function checkOffline() {
    if (navigator.serviceWorker.controller) offline.textContent = 'Ready to use offline';
  }
  navigator.serviceWorker.addEventListener('controllerchange', checkOffline);
  navigator.serviceWorker.register('./sw.js').then(checkOffline).catch(() => {
    offline.textContent = 'Offline setup failed. Try reopening the app online.';
  });
} else {
  offline.textContent = 'Offline setup requires HTTPS or localhost.';
}
