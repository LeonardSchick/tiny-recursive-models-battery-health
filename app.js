const demos = {
  hierarchy: {
    src: 'assets/videos/hrrm_refinement.mp4',
    poster: 'assets/images/hrrm_refinement.jpg',
    title: 'One forecast, three levels',
    description: 'The first ten cycles of voltage, current and temperature are used to forecast a held-out cell’s length-normalised state-of-health trajectory. The three hierarchy levels refine their predictions at different frequencies. Coloured curves show their predictions; black shows the measured trajectory.',
    label: 'HRRM forecast refinement across three hierarchy levels'
  },
  single: {
    src: 'assets/videos/hrrm_refinement_single.mp4',
    poster: 'assets/images/hrrm_refinement_single.jpg',
    title: 'Early cycle forecasting',
    description: 'The first ten cycles of voltage, current and temperature are used to forecast a length-normalised state-of-health trajectory. Blue shows the forecast refining during one forward pass; black shows the measured trajectory.',
    label: 'HRRM forecast refinement for a single held-out cell'
  },
  online: {
    src: 'assets/videos/online_prediction_reveal.mp4',
    poster: 'assets/images/online_prediction_reveal.jpg',
    title: 'Online point estimation',
    description: 'A moving window of the most recent ten cycles is used to estimate the cell’s current state of health. For held-out cells from Geslin, MIT and HUST, orange marks the input window, red the current estimate, and blue the estimates made so far.',
    label: 'Online state-of-health estimation on three held-out cells'
  }
};
const video = document.querySelector('#demo-video');
const speed = document.querySelector('#playback-rate');
const demoTabs = [...document.querySelectorAll('[data-demo]')];
const demoViewer = document.querySelector('.demo-viewer');
const demoCaption = document.querySelector('.demo-caption');
const demoTabList = document.querySelector('.demo-tabs');
function fitDemoViewer() {
  const tabSpacing = parseFloat(getComputedStyle(demoTabList).marginBottom);
  const infoHeight = demoCaption.getBoundingClientRect().height + demoTabList.getBoundingClientRect().height + tabSpacing;
  demoViewer.style.setProperty('--demo-info-height', `${Math.ceil(infoHeight)}px`);
}
const demoLayoutObserver = new ResizeObserver(fitDemoViewer);
demoLayoutObserver.observe(demoCaption);
demoLayoutObserver.observe(demoTabList);
function selectDemo(name, focus = false, centre = false) {
  const demo = demos[name];
  if (!demo) return;
  video.pause();
  video.poster = demo.poster;
  video.setAttribute('aria-label', demo.label);
  video.querySelector('source').src = demo.src;
  video.load();
  video.playbackRate = Number(speed.value);
  video.parentElement.classList.toggle('single', name === 'single');
  document.querySelector('#demo-title').textContent = demo.title;
  document.querySelector('#demo-description').textContent = demo.description;
  document.querySelector('#demo-panel').setAttribute('aria-labelledby', `demo-tab-${name}`);
  demoTabs.forEach(tab => {
    const selected = tab.dataset.demo === name;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected && focus) tab.focus();
  });
  fitDemoViewer();
  if (centre) requestAnimationFrame(() => centreViewer(demoViewer));
}
function tabKeyboard(event, tabs, select) {
  let index = tabs.indexOf(event.currentTarget);
  if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') index = (index - 1 + tabs.length) % tabs.length;
  else if (event.key === 'Home') index = 0;
  else if (event.key === 'End') index = tabs.length - 1;
  else return;
  event.preventDefault();
  select(tabs[index], true);
}
demoTabs.forEach(tab => {
  tab.addEventListener('click', () => selectDemo(tab.dataset.demo, false, true));
  tab.addEventListener('keydown', event => tabKeyboard(event, demoTabs, (target, focus) => selectDemo(target.dataset.demo, focus, true)));
});
speed.addEventListener('change', () => { video.playbackRate = Number(speed.value); });
// A single-cell view keeps the plot legible on a narrow screen.
if (window.matchMedia('(max-width: 620px)').matches) selectDemo('single');

const heroVideo = document.querySelector('#hero-video');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let heroVisible = true;
heroVideo.muted = true;
heroVideo.playbackRate = 6;
function updateHeroPlayback() {
  const shouldPlay = !motionPreference.matches && heroVisible && !document.hidden && video.paused;
  if (shouldPlay) heroVideo.play().catch(() => { /* Keep the poster if autoplay is unavailable. */ });
  else heroVideo.pause();
}
motionPreference.addEventListener('change', updateHeroPlayback);
new IntersectionObserver(entries => {
  heroVisible = entries[0].isIntersecting;
  updateHeroPlayback();
}).observe(document.querySelector('.hero'));
document.addEventListener('visibilitychange', updateHeroPlayback);
video.addEventListener('play', updateHeroPlayback);
video.addEventListener('pause', updateHeroPlayback);
updateHeroPlayback();

const documents = {
  presentation: {file: 'assets/documents/presentation.pdf', title: 'Master’s thesis presentation', label: 'Presentation', download: 'Leonard_Schick_Presentation.pdf'},
  thesis: {file: 'assets/documents/thesis.pdf', title: 'Exploring Tiny Recursive Models for Time-Series Regression', label: 'Master’s thesis', download: 'Leonard_Schick_Masters_Thesis.pdf'}
};
const reader = document.querySelector('#document-reader');
const viewport = document.querySelector('#pdf-viewport');
const status = document.querySelector('#reader-status');
const canvas = document.querySelector('#pdf-canvas');
const pageInput = document.querySelector('#page-number');
const previous = document.querySelector('#previous-page');
const next = document.querySelector('#next-page');
const documentTabs = [...document.querySelectorAll('[data-document]')];
const state = { name: 'presentation', page: 1, zoom: 1, pdf: null, request: 0, render: 0, renderTask: null, active: false };
const documentCache = new Map();
let libraryPromise;
let resizeTimer;
function pdfLibrary() {
  return libraryPromise ??= import('./assets/vendor/pdfjs/pdf.mjs').then(pdfjs => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('./assets/vendor/pdfjs/pdf.worker.mjs', import.meta.url).href;
    return pdfjs;
  });
}
function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
  viewport.setAttribute('aria-busy', 'true');
}
function setDocumentLinks() {
  const doc = documents[state.name];
  document.querySelector('#document-open').href = doc.file;
  const download = document.querySelector('#document-download');
  download.href = doc.file;
  download.download = doc.download;
  document.querySelector('#document-caption').textContent = doc.title;
  document.querySelector('#document-panel').setAttribute('aria-labelledby', state.name);
  documentTabs.forEach(tab => {
    const selected = tab.dataset.document === state.name;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
}
function updateControls() {
  pageInput.value = String(state.page);
  pageInput.max = state.pdf ? String(state.pdf.numPages) : '1';
  document.querySelector('#page-count').textContent = state.pdf ? String(state.pdf.numPages) : '—';
  previous.disabled = !state.pdf || state.page <= 1;
  next.disabled = !state.pdf || state.page >= state.pdf.numPages;
  document.querySelector('#zoom-out').disabled = state.zoom <= .75;
  document.querySelector('#zoom-in').disabled = state.zoom >= 2.5;
}
async function renderPage() {
  if (!state.pdf) return;
  const renderId = ++state.render;
  const pdf = state.pdf;
  const number = state.page;
  const zoom = state.zoom;
  updateControls();
  showStatus(`Loading page ${number}…`);
  // PDF.js does not allow concurrent render tasks on the same canvas.
  const oldTask = state.renderTask;
  if (oldTask) {
    oldTask.cancel();
    try { await oldTask.promise; } catch { /* A cancelled render is expected during navigation. */ }
  }
  if (renderId !== state.render) return;
  try {
    const page = await pdf.getPage(number);
    if (renderId !== state.render) return;
    const base = page.getViewport({scale: 1});
    const style = getComputedStyle(viewport);
    const paddingX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
    const paddingY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const width = Math.max(1, viewport.clientWidth - paddingX - 2);
    const height = Math.max(1, viewport.clientHeight - paddingY - 2);
    const cssScale = Math.min(width / base.width, height / base.height) * zoom;
    const display = page.getViewport({scale: cssScale});
    const density = Math.min(window.devicePixelRatio || 1, 2);
    const rendered = page.getViewport({scale: cssScale * density});
    canvas.width = Math.floor(rendered.width);
    canvas.height = Math.floor(rendered.height);
    canvas.style.width = `${Math.floor(display.width)}px`;
    canvas.style.height = `${Math.floor(display.height)}px`;
    canvas.setAttribute('aria-label', `${documents[state.name].label}, page ${number} of ${pdf.numPages}`);
    const task = page.render({canvasContext: canvas.getContext('2d'), viewport: rendered});
    state.renderTask = task;
    await task.promise;
    if (renderId !== state.render) return;
    state.renderTask = null;
    status.hidden = true;
    viewport.setAttribute('aria-busy', 'false');
    viewport.scrollTop = 0;
    if (zoom === 1) viewport.scrollLeft = 0;
  } catch (error) {
    if (renderId !== state.render || error.name === 'RenderingCancelledException') return;
    console.error('Document page could not be rendered.', error);
    showStatus('This page could not be displayed. Please use Open PDF to read the document.');
    viewport.setAttribute('aria-busy', 'false');
  }
}
async function loadDocument(name = state.name, focus = false) {
  if (!(name in documents)) return;
  state.active = true;
  const request = ++state.request;
  ++state.render;
  if (state.renderTask) state.renderTask.cancel();
  state.name = name;
  state.page = 1;
  state.zoom = 1;
  state.pdf = null;
  setDocumentLinks();
  updateControls();
  showStatus(`Loading ${name === 'thesis' ? 'thesis' : 'presentation'}…`);
  if (focus) document.querySelector(`[data-document="${name}"]`).focus();
  try {
    if (!documentCache.has(name)) {
      documentCache.set(name, pdfLibrary().then(pdfjs => pdfjs.getDocument({
        url: new URL(documents[name].file, document.baseURI).href,
        cMapUrl: new URL('./assets/vendor/pdfjs/cmaps/', import.meta.url).href,
        cMapPacked: true,
        standardFontDataUrl: new URL('./assets/vendor/pdfjs/standard_fonts/', import.meta.url).href,
        wasmUrl: new URL('./assets/vendor/pdfjs/wasm/', import.meta.url).href,
        isEvalSupported: false
      }).promise));
    }
    const pdf = await documentCache.get(name);
    if (request !== state.request) return;
    state.pdf = pdf;
    await renderPage();
  } catch (error) {
    if (request !== state.request) return;
    documentCache.delete(name);
    console.error('Document could not be loaded.', error);
    showStatus('The preview could not load. Please use Open PDF to read the document.');
    viewport.setAttribute('aria-busy', 'false');
  }
}
function changePage(number) {
  if (!state.pdf) return;
  const requested = Number(number);
  state.page = Number.isFinite(requested) ? Math.min(state.pdf.numPages, Math.max(1, Math.trunc(requested))) : state.page;
  renderPage();
}
previous.addEventListener('click', () => changePage(state.page - 1));
next.addEventListener('click', () => changePage(state.page + 1));
pageInput.addEventListener('change', () => changePage(pageInput.value));
pageInput.addEventListener('keydown', event => { if (event.key === 'Enter') { changePage(pageInput.value); pageInput.blur(); } });
document.querySelector('#zoom-out').addEventListener('click', () => { state.zoom = Math.max(.75, state.zoom - .25); renderPage(); });
document.querySelector('#zoom-in').addEventListener('click', () => { state.zoom = Math.min(2.5, state.zoom + .25); renderPage(); });
document.querySelector('#fit-page').addEventListener('click', () => { state.zoom = 1; viewport.scrollLeft = 0; renderPage(); });
document.querySelector('#document-panel').addEventListener('keydown', event => {
  if (event.target !== event.currentTarget) return;
  if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); changePage(state.page + 1); }
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); changePage(state.page - 1); }
});
documentTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    if (state.name !== tab.dataset.document || !state.pdf) loadDocument(tab.dataset.document);
    history.replaceState(null, '', `#${tab.dataset.document}`);
  });
  tab.addEventListener('keydown', event => tabKeyboard(event, documentTabs, (target, focus) => {
    loadDocument(target.dataset.document, focus);
    history.replaceState(null, '', `#${target.dataset.document}`);
  }));
});
function centreViewer(element, animate = true) {
  const header = document.querySelector('.site-header').getBoundingClientRect().height;
  const bounds = element.getBoundingClientRect();
  const space = window.innerHeight - header;
  const top = window.scrollY + bounds.top - header - (space - bounds.height) / 2;
  const behavior = animate && !motionPreference.matches ? 'smooth' : 'instant';
  window.scrollTo({top: Math.max(0, top), behavior});
}
document.querySelectorAll('[data-open-document]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    const name = link.dataset.openDocument;
    if (state.name !== name || !state.pdf) loadDocument(name);
    history.pushState(null, '', `#${name}`);
    centreViewer(reader);
  });
});
document.querySelectorAll('a[href="#demos"]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    history.pushState(null, '', '#demos');
    centreViewer(demoViewer);
  });
});
document.querySelector('#fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (reader.requestFullscreen) await reader.requestFullscreen();
    else window.open(documents[state.name].file, '_blank', 'noopener');
  } catch { window.open(documents[state.name].file, '_blank', 'noopener'); }
});
document.addEventListener('fullscreenchange', () => {
  document.querySelector('#fullscreen').setAttribute('aria-label', document.fullscreenElement ? 'Exit document fullscreen' : 'View document fullscreen');
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderPage, 120);
});
new ResizeObserver(() => {
  if (!state.pdf) return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderPage, 160);
}).observe(viewport);
const observer = new IntersectionObserver(entries => {
  if (entries.some(entry => entry.isIntersecting)) {
    if (!state.active) loadDocument();
    observer.disconnect();
  }
}, {rootMargin: '350px'});
observer.observe(reader);
function openHash() {
  if (location.hash === '#thesis' || location.hash === '#presentation') {
    const name = location.hash.slice(1);
    if (state.name !== name || !state.pdf) loadDocument(name);
    requestAnimationFrame(() => centreViewer(reader, false));
  } else if (location.hash === '#demos') {
    requestAnimationFrame(() => centreViewer(demoViewer, false));
  }
}
window.addEventListener('popstate', openHash);
openHash();
