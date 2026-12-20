import { sections } from './booklet.js';
import { photoCredits } from './photo-credits.js';

const key = 'vietnam-passport:' + new URL('./', location.href).pathname;
const get = id => document.getElementById(id);
const activities = sections.flatMap(section => section.items);
const defaultState = { version: 1, active: '', travellers: [] };
const blank = { done: {}, ratings: {}, notes: {}, journal: '', diary: {} };
const destinations = [
  ['hanoi', 'Hanoi', 'Old Quarter, temples and water puppets', 12, 13],
  ['cat-ba', 'Cat Ba & Lan Ha Bay', 'Kayaking, islands and fishing villages', 14, 15],
  ['ha-giang', 'Ha Giang', 'Mountain passes, markets and the Loop', 16, 17],
  ['tam-coc', 'Tam Coc & Ninh Binh', 'Rice fields, caves and ancient temples', 18, 19],
  ['hoi-an', 'Hoi An', 'Lanterns, markets and the Ancient Town', 20, 21],
  ['phu-quoc', 'Phu Quoc', 'Beaches, reefs and night markets', 22, 23]
];
const directories = {
  explore: [
    ...destinations,
    ['flights', 'Flight passport', 'Seven routes and in-flight discoveries', 5, 8],
    ['vietnam', 'Vietnam at a glance', 'Country facts and the story of Vietnam', 2, 4]
  ],
  challenges: [
    ['food', 'Food passport', 'Dishes to taste and rate', 9, 11],
    ['language', 'Vietnamese', 'Words, numbers and pronunciation', 24, 28],
    ['culture', 'Cultural discoveries', 'Traditions, stories and local life', 29, 29],
    ['photos', 'Photography challenge', 'Find a story in each photograph', 30, 30],
    ['about-mum', 'About Mum', 'Questions and a photo challenge', 37, 37]
  ],
  journal: [
    ['awards', 'Trip awards', 'Favourite meals and adventures', 31, 32],
    ['reflections', 'Reflections and notes', 'People, stories and memories', 33, 36]
  ],
  home: [['intro', 'Passport introduction', '', 1, 1]]
};
const detailRoutes = new Map(Object.entries(directories).flatMap(([tab, cards]) =>
  cards.map(([id, title, description, first, last]) => [id, { tab, title, description, first, last }])
));
const tabTitles = { home: 'Home', explore: 'Explore', challenges: 'Challenges', journal: 'Journal' };
let state = defaultState;

const diaryDateLabel = new Intl.DateTimeFormat('en-AU', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
});
const today = new Date();
let diaryDate = [
  String(today.getFullYear()).padStart(4, '0'),
  String(today.getMonth() + 1).padStart(2, '0'),
  String(today.getDate()).padStart(2, '0')
].join('-');

function isDiaryDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function dateLabel(value) {
  return diaryDateLabel.format(new Date(value + 'T00:00:00Z'));
}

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
    function entries(record, accept, acceptsKey = key => /^[\w-]{1,100}$/.test(key)) {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('Invalid activity data.');
      const pairs = Object.entries(record);
      if (pairs.length > 5000 || pairs.some(([id, value]) => !acceptsKey(id) || !accept(value))) {
        throw new Error('Invalid activity data.');
      }
      return Object.fromEntries(pairs);
    }
    return {
      id: person.id, name: person.name, journal: person.journal,
      resume: detailRoutes.get(person.resume)?.tab === 'explore' ? person.resume : '',
      done: entries(person.done, value => typeof value === 'boolean'),
      ratings: entries(person.ratings, value => Number.isInteger(value) && value >= 0 && value <= 5),
      notes: entries(person.notes ?? {}, value => typeof value === 'string' && value.length <= 10000),
      diary: entries(person.diary ?? {}, value => typeof value === 'string' && value.length <= 50000, isDiaryDate)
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

function showCards(container, entries) {
  container.replaceChildren(...entries.map(([id, title, description]) => {
    const card = node('a');
    card.className = 'card';
    card.href = '#' + id;
    card.append(node('strong', title), node('span', description));
    return card;
  }));
}

function currentRoute() {
  const hash = location.hash.slice(1);
  return detailRoutes.has(hash) || Object.hasOwn(tabTitles, hash) ? hash : 'home';
}

function navigate() {
  const route = currentRoute();
  const detail = detailRoutes.get(route);
  const person = state.travellers.find(traveller => traveller.id === state.active);
  if (person && detail?.tab === 'explore' && person.resume !== route) update(person.id, { resume: route });
  render();
  window.scrollTo(0, 0);
  const heading = document.querySelector('main > section:not([hidden]) h1, main > section:not([hidden]) h2');
  heading?.focus({ preventScroll: true });
}

function renderDiaryDays(person) {
  const days = Object.keys(person?.diary ?? {}).sort().reverse();
  get('diary-days').hidden = !days.length;
  get('diary-day-list').replaceChildren(...days.map(day => {
    const item = node('li');
    const button = node('button', dateLabel(day));
    button.type = 'button';
    button.addEventListener('click', () => {
      openDiaryDate(day);
      get('diary-picker').focus();
    });
    item.append(button);
    return item;
  }));
}

function renderDiary(person) {
  get('diary-date').dateTime = diaryDate;
  get('diary-date').textContent = dateLabel(diaryDate);
  get('diary-picker').value = diaryDate;
  get('diary-prev').disabled = diaryDate === '0001-01-01';
  get('diary-next').disabled = diaryDate === '9999-12-31';
  get('entry').value = person?.diary[diaryDate] ?? '';
  get('entry').disabled = !person;
  get('save').disabled = !person;
  get('diary-no-traveller').hidden = !!person;
  get('diary-previous-notes').hidden = !person?.journal;
  get('diary-old-text').textContent = person?.journal ?? '';
  renderDiaryDays(person);
}

function openDiaryDate(value) {
  if (!isDiaryDate(value)) {
    get('diary-picker').value = diaryDate;
    return;
  }
  diaryDate = value;
  renderDiary(state.travellers.find(traveller => traveller.id === state.active));
}

function stepDiaryDate(offset) {
  const day = new Date(diaryDate + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() + offset);
  openDiaryDate(day.toISOString().slice(0, 10));
}

function saveDiary() {
  const person = state.travellers.find(traveller => traveller.id === state.active);
  if (!person) return false;
  const diary = { ...person.diary };
  const text = get('entry').value;
  if (text.trim()) diary[diaryDate] = text;
  else delete diary[diaryDate];
  if (!update(person.id, { diary })) return false;
  if (Object.hasOwn(person.diary, diaryDate) !== Object.hasOwn(diary, diaryDate)) {
    renderDiaryDays(state.travellers.find(traveller => traveller.id === person.id));
  }
  return true;
}

function render() {
  const person = state.travellers.find(traveller => traveller.id === state.active);
  const select = get('profile');
  select.replaceChildren(...state.travellers.map(traveller => new Option(traveller.name, traveller.id)));
  select.disabled = !person;
  if (!person) select.append(new Option('Add a traveller to get started', ''));
  select.value = state.active;
  progress(person ?? blank);

  const route = currentRoute();
  const detail = detailRoutes.get(route);
  const tab = detail?.tab ?? route;
  get('cover').hidden = route !== 'home';
  get('home-screen').hidden = route !== 'home';
  get('directory').hidden = !!detail || !['explore', 'challenges'].includes(tab);
  get('journal-screen').hidden = route !== 'journal';
  get('detail').hidden = !detail;
  for (const link of document.querySelectorAll('.tabs a')) {
    if (link.hash === '#' + tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const resume = detailRoutes.get(person?.resume);
  get('continue').href = resume ? '#' + person.resume : '#explore';
  get('continue').textContent = resume ? 'Continue exploring · ' + resume.title : 'Explore destinations';

  if (!get('directory').hidden) {
    get('directory-title').textContent = tabTitles[tab];
    showCards(get('cards'), directories[tab]);
  }
  if (route === 'journal') {
    renderDiary(person);
    showCards(get('journal-cards'), directories.journal);
  }

  const pages = get('pages');
  if (!detail) {
    pages.replaceChildren();
    return;
  }
  get('detail-title').textContent = detail.title;
  get('back').href = '#' + tab;
  get('back').textContent = '← ' + tabTitles[tab];
  const expanded = new Set([...pages.querySelectorAll('details[open]')].map(group => group.dataset.page));
  if (pages.dataset.route !== route) expanded.clear();
  pages.dataset.route = route;
  pages.replaceChildren();
  if (!sections.length) pages.append(node('p', 'The verified booklet is awaiting import.'));
  const destination = destinations.some(([id]) => id === route);
  if (destination) {
    const guidance = node('p', 'Suggested local visiting times. Check opening hours, holidays and conditions with your guide or venue.');
    guidance.className = 'visit-guidance';
    pages.append(guidance);
  }
  for (const section of sections.filter(page =>
    (page.page >= detail.first && page.page <= detail.last) || page.destination === route
  )) {
    const group = node('details');
    group.dataset.page = section.page ?? section.title;
    group.open = expanded.has(group.dataset.page) || (!expanded.size && section.page === detail.first);
    const label = section.title === detail.title && detail.tab === 'explore' && section.page >= 12
      ? (section.page === detail.first ? 'Activities' : 'Cultural discoveries')
      : section.title;
    group.append(node('summary', label));
    if (section.intro) group.append(node('p', section.intro));
    for (const item of section.items) {
      const card = node('article');
      if (item.title) {
        const heading = node('h4', item.title);
        if (!item.photo) {
          card.append(heading);
        } else {
          const header = node('div');
          header.className = 'activity-heading';
          const thumbnail = node('img');
          thumbnail.className = 'activity-thumbnail';
          thumbnail.src = './explore-photos/' + item.photo + '.webp';
          thumbnail.width = 60;
          thumbnail.height = 60;
          thumbnail.alt = '';
          thumbnail.title = photoCredits[item.photo].subject;
          header.append(thumbnail, heading);
          card.append(header);
        }
      }
      for (const paragraph of item.paragraphs ?? []) card.append(node('p', paragraph));
      if (item.bestTime) {
        const timing = node('div');
        timing.className = 'visit-time';
        timing.append(node('strong', 'Best time to visit'), node('span', item.bestTime));
        if (item.timeReason) timing.append(node('p', item.timeReason));
        card.append(timing);
      }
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
        const stars = node('div');
        stars.className = 'stars';
        stars.setAttribute('role', 'group');
        stars.setAttribute('aria-label', 'Stars for ' + item.title);
        let score = person && Object.hasOwn(person.ratings, item.id) ? person.ratings[item.id] : 0;

        function showScore() {
          for (const [index, button] of Array.from(stars.children).entries()) {
            const value = index + 1;
            button.firstChild.textContent = value <= score ? '★' : '☆';
            button.setAttribute('aria-pressed', String(value === score));
          }
        }

        for (let value = 1; value <= 5; value++) {
          const button = node('button');
          button.type = 'button';
          button.disabled = !person;
          button.setAttribute('aria-label', value + (value === 1 ? ' star' : ' stars'));
          const symbol = node('span');
          symbol.setAttribute('aria-hidden', 'true');
          button.append(symbol);
          button.addEventListener('click', () => {
            const current = state.travellers.find(traveller => traveller.id === person.id);
            const next = score === value ? 0 : value;
            if (update(person.id, { ratings: { ...current.ratings, [item.id]: next } })) {
              score = next;
              showScore();
            }
          });
          stars.append(button);
        }

        showScore();
        card.append(stars);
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
    if (section.sources?.length) {
      const credits = node('div');
      credits.className = 'visit-sources';
      credits.append(node('strong', 'Destination guides'));
      const list = node('ul');
      for (const source of section.sources) {
        const entry = node('li');
        const link = node('a', source.label);
        link.href = source.url;
        entry.append(link);
        list.append(entry);
      }
      credits.append(list);
      group.append(credits);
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
get('diary-picker').addEventListener('change', event => openDiaryDate(event.target.value));
get('diary-prev').addEventListener('click', () => stepDiaryDate(-1));
get('diary-next').addEventListener('click', () => stepDiaryDate(1));
get('entry').addEventListener('input', saveDiary);
get('save').addEventListener('click', () => {
  if (saveDiary()) notify('Diary page saved on this device.');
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

for (const credit of Object.values(photoCredits)) {
  const entry = node('li');
  const source = node('a', credit.subject);
  source.href = credit.source;
  const license = node(credit.licenseUrl ? 'a' : 'span', credit.license);
  if (credit.licenseUrl) license.href = credit.licenseUrl;
  entry.append(source, ' · ' + credit.author + ' · ', license);
  get('photo-credits').append(entry);
}

window.addEventListener('hashchange', navigate);
navigate();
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
