const CATALOG_URL = '/data/model-catalog.json';
const ROOM_WIDTH = 20;
const ROOM_HEIGHT = 14;
const FEATURED_IDS = [1702, 1711, 1814, 2196, 1742, 1491, 1701, 2026, 1744, 1728, 19379, 19377];
const CATEGORY_NAMES = {
  furniture: 'Furnitur',
  'tables-and-chairs': 'Meja & kursi',
  'doors-and-windows': 'Pintu & jendela',
  'household-items': 'Rumah tangga',
  lights: 'Pencahayaan',
  'interior-objects': 'Interior',
};

const $ = (id) => document.getElementById(id);
const state = {
  catalog: null,
  modelById: new Map(),
  project: { name: 'Modern Apartment 01', interiorId: 1, worldId: 0 },
  scene: [],
  selectedUid: null,
  category: 'all',
  query: '',
  shown: 8,
  zoom: 100,
  grid: true,
  snap: true,
  tool: 'select',
  history: [],
  future: [],
};

let toastTimer;
let drag = null;

function toast(message) {
  const element = $('toast');
  element.textContent = message;
  element.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('visible'), 3000);
}

function markChanged() {
  $('savedIndicator').lastChild.textContent = ' Perubahan belum disimpan';
}

function snapshot() {
  return {
    scene: structuredClone(state.scene),
    project: structuredClone(state.project),
    selectedUid: state.selectedUid,
  };
}

function restoreSnapshot(value) {
  state.scene = structuredClone(value.scene);
  state.project = structuredClone(value.project);
  state.selectedUid = value.selectedUid;
  renderAll();
  markChanged();
}

function commitMutation(change) {
  state.history.push(snapshot());
  if (state.history.length > 60) state.history.shift();
  state.future = [];
  change();
  renderAll();
  markChanged();
}

function undo() {
  if (!state.history.length) return;
  state.future.push(snapshot());
  restoreSnapshot(state.history.pop());
}

function redo() {
  if (!state.future.length) return;
  state.history.push(snapshot());
  restoreSnapshot(state.future.pop());
}

function makeImage(model, className) {
  const wrap = document.createElement('span');
  wrap.className = className;
  const image = document.createElement('img');
  image.src = model.imageUrl;
  image.alt = `Pratinjau model ${model.id}`;
  image.loading = 'lazy';
  image.onerror = () => {
    image.remove();
    wrap.textContent = '◇';
  };
  wrap.append(image);
  return wrap;
}

function cleanLabel(model) {
  if (model.description) return model.description;
  return model.name.replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
}

function shapeFor(model) {
  const name = `${model.name} ${model.description ?? ''}`.toLowerCase();
  if (/sofa|couch|seating/.test(name)) return 'sofa';
  if (/bed|bunk/.test(name)) return 'bed';
  if (/door/.test(name)) return 'door';
  if (/lamp|light|shade/.test(name)) return 'lamp';
  if (/shelf|bookcase|cabinet/.test(name)) return 'shelf';
  if (/chair|stool/.test(name)) return 'chair';
  if (/table|desk/.test(name)) return 'table';
  return 'generic';
}

function seedScene() {
  const seeds = [
    [1702, 'Sofa', 5.0, 4.2, 0, 0],
    [1814, 'Meja kopi', 6.2, 7.4, 0, 0],
    [1711, 'Kursi', 11.0, 5.8, 0, -16],
    [2196, 'Lampu', 3.2, 9.9, 0, 0],
    [1742, 'Rak buku', 16.4, 3.2, 0, 0],
    [1491, 'Pintu', 18.7, 11.2, 0, 90],
  ];
  state.scene = seeds.filter(([id]) => state.modelById.has(id)).map(([modelId, label, x, y, z, rz], index) => ({
    uid: `seed-${index + 1}`, modelId, label, x, y, z, rx: 0, ry: 0, rz,
  }));
  state.selectedUid = state.scene[0]?.uid ?? null;
}

function filteredModels() {
  if (!state.catalog) return [];
  const query = state.query.trim().toLowerCase();
  const models = state.catalog.models.filter((model) => {
    if (!model.categoryIds.includes('interior-objects')) return false;
    if (state.category !== 'all' && !model.categoryIds.includes(state.category)) return false;
    return !query || String(model.id).includes(query) || model.name.toLowerCase().includes(query) || (model.description ?? '').toLowerCase().includes(query);
  });
  if (!query && state.category === 'all') {
    const rank = new Map(FEATURED_IDS.map((id, index) => [id, index]));
    models.sort((a, b) => (rank.get(a.id) ?? 9999) - (rank.get(b.id) ?? 9999) || a.id - b.id);
  }
  return models;
}

function renderCatalog() {
  const models = filteredModels();
  const result = $('catalogResults');
  result.replaceChildren();
  $('resultCount').textContent = models.length.toLocaleString('id-ID');
  $('catalogCount').textContent = state.catalog?.models.length.toLocaleString('id-ID') ?? '…';
  $('interiorCount').textContent = state.catalog?.categories.find((category) => category.id === 'interior-objects')?.modelCount.toLocaleString('id-ID') ?? '…';
  for (const model of models.slice(0, state.shown)) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'catalog-card';
    card.title = `Tambahkan model ${model.id} ke scene`;
    card.append(makeImage(model, 'catalog-card-image'));
    const body = document.createElement('span');
    body.className = 'catalog-card-body';
    const title = document.createElement('strong');
    title.textContent = cleanLabel(model);
    const id = document.createElement('small');
    id.textContent = `ID ${model.id} · ${CATEGORY_NAMES[state.category] ?? 'Interior'}`;
    body.append(title, id);
    const plus = document.createElement('span');
    plus.className = 'catalog-card-add';
    plus.textContent = '+';
    card.append(body, plus);
    card.addEventListener('click', () => addObject(model));
    result.append(card);
  }
  if (!models.length) {
    const empty = document.createElement('div');
    empty.className = 'catalog-empty';
    empty.textContent = 'Tidak ada model yang cocok. Coba nama, ID, atau kategori lain.';
    result.append(empty);
  }
  $('loadMoreButton').hidden = models.length <= state.shown;
  document.querySelectorAll('.category-button').forEach((button) => button.classList.toggle('active', button.dataset.category === state.category));
}

function addObject(model) {
  const offset = (state.scene.length % 5) * 0.6;
  const uid = crypto.randomUUID();
  commitMutation(() => {
    state.scene.push({ uid, modelId: model.id, label: cleanLabel(model), x: 9 + offset, y: 7 + offset, z: 0, rx: 0, ry: 0, rz: 0 });
    state.selectedUid = uid;
  });
  toast(`Model ${model.id} ditambahkan ke scene`);
}

function selectedObject() {
  return state.scene.find((object) => object.uid === state.selectedUid) ?? null;
}

function selectObject(uid) {
  state.selectedUid = uid;
  document.querySelectorAll('.scene-item').forEach((element) => element.classList.toggle('selected', element.dataset.uid === uid));
  renderLayers();
  renderInspector();
}

function renderScene() {
  const container = $('sceneObjects');
  container.replaceChildren();
  for (const object of state.scene) {
    const model = state.modelById.get(object.modelId);
    if (!model) continue;
    const item = document.createElement('div');
    item.className = `scene-item${object.uid === state.selectedUid ? ' selected' : ''}`;
    item.dataset.uid = object.uid;
    item.dataset.shape = shapeFor(model);
    item.style.left = `${object.x / ROOM_WIDTH * 100}%`;
    item.style.top = `${object.y / ROOM_HEIGHT * 100}%`;
    item.style.setProperty('--rotation', `${object.rz}deg`);
    item.title = `${object.label} · ID ${object.modelId}`;
    item.setAttribute('role', 'button');
    item.setAttribute('tabindex', '0');
    item.setAttribute('aria-label', `Pilih dan geser ${object.label}, ID ${object.modelId}`);
    const label = document.createElement('span');
    label.className = 'scene-item-label';
    label.textContent = object.label;
    item.append(label);
    item.addEventListener('pointerdown', (event) => startDrag(event, object, item));
    item.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectObject(object.uid); } });
    container.append(item);
  }
  $('sceneCount').textContent = String(state.scene.length);
}

function startDrag(event, object, element) {
  if (event.button !== 0) return;
  event.preventDefault();
  selectObject(object.uid);
  const room = $('sceneRoom').getBoundingClientRect();
  drag = { uid: object.uid, startX: event.clientX, startY: event.clientY, x: object.x, y: object.y, room, before: snapshot(), moved: false };
  element.setPointerCapture(event.pointerId);
  element.addEventListener('pointermove', moveDrag);
  element.addEventListener('pointerup', endDrag, { once: true });
  element.addEventListener('pointercancel', endDrag, { once: true });
}

function moveDrag(event) {
  if (!drag || this.dataset.uid !== drag.uid) return;
  const object = selectedObject();
  if (!object) return;
  const deltaX = (event.clientX - drag.startX) / drag.room.width * ROOM_WIDTH;
  const deltaY = (event.clientY - drag.startY) / drag.room.height * ROOM_HEIGHT;
  const step = state.snap ? 0.5 : 0.1;
  object.x = Math.abs(deltaX) < 0.001 ? drag.x : Math.min(ROOM_WIDTH, Math.max(0, Math.round((drag.x + deltaX) / step) * step));
  object.y = Math.abs(deltaY) < 0.001 ? drag.y : Math.min(ROOM_HEIGHT, Math.max(0, Math.round((drag.y + deltaY) / step) * step));
  this.style.left = `${object.x / ROOM_WIDTH * 100}%`;
  this.style.top = `${object.y / ROOM_HEIGHT * 100}%`;
  drag.moved = drag.moved || object.x !== drag.x || object.y !== drag.y;
  $('posX').value = object.x.toFixed(1);
  $('posY').value = object.y.toFixed(1);
}

function endDrag() {
  if (!drag) return;
  this.removeEventListener('pointermove', moveDrag);
  if (drag.moved) {
    state.history.push(drag.before);
    state.future = [];
    renderLayers();
    markChanged();
  }
  drag = null;
}

function renderLayers() {
  const list = $('layerList');
  list.replaceChildren();
  for (const object of state.scene) {
    const model = state.modelById.get(object.modelId);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `layer-item${object.uid === state.selectedUid ? ' active' : ''}`;
    const icon = document.createElement('span');
    icon.className = 'layer-mini';
    icon.textContent = { sofa: '▱', table: '◉', chair: '▢', lamp: '✧', shelf: '▤', door: '▥', bed: '▣' }[shapeFor(model)] ?? '◇';
    const text = document.createElement('span');
    text.className = 'layer-text';
    const title = document.createElement('strong');
    title.textContent = object.label;
    const id = document.createElement('small');
    id.textContent = `ID ${object.modelId}`;
    text.append(title, id);
    button.append(icon, text);
    button.addEventListener('click', () => selectObject(object.uid));
    list.append(button);
  }
}

function renderInspector() {
  const object = selectedObject();
  $('selectedDetails').hidden = !object;
  $('emptySelection').hidden = Boolean(object);
  if (!object) return;
  const model = state.modelById.get(object.modelId);
  $('selectedThumbnail').replaceChildren(makeImage(model, 'selected-thumbnail-image'));
  $('selectedName').textContent = object.label;
  $('selectedModelId').textContent = `ID ${object.modelId}`;
  $('selectedSource').href = model.sourceUrl;
  $('selectedSize').textContent = `${model.length.toFixed(2)} × ${model.width.toFixed(2)} × ${model.height.toFixed(2)} m`;
  $('selectedCategory').textContent = model.categoryIds.filter((id) => id !== 'interior-objects').map((id) => CATEGORY_NAMES[id]).find(Boolean) ?? 'Interior';
  for (const [inputId, field] of [['posX','x'], ['posY','y'], ['posZ','z'], ['rotX','rx'], ['rotY','ry'], ['rotZ','rz']]) {
    $(inputId).value = object[field].toFixed(field.startsWith('r') ? 0 : 1);
  }
}

function renderProject() {
  $('projectName').value = state.project.name;
  $('interiorId').value = state.project.interiorId;
  $('worldId').value = state.project.worldId;
  $('topProjectName').textContent = state.project.name;
}

function renderToolbar() {
  $('undoButton').disabled = state.history.length === 0;
  $('redoButton').disabled = state.future.length === 0;
  $('viewport').classList.toggle('no-grid', !state.grid);
  $('gridButton').classList.toggle('active', state.grid);
  $('gridButton').setAttribute('aria-pressed', String(state.grid));
  $('snapButton').classList.toggle('active', state.snap);
  $('snapButton').setAttribute('aria-pressed', String(state.snap));
  $('selectTool').classList.toggle('active', state.tool === 'select');
  $('moveTool').classList.toggle('active', state.tool === 'move');
  $('sceneRoom').style.transform = `scale(${state.zoom / 100})`;
  $('zoomLabel').textContent = `${state.zoom}%`;
}

function renderAll() {
  renderCatalog();
  renderScene();
  renderLayers();
  renderInspector();
  renderProject();
  renderToolbar();
}

function setInspectorTab(tab) {
  const isObject = tab === 'object';
  $('objectPanel').hidden = !isObject;
  $('projectPanel').hidden = isObject;
  $('objectTab').classList.toggle('active', isObject);
  $('projectTab').classList.toggle('active', !isObject);
  $('objectTab').setAttribute('aria-selected', String(isObject));
  $('projectTab').setAttribute('aria-selected', String(!isObject));
}

function duplicateSelected() {
  const selected = selectedObject();
  if (!selected) return;
  const copy = { ...selected, uid: crypto.randomUUID(), x: Math.min(ROOM_WIDTH, selected.x + 1), y: Math.min(ROOM_HEIGHT, selected.y + 1) };
  commitMutation(() => { state.scene.push(copy); state.selectedUid = copy.uid; });
  toast('Objek diduplikat');
}

function deleteSelected() {
  if (!selectedObject()) return;
  commitMutation(() => {
    state.scene = state.scene.filter((object) => object.uid !== state.selectedUid);
    state.selectedUid = state.scene.at(-1)?.uid ?? null;
  });
  toast('Objek dihapus dari scene');
}

function exportExample() {
  const lines = [
    '// CONTOH PROTOTIPE — koordinat denah belum dikonversi ke SA-MP',
    `// ${state.project.name} · Interior ${state.project.interiorId} · World ${state.project.worldId}`,
    '',
    ...state.scene.slice(0, 8).map((object) => `CreateDynamicObject(${object.modelId}, ${object.x.toFixed(3)}, ${object.y.toFixed(3)}, ${object.z.toFixed(3)}, ${object.rx.toFixed(3)}, ${object.ry.toFixed(3)}, ${object.rz.toFixed(3)}, ${state.project.worldId}, ${state.project.interiorId});`),
    ...(state.scene.length > 8 ? [`// ... ${state.scene.length - 8} objek lainnya`] : []),
  ];
  return lines.join('\n');
}

function saveJson() {
  const value = { prototypeVersion: 1, project: state.project, objects: state.scene };
  const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], { type: 'application/json' });
  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(blob);
  anchor.download = `${state.project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'interior-map'}-prototype.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
  $('savedIndicator').lastChild.textContent = ' JSON diunduh';
  toast('JSON prototipe berhasil diunduh');
}

async function importJson(file) {
  if (!file || file.size > 2_000_000) throw new Error('File tidak ada atau melebihi 2 MB');
  const value = JSON.parse(await file.text());
  if (value.prototypeVersion !== 1 || !Array.isArray(value.objects) || value.objects.length > 500 || !value.project) throw new Error('Format JSON prototipe tidak sesuai');
  if (typeof value.project.name !== 'string' || value.project.name.length > 70 || !Number.isInteger(value.project.interiorId) || !Number.isInteger(value.project.worldId)) throw new Error('Pengaturan proyek tidak valid');
  const ids = new Set();
  for (const object of value.objects) {
    if (typeof object.uid !== 'string' || ids.has(object.uid) || !state.modelById.has(object.modelId)) throw new Error('ID objek tidak valid atau berulang');
    ids.add(object.uid);
    if (typeof object.label !== 'string' || object.label.length > 100 || ['x','y','z','rx','ry','rz'].some((field) => !Number.isFinite(object[field]))) throw new Error('Properti objek tidak valid');
    if (object.x < 0 || object.x > ROOM_WIDTH || object.y < 0 || object.y > ROOM_HEIGHT) throw new Error('Posisi objek di luar denah');
  }
  commitMutation(() => {
    state.project = { name: value.project.name || 'Proyek tanpa nama', interiorId: value.project.interiorId, worldId: value.project.worldId };
    state.scene = value.objects.map((object) => ({ uid: object.uid, modelId: object.modelId, label: object.label, x: object.x, y: object.y, z: object.z, rx: object.rx, ry: object.ry, rz: object.rz }));
    state.selectedUid = state.scene[0]?.uid ?? null;
  });
  toast('JSON prototipe berhasil dimuat');
}

function bindEvents() {
  $('catalogSearch').addEventListener('input', (event) => { state.query = event.target.value; state.shown = 8; renderCatalog(); });
  document.querySelectorAll('.category-button').forEach((button) => button.addEventListener('click', () => { state.category = button.dataset.category; state.shown = 8; renderCatalog(); }));
  $('loadMoreButton').addEventListener('click', () => { state.shown += 12; renderCatalog(); });
  $('objectTab').addEventListener('click', () => setInspectorTab('object'));
  $('projectTab').addEventListener('click', () => setInspectorTab('project'));
  $('undoButton').addEventListener('click', undo);
  $('redoButton').addEventListener('click', redo);
  $('selectTool').addEventListener('click', () => { state.tool = 'select'; renderToolbar(); });
  $('moveTool').addEventListener('click', () => { state.tool = 'move'; renderToolbar(); toast('Seret objek pada denah untuk memindahkannya'); });
  $('gridButton').addEventListener('click', () => { state.grid = !state.grid; renderToolbar(); });
  $('snapButton').addEventListener('click', () => { state.snap = !state.snap; renderToolbar(); });
  $('zoomOut').addEventListener('click', () => { state.zoom = Math.max(80, state.zoom - 10); renderToolbar(); });
  $('zoomIn').addEventListener('click', () => { state.zoom = Math.min(130, state.zoom + 10); renderToolbar(); });
  $('dismissTip').addEventListener('click', () => { $('dismissTip').parentElement.hidden = true; });
  $('clearSelectionButton').addEventListener('click', () => selectObject(null));
  $('duplicateButton').addEventListener('click', duplicateSelected);
  $('deleteButton').addEventListener('click', deleteSelected);
  for (const [inputId, field] of [['posX','x'], ['posY','y'], ['posZ','z'], ['rotX','rx'], ['rotY','ry'], ['rotZ','rz']]) {
    $(inputId).addEventListener('change', (event) => {
      const object = selectedObject();
      if (!object) return;
      const value = Number(event.target.value);
      if (!Number.isFinite(value) || (field === 'x' && (value < 0 || value > ROOM_WIDTH)) || (field === 'y' && (value < 0 || value > ROOM_HEIGHT))) {
        toast('Nilai posisi harus berada di dalam denah'); renderInspector(); return;
      }
      if (value !== object[field]) commitMutation(() => { object[field] = value; });
    });
  }
  $('projectName').addEventListener('change', (event) => {
    const value = event.target.value.trim() || 'Proyek tanpa nama';
    if (value !== state.project.name) commitMutation(() => { state.project.name = value; });
  });
  for (const [inputId, field] of [['interiorId', 'interiorId'], ['worldId', 'worldId']]) {
    $(inputId).addEventListener('change', (event) => {
      const value = Number(event.target.value);
      if (!Number.isInteger(value) || value < -1 || value > 100000) { toast('Gunakan ID bilangan bulat dari -1 sampai 100000'); renderProject(); return; }
      if (value !== state.project[field]) commitMutation(() => { state.project[field] = value; });
    });
  }
  $('saveButton').addEventListener('click', saveJson);
  $('importButton').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async (event) => { try { await importJson(event.target.files?.[0]); } catch (error) { toast(error.message); } event.target.value = ''; });
  $('exportButton').addEventListener('click', () => { $('codePreview').textContent = exportExample(); $('exportDialog').showModal(); });
  $('closeExport').addEventListener('click', () => $('exportDialog').close());
  $('closeExportBottom').addEventListener('click', () => $('exportDialog').close());
  $('copyExport').addEventListener('click', async () => { try { await navigator.clipboard.writeText(exportExample()); toast('Contoh kode disalin'); } catch { toast('Browser tidak mengizinkan salin otomatis'); } });
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement || $('exportDialog').open) return;
    if (event.key === '/') { event.preventDefault(); $('catalogSearch').focus(); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); undo(); }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); }
    if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); deleteSelected(); }
  });
}

async function init() {
  bindEvents();
  try {
    const response = await fetch(CATALOG_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.catalog = await response.json();
    state.modelById = new Map(state.catalog.models.map((model) => [model.id, model]));
    seedScene();
    renderAll();
  } catch (error) {
    $('catalogResults').textContent = 'Katalog gagal dimuat. Jalankan: node prototype/serve.mjs';
    toast(`Gagal memuat data katalog: ${error.message}`);
  }
}

init();
