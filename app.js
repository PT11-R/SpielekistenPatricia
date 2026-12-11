const STORAGE_KEY = 'spielkisten-data';
const installButton = document.querySelector('#install-button');
const installHint = document.querySelector('#install-hint');
const appNotice = document.querySelector('#app-notice');
const homeView = document.querySelector('#home-view');
const boxView = document.querySelector('#box-view');
const boxesGrid = document.querySelector('#boxes-grid');
const gameSearch = document.querySelector('#game-search');
const searchStatus = document.querySelector('#search-status');
const exportButton = document.querySelector('#export-button');
const importButton = document.querySelector('#import-button');
const importFileInput = document.querySelector('#import-file');
const importDialog = document.querySelector('#import-dialog');
const importSummary = document.querySelector('#import-summary');
const importDifferences = document.querySelector('#import-differences');
const createDialog = document.querySelector('#create-dialog');
const boxForm = document.querySelector('#box-form');
const boxNameInput = document.querySelector('#box-name');
const boxColorInput = document.querySelector('#box-color');
const editBoxDialog = document.querySelector('#edit-box-dialog');
const editBoxForm = document.querySelector('#edit-box-form');
const editBoxNameInput = document.querySelector('#edit-box-name');
const editBoxColorInput = document.querySelector('#edit-box-color');
const colorDialog = document.querySelector('#color-dialog');
const customColorGrid = document.querySelector('#custom-color-grid');
const colorDialogPreview = document.querySelector('#color-dialog-preview');
const colorDialogValue = document.querySelector('#color-dialog-value');
const gameForm = document.querySelector('#game-form');
const gameNameInput = document.querySelector('#game-name');
const gamesList = document.querySelector('#games-list');
let installPrompt;
let boxes = loadBoxes();
let currentBoxId;
let pendingImportBoxes;
let activeColorInput;
let selectedDialogColor;

const BOX_COLORS = [
  { name: 'Mint', value: '#9bf0c4' },
  { name: 'Himmelblau', value: '#71c7ff' },
  { name: 'Blau', value: '#5687f5' },
  { name: 'Lila', value: '#a78bfa' },
  { name: 'Rosa', value: '#f48fb1' },
  { name: 'Rot', value: '#ff7373' },
  { name: 'Orange', value: '#ffaa66' },
  { name: 'Gelb', value: '#f5d76e' },
  { name: 'Limette', value: '#b8e986' },
  { name: 'Grün', value: '#5cd6a0' },
  { name: 'Türkis', value: '#50d6ce' },
  { name: 'Grau', value: '#a8b1c2' }
];

function hslToHex(hue, saturation, lightness) {
  const normalizedSaturation = saturation / 100;
  const normalizedLightness = lightness / 100;
  const chroma = (1 - Math.abs(2 * normalizedLightness - 1)) * normalizedSaturation;
  const secondary = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
  const offset = normalizedLightness - chroma / 2;
  let rgb;

  if (hue < 60) rgb = [chroma, secondary, 0];
  else if (hue < 120) rgb = [secondary, chroma, 0];
  else if (hue < 180) rgb = [0, chroma, secondary];
  else if (hue < 240) rgb = [0, secondary, chroma];
  else if (hue < 300) rgb = [secondary, 0, chroma];
  else rgb = [chroma, 0, secondary];

  return `#${rgb.map((value) => Math.round((value + offset) * 255).toString(16).padStart(2, '0')).join('')}`;
}

function buildCustomColorGrid() {
  const colors = [];
  for (let column = 0; column < 12; column += 1) {
    const gray = Math.round(255 - (column * 255) / 11).toString(16).padStart(2, '0');
    colors.push({ name: `Grau ${column + 1}`, value: `#${gray}${gray}${gray}` });
  }

  const lightnessLevels = [18, 26, 34, 42, 50, 58, 66, 74, 82];
  for (const lightness of lightnessLevels) {
    for (let column = 0; column < 12; column += 1) {
      const hue = column * 30;
      colors.push({ name: `Farbton ${hue} Grad, Helligkeit ${lightness} Prozent`, value: hslToHex(hue, 85, lightness) });
    }
  }

  for (const color of colors) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.color = color.value;
    button.style.backgroundColor = color.value;
    button.setAttribute('aria-label', color.name);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      selectedDialogColor = color.value;
      updateCustomColorSelection();
    });
    customColorGrid.append(button);
  }
}

function updateCustomColorSelection() {
  const buttons = customColorGrid.querySelectorAll('button');
  buttons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.color === selectedDialogColor));
  });
  colorDialogPreview.style.backgroundColor = selectedDialogColor;
  colorDialogValue.textContent = selectedDialogColor.toUpperCase();
}

function initializeColorPicker(input) {
  const row = input.closest('.color-picker-row');
  const swatches = row.querySelector('.color-swatches');
  const customButton = row.querySelector('.custom-color-option');
  const customPreview = row.querySelector('.custom-color-preview');
  const buttons = BOX_COLORS.map((color) => {
    const button = document.createElement('button');
    button.className = 'color-swatch';
    button.type = 'button';
    button.dataset.color = color.value;
    button.style.backgroundColor = color.value;
    button.setAttribute('aria-label', color.name);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      input.value = color.value;
      updateSelectedColor();
    });
    swatches.append(button);
    return { button, color };
  });

  function updateSelectedColor() {
    for (const { button, color } of buttons) {
      button.setAttribute('aria-pressed', String(input.value.toLowerCase() === color.value));
    }
    customPreview.style.backgroundColor = input.value;
  }

  input.addEventListener('input', updateSelectedColor);
  input.addEventListener('change', updateSelectedColor);
  customButton.addEventListener('click', () => {
    activeColorInput = input;
    selectedDialogColor = input.value;
    updateCustomColorSelection();
    colorDialog.showModal();
  });

  updateSelectedColor();
  return (value) => {
    input.value = value;
    updateSelectedColor();
  };
}

buildCustomColorGrid();

const setCreateBoxColor = initializeColorPicker(boxColorInput);
const setEditBoxColor = initializeColorPicker(editBoxColorInput);

function showNotice(message) {
  appNotice.textContent = message;
  appNotice.hidden = false;
}

function loadBoxes() {
  try {
	const stored = localStorage.getItem(STORAGE_KEY);
	if (!stored) return [];

	const parsed = JSON.parse(stored);
	const validData = Array.isArray(parsed) && parsed.every((box) =>
	  box && typeof box.id === 'string' && typeof box.name === 'string' &&
	  typeof box.color === 'string' && Array.isArray(box.games) &&
	  box.games.every((game) => game && typeof game.name === 'string')
	);
	if (!validData) throw new Error('Gespeicherte Daten haben ein ungültiges Format.');
	return parsed;
  } catch (error) {
	console.error('Spielkisten konnten nicht geladen werden:', error);
	showNotice('Deine gespeicherten Kisten konnten nicht geladen werden. Der Browser hat eventuell den lokalen Speicher blockiert.');
	return [];
  }
}

function saveBoxes() {
  try {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(boxes));
	appNotice.hidden = true;
	return true;
  } catch (error) {
	console.error('Spielkisten konnten nicht gespeichert werden:', error);
	showNotice('Änderung nicht gespeichert. Bitte prüfe, ob der Browser lokalen Speicher zulässt.');
	return false;
  }
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function findDuplicateGames(name) {
  const normalizedName = name.trim().toLocaleLowerCase('de-DE');
  return boxes.flatMap((box) => {
    const matchingGames = box.games.filter((game) => game.name.trim().toLocaleLowerCase('de-DE') === normalizedName);
    return matchingGames.map((game) => ({ boxName: box.name, gameName: game.name }));
  });
}

function validateImportData(data) {
  const validFormat = data && ['SpielekistenPatricia', 'SpilekistenPatricia'].includes(data.format);
  const validBoxes = validFormat && data.version === 1 &&
    Array.isArray(data.boxes) && data.boxes.every((box) =>
      box && typeof box.id === 'string' && box.id.length > 0 &&
      typeof box.name === 'string' && box.name.trim().length > 0 && box.name.length <= 40 &&
      typeof box.color === 'string' && /^#[\da-f]{6}$/i.test(box.color) &&
      Array.isArray(box.games) && box.games.every((game) =>
        game && typeof game.id === 'string' && game.id.length > 0 &&
        typeof game.name === 'string' && game.name.trim().length > 0 && game.name.length <= 80
      )
    );

  if (!validBoxes) {
    throw new Error('Die Datei hat nicht das erwartete Format oder enthält ungültige Kisten oder Spiele.');
  }

  const boxIds = data.boxes.map((box) => box.id);
  if (new Set(boxIds).size !== boxIds.length) {
    throw new Error('Die Datei enthält doppelte Kisten-IDs.');
  }
  for (const box of data.boxes) {
    const gameIds = box.games.map((game) => game.id);
    if (new Set(gameIds).size !== gameIds.length) {
      throw new Error(`Die Kiste „${box.name}“ enthält doppelte Spiel-IDs.`);
    }
  }

  return data.boxes;
}

function getImportDifferences(currentBoxes, importedBoxes) {
  const differences = [];
  const currentById = new Map(currentBoxes.map((box) => [box.id, box]));
  const importedById = new Map(importedBoxes.map((box) => [box.id, box]));
  const sharedBoxIds = new Set(currentBoxes.filter((box) => importedById.has(box.id)).map((box) => box.id));
  const currentBoxOrder = currentBoxes.filter((box) => sharedBoxIds.has(box.id)).map((box) => box.id);
  const importedBoxOrder = importedBoxes.filter((box) => sharedBoxIds.has(box.id)).map((box) => box.id);
  if (currentBoxOrder.some((id, index) => id !== importedBoxOrder[index])) {
    differences.push('Reihenfolge der Kisten geändert.');
  }

  for (const currentBox of currentBoxes) {
    const importedBox = importedById.get(currentBox.id);
    if (!importedBox) {
      differences.push(`Kiste entfernt: „${currentBox.name}“ (${currentBox.games.length} ${currentBox.games.length === 1 ? 'Spiel' : 'Spiele'})`);
      for (const game of currentBox.games) {
        differences.push(`  Spiel entfernt: „${game.name}“ aus „${currentBox.name}“`);
      }
      continue;
    }

    if (currentBox.name !== importedBox.name) {
      differences.push(`Kiste umbenannt: „${currentBox.name}“ → „${importedBox.name}“`);
    }
    if (currentBox.color.toLowerCase() !== importedBox.color.toLowerCase()) {
      differences.push(`Kistenfarbe geändert: „${importedBox.name}“ (${currentBox.color} → ${importedBox.color})`);
    }

    const currentGamesById = new Map(currentBox.games.map((game) => [game.id, game]));
    const importedGamesById = new Map(importedBox.games.map((game) => [game.id, game]));
    const sharedGameIds = new Set(currentBox.games.filter((game) => importedGamesById.has(game.id)).map((game) => game.id));
    const currentGameOrder = currentBox.games.filter((game) => sharedGameIds.has(game.id)).map((game) => game.id);
    const importedGameOrder = importedBox.games.filter((game) => sharedGameIds.has(game.id)).map((game) => game.id);
    if (currentGameOrder.some((id, index) => id !== importedGameOrder[index])) {
      differences.push(`  Reihenfolge der Spiele in „${importedBox.name}“ geändert.`);
    }

    for (const currentGame of currentBox.games) {
      const importedGame = importedGamesById.get(currentGame.id);
      if (!importedGame) {
        differences.push(`  Spiel entfernt: „${currentGame.name}“ aus „${currentBox.name}“`);
      } else if (currentGame.name !== importedGame.name) {
        differences.push(`  Spiel umbenannt: „${currentGame.name}“ → „${importedGame.name}“ in „${importedBox.name}“`);
      }
    }
    for (const importedGame of importedBox.games) {
      if (!currentGamesById.has(importedGame.id)) {
        differences.push(`  Spiel hinzugefügt: „${importedGame.name}“ in „${importedBox.name}“`);
      }
    }
  }

  for (const importedBox of importedBoxes) {
    if (currentById.has(importedBox.id)) continue;
    differences.push(`Kiste hinzugefügt: „${importedBox.name}“ (${importedBox.games.length} ${importedBox.games.length === 1 ? 'Spiel' : 'Spiele'})`);
    for (const game of importedBox.games) {
      differences.push(`  Spiel hinzugefügt: „${game.name}“ in „${importedBox.name}“`);
    }
  }

  return differences;
}

function showImportPreview(importedBoxes) {
  pendingImportBoxes = importedBoxes;
  const differences = getImportDifferences(boxes, importedBoxes);
  importSummary.textContent = differences.length === 0
    ? 'Keine Unterschiede gefunden. Die Sicherung enthält dieselben Kisten und Spiele.'
    : `${differences.length} ${differences.length === 1 ? 'Änderung' : 'Änderungen'} gefunden:`;
  importDifferences.replaceChildren();

  if (differences.length === 0) {
    const item = document.createElement('li');
    item.className = 'no-differences';
    item.textContent = 'Beim Import bleiben deine Daten unverändert.';
    importDifferences.append(item);
  } else {
    for (const difference of differences) {
      const item = document.createElement('li');
      item.textContent = difference;
      if (difference.startsWith('  ')) item.className = 'nested-difference';
      importDifferences.append(item);
    }
  }

  importDialog.showModal();
}

function applyImport() {
  if (!pendingImportBoxes) return;

  const previousBoxes = boxes;
  boxes = pendingImportBoxes;
  if (!saveBoxes()) {
    boxes = previousBoxes;
    importDialog.close();
    pendingImportBoxes = undefined;
    return;
  }

  currentBoxId = undefined;
  boxView.hidden = true;
  homeView.hidden = false;
  gameSearch.value = '';
  renderBoxes();
  importDialog.close();
  pendingImportBoxes = undefined;
  showNotice(`${boxes.length} ${boxes.length === 1 ? 'Kiste' : 'Kisten'} wurden importiert.`);
}

function closeImportPreview() {
  pendingImportBoxes = undefined;
  importDialog.close();
}

function exportBoxes() {
  try {
    const backup = {
      format: 'SpielekistenPatricia',
      version: 1,
      exportedAt: new Date().toISOString(),
      boxes
    };
    const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SpielekistenPatricia-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showNotice('Deine Kisten und Spiele wurden exportiert.');
  } catch (error) {
    console.error('Export fehlgeschlagen:', error);
    showNotice('Der Export ist fehlgeschlagen. Bitte versuche es erneut.');
  }
}

async function importBoxes(file) {
  try {
    const contents = await file.text();
    let data;
    try {
      data = JSON.parse(contents);
    } catch (error) {
      throw new Error('Die ausgewählte Datei enthält kein gültiges JSON.');
    }

    const importedBoxes = validateImportData(data);
    showImportPreview(importedBoxes);
  } catch (error) {
    console.error('Import fehlgeschlagen:', error);
    showNotice(`Import fehlgeschlagen: ${error.message}`);
  } finally {
    importFileInput.value = '';
  }
}

function makeBoxTile(box) {
  const card = document.createElement('div');
  card.className = 'box-card';
  card.style.setProperty('--box-color', /^#[\da-f]{6}$/i.test(box.color) ? box.color : '#9bf0c4');

  const tile = document.createElement('button');
  tile.className = 'box-tile';
  tile.type = 'button';
  tile.setAttribute('aria-label', `${box.name}, ${box.games.length} ${box.games.length === 1 ? 'Spiel' : 'Spiele'}`);

  const icon = document.createElement('span');
  icon.className = 'tile-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '▣';
  const name = document.createElement('span');
  name.className = 'tile-name';
  name.textContent = box.name;
  const count = document.createElement('span');
  count.className = 'tile-count';
  count.textContent = `${box.games.length} ${box.games.length === 1 ? 'Spiel' : 'Spiele'}`;
  tile.append(icon, name, count);
  tile.addEventListener('click', () => openBox(box.id));

  const deleteButton = document.createElement('button');
  deleteButton.className = 'delete-box';
  deleteButton.type = 'button';
  deleteButton.textContent = '×';
  deleteButton.setAttribute('aria-label', `Kiste „${box.name}“ löschen`);
  deleteButton.addEventListener('click', () => {
    if (!window.confirm(`Möchtest du die Kiste „${box.name}“ und alle darin enthaltenen Spiele wirklich löschen?`)) return;

    const boxIndex = boxes.findIndex((item) => item.id === box.id);
    if (boxIndex === -1) return;
    const [deletedBox] = boxes.splice(boxIndex, 1);
    if (!saveBoxes()) {
      boxes.splice(boxIndex, 0, deletedBox);
    }
    renderBoxes();
  });

  card.append(tile, deleteButton);
  return card;
}

function renderBoxes() {
  boxesGrid.replaceChildren();
  const query = gameSearch.value.trim().toLocaleLowerCase('de-DE');
  const visibleBoxes = query
	? boxes.filter((box) => box.games.some((game) => game.name.toLocaleLowerCase('de-DE').includes(query)))
	: boxes;

  if (query) {
	searchStatus.hidden = false;
	searchStatus.textContent = visibleBoxes.length === 0
	  ? `Kein Spiel mit „${gameSearch.value.trim()}“ gefunden.`
	  : `${visibleBoxes.length} ${visibleBoxes.length === 1 ? 'Kiste' : 'Kisten'} mit passendem Spiel`;
  } else {
	searchStatus.hidden = true;
	searchStatus.textContent = '';
  }

  const addButton = document.createElement('button');
  addButton.className = 'box-tile add-tile';
  addButton.type = 'button';
  addButton.setAttribute('aria-label', 'Neue Kiste erstellen');
  addButton.innerHTML = '<span class="add-icon" aria-hidden="true">＋</span><span class="tile-name">Neue Kiste</span>';
  addButton.addEventListener('click', () => {
	boxForm.reset();
	setCreateBoxColor('#9bf0c4');
	createDialog.showModal();
	boxNameInput.focus();
  });

  boxesGrid.append(...visibleBoxes.map(makeBoxTile), addButton);
}

function openBox(boxId) {
  const box = boxes.find((item) => item.id === boxId);
  if (!box) {
	showNotice('Diese Kiste wurde nicht gefunden.');
	return;
  }

  currentBoxId = boxId;
  homeView.hidden = true;
  boxView.hidden = false;
  renderBox();
  window.scrollTo(0, 0);
}

function renderBox() {
  const box = boxes.find((item) => item.id === currentBoxId);
  if (!box) return;

  document.querySelector('#box-title').textContent = box.name;
  document.querySelector('#box-count').textContent = `${box.games.length} ${box.games.length === 1 ? 'Spiel' : 'Spiele'} in dieser Kiste`;
  document.querySelector('#box-large-icon').textContent = Array.from(box.name.trim())[0]?.toLocaleUpperCase('de-DE') ?? '';
  boxView.style.setProperty('--box-color', /^#[\da-f]{6}$/i.test(box.color) ? box.color : '#9bf0c4');
  gamesList.replaceChildren();

  if (box.games.length === 0) {
	const empty = document.createElement('li');
	empty.className = 'empty-games';
	empty.textContent = 'Hier ist noch Platz für dein erstes Spiel.';
	gamesList.append(empty);
	return;
  }

  box.games.forEach((game, index) => {
	const item = document.createElement('li');
	item.className = 'game-item';
	const gameNumber = document.createElement('span');
	gameNumber.className = 'game-number';
	gameNumber.textContent = String(index + 1).padStart(2, '0');
	const gameName = document.createElement('span');
	gameName.className = 'game-name';
	gameName.textContent = game.name;
	const removeButton = document.createElement('button');
	removeButton.className = 'remove-game';
	removeButton.type = 'button';
	removeButton.textContent = 'Entfernen';
	removeButton.setAttribute('aria-label', `${game.name} entfernen`);
	removeButton.addEventListener('click', () => {
	  box.games.splice(index, 1);
	  saveBoxes();
	  renderBox();
	});
	item.append(gameNumber, gameName, removeButton);
	gamesList.append(item);
  });
}

gameSearch.addEventListener('input', renderBoxes);
exportButton.addEventListener('click', exportBoxes);
importButton.addEventListener('click', () => importFileInput.click());
importFileInput.addEventListener('change', () => {
  const [file] = importFileInput.files;
  if (file) importBoxes(file);
});
document.querySelector('#confirm-import').addEventListener('click', applyImport);
document.querySelector('#cancel-import').addEventListener('click', closeImportPreview);
document.querySelector('#close-import-dialog').addEventListener('click', closeImportPreview);
importDialog.addEventListener('close', () => {
  pendingImportBoxes = undefined;
});
renderBoxes();

boxForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = boxNameInput.value.trim();
  if (!name) {
	boxNameInput.focus();
	return;
  }

  const box = { id: makeId(), name, color: boxColorInput.value, games: [] };
  boxes.push(box);
  saveBoxes();
  renderBoxes();
  createDialog.close();
});

document.querySelector('#cancel-dialog').addEventListener('click', () => createDialog.close());
document.querySelector('#close-dialog').addEventListener('click', () => createDialog.close());
document.querySelector('#edit-box-button').addEventListener('click', () => {
  const box = boxes.find((item) => item.id === currentBoxId);
  if (!box) {
    showNotice('Diese Kiste wurde nicht gefunden.');
    return;
  }

  editBoxNameInput.value = box.name;
  setEditBoxColor(box.color);
  editBoxDialog.showModal();
  editBoxNameInput.focus();
});
editBoxForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = editBoxNameInput.value.trim();
  const box = boxes.find((item) => item.id === currentBoxId);
  if (!box || !name) return;

  const previousName = box.name;
  const previousColor = box.color;
  box.name = name;
  box.color = editBoxColorInput.value;
  if (!saveBoxes()) {
    box.name = previousName;
    box.color = previousColor;
    return;
  }

  editBoxDialog.close();
  renderBox();
  renderBoxes();
});
document.querySelector('#cancel-edit-box').addEventListener('click', () => editBoxDialog.close());
document.querySelector('#close-edit-box-dialog').addEventListener('click', () => editBoxDialog.close());
document.querySelector('#close-color-dialog').addEventListener('click', () => colorDialog.close());
document.querySelector('#cancel-color-dialog').addEventListener('click', () => colorDialog.close());
document.querySelector('#apply-color-dialog').addEventListener('click', () => {
  if (!activeColorInput) return;

  activeColorInput.value = selectedDialogColor;
  activeColorInput.dispatchEvent(new Event('input', { bubbles: true }));
  colorDialog.close();
});
document.querySelector('#back-button').addEventListener('click', () => {
  currentBoxId = undefined;
  boxView.hidden = true;
  homeView.hidden = false;
  renderBoxes();
  window.scrollTo(0, 0);
});

gameForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = gameNameInput.value.trim();
  const box = boxes.find((item) => item.id === currentBoxId);
  if (!box || !name) return;

  const duplicates = findDuplicateGames(name);
  if (duplicates.length > 0) {
    const locations = [...new Set(duplicates.map((duplicate) => duplicate.boxName))];
    const locationList = locations.map((boxName) => `• ${boxName}`).join('\n');
    const message = `„${name}“ ist bereits ${duplicates.length === 1 ? 'vorhanden' : `${duplicates.length}-mal vorhanden`} in:\n${locationList}\n\nMöchtest du das Spiel trotzdem hinzufügen?`;
    if (!window.confirm(message)) return;
  }

  box.games.push({ id: makeId(), name });
  saveBoxes();
  renderBox();
  gameForm.reset();
  gameNameInput.focus();
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener('click', async () => {
  if (!installPrompt) return;

  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = undefined;
  installButton.hidden = true;
});

window.addEventListener('appinstalled', () => {
  installButton.hidden = true;
  installHint.hidden = true;
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
	navigator.serviceWorker.register('./service-worker.js').catch((error) => {
	  console.error('Der Offline-Modus konnte nicht eingerichtet werden:', error);
	});
  });
}

const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

if (isAppleMobile && !window.matchMedia('(display-mode: standalone)').matches) {
  installHint.hidden = false;
}
