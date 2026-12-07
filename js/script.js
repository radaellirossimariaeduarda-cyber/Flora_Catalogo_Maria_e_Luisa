/* FLORA | Integração com a API pública GBIF */

const API_BASE = "https://api.gbif.org/v1";
const RESULTS_PER_PAGE = 9;
const PLANTAE_KINGDOM_KEY = 6;

const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const flowerGrid = document.querySelector("#flower-grid");
const statusMessage = document.querySelector("#status-message");
const resultsSummary = document.querySelector("#results-summary");
const resultsTitle = document.querySelector("#results-title");
const sortSelect = document.querySelector("#sort-select");
const pagination = document.querySelector("#pagination");
const previousPageButton = document.querySelector("#previous-page");
const nextPageButton = document.querySelector("#next-page");
const pageIndicator = document.querySelector("#page-indicator");
const favoritesButton = document.querySelector("#show-favorites");
const favoriteCount = document.querySelector("#favorite-count");
const historySection = document.querySelector("#history-section");
const historyList = document.querySelector("#search-history");

let currentQuery = "";
let currentPage = 0;
let currentResults = [];
let isFavoritesView = false;
let hasNextPage = false;

let favorites = readStorage("flora-favorites", []);
let searchHistory = readStorage("flora-history", []);

function readStorage(key, fallback) {
  try {
    const storedValue = localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : fallback;
  } catch (error) {
    console.warn(`Não foi possível ler ${key} do armazenamento local.`, error);
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Não foi possível salvar ${key}.`, error);
  }
}

async function fetchJSON(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`A API respondeu com o status ${response.status}.`);
  }

  return response.json();
}

function showStatus(type, title, description) {
  statusMessage.hidden = false;
  statusMessage.className = `status-message ${type}`;
  statusMessage.innerHTML = `
    <span class="status-flower" aria-hidden="true">${type === "loading" ? "✿" : type === "error" ? "♡" : "✿"}</span>
    <strong>${escapeHTML(title)}</strong>
    <p>${escapeHTML(description)}</p>
  `;
  flowerGrid.innerHTML = "";
}

function hideStatus() {
  statusMessage.hidden = true;
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

async function searchSpecies(query, page = 0) {
  const parameters = new URLSearchParams({
    q: query,
    rank: "SPECIES",
    status: "ACCEPTED",
    highertaxon_key: String(PLANTAE_KINGDOM_KEY),
    limit: String(RESULTS_PER_PAGE),
    offset: String(page * RESULTS_PER_PAGE)
  });

  return fetchJSON(`${API_BASE}/species/search?${parameters.toString()}`);
}

async function getSpeciesImage(taxonKey) {
  const parameters = new URLSearchParams({
    taxon_key: String(taxonKey),
    media_type: "StillImage",
    limit: "1"
  });

  try {
    const data = await fetchJSON(`${API_BASE}/occurrence/search?${parameters.toString()}`);
    const occurrence = data.results?.find((item) => item.media?.some((media) => media.identifier));

    if (!occurrence) return null;

    const image = occurrence.media.find((media) => media.identifier);
    return {
      url: image.identifier,
      license: image.license || "",
      creator: image.creator || "",
      occurrenceKey: occurrence.key
    };
  } catch (error) {
    console.warn(`Não foi possível carregar a imagem da espécie ${taxonKey}.`, error);
    return null;
  }
}

async function addImagesToSpecies(species) {
  const speciesWithImages = await Promise.all(
    species.map(async (item) => {
      const image = await getSpeciesImage(item.key);
      return { ...item, image };
    })
  );

  return speciesWithImages;
}

function getDisplayName(species) {
  return species.vernacularName || species.canonicalName || species.scientificName || "Espécie sem nome";
}

function sortSpecies(species) {
  const sorted = [...species];
  const order = sortSelect.value;

  if (order === "name-asc") {
    sorted.sort((a, b) => getDisplayName(a).localeCompare(getDisplayName(b), "pt-BR"));
  } else if (order === "name-desc") {
    sorted.sort((a, b) => getDisplayName(b).localeCompare(getDisplayName(a), "pt-BR"));
  }

  return sorted;
}

function renderSpecies(species) {
  hideStatus();
  const orderedSpecies = sortSpecies(species);

  flowerGrid.innerHTML = orderedSpecies.map((item) => {
    const isFavorite = favorites.some((favorite) => favorite.key === item.key);
    const displayName = getDisplayName(item);
    const scientificName = item.canonicalName || item.scientificName || "Nome científico indisponível";
    const family = item.family || "Família não informada";
    const imageMarkup = item.image
      ? `<img class="card-image" src="${escapeHTML(item.image.url)}" alt="Registro fotográfico de ${escapeHTML(displayName)}" loading="lazy" referrerpolicy="no-referrer">`
      : `<div class="image-placeholder" aria-label="Imagem não disponível">✿</div>`;

    const sourceLink = item.image
      ? `https://www.gbif.org/occurrence/${encodeURIComponent(item.image.occurrenceKey)}`
      : `https://www.gbif.org/species/${encodeURIComponent(item.key)}`;

    const licenseText = item.image?.license ? `Licença: ${item.image.license}` : "Dados GBIF";

    return `
      <article class="flower-card">
        <div class="card-image-wrap">
          ${imageMarkup}
          <button
            class="favorite-button ${isFavorite ? "is-favorite" : ""}"
            type="button"
            data-favorite-key="${item.key}"
            aria-label="${isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}"
            aria-pressed="${isFavorite}"
            title="${isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}"
          >${isFavorite ? "♥" : "♡"}</button>
        </div>
        <div class="card-content">
          <p class="card-family">${escapeHTML(family)}</p>
          <h4 class="card-title">${escapeHTML(displayName)}</h4>
          <p class="card-scientific">${escapeHTML(scientificName)}</p>
          <div class="card-footer">
            <a href="${sourceLink}" target="_blank" rel="noopener noreferrer">Ver registro GBIF ↗</a>
            <span class="license-note" title="${escapeHTML(licenseText)}">${escapeHTML(licenseText)}</span>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

async function performSearch(query, page = 0) {
  const cleanQuery = query.trim();

  if (!cleanQuery) {
    showStatus("error", "Digite o nome de uma planta.", "Experimente pesquisar por rosa, tulipa ou girassol.");
    return;
  }

  currentQuery = cleanQuery;
  currentPage = page;
  isFavoritesView = false;
  favoritesButton.setAttribute("aria-pressed", "false");
  favoritesButton.classList.remove("active");
  resultsTitle.textContent = "Espécies encontradas";
  resultsSummary.textContent = `Buscando por “${cleanQuery}”...`;
  pagination.hidden = true;
  showStatus("loading", "Preparando seu jardim...", "Estamos consultando a base de dados da GBIF.");

  try {
    const data = await searchSpecies(cleanQuery, page);
    hasNextPage = !data.endOfRecords && data.results.length === RESULTS_PER_PAGE;

    if (!data.results || data.results.length === 0) {
      resultsSummary.textContent = "Nenhuma espécie encontrada.";
      showStatus("empty", "Não encontramos essa espécie.", "Tente outro nome ou confira a escrita da pesquisa.");
      updateHistory(cleanQuery);
      renderHistory();
      return;
    }

    const resultsWithImages = await addImagesToSpecies(data.results);
    currentResults = resultsWithImages;
    renderSpecies(currentResults);

    const totalLabel = typeof data.count === "number" ? `${data.count.toLocaleString("pt-BR")} resultados possíveis` : "Resultados da GBIF";
    resultsSummary.textContent = `${data.results.length} espécies nesta página • ${totalLabel}`;
    updatePagination();
    updateHistory(cleanQuery);
    renderHistory();
  } catch (error) {
    console.error("Erro ao consultar a GBIF:", error);
    resultsSummary.textContent = "Não foi possível concluir a pesquisa.";
    showStatus("error", "Ops! Nosso jardim está temporariamente indisponível.", "Verifique sua conexão com a internet e tente novamente em instantes.");
  }
}

function updatePagination() {
  pagination.hidden = false;
  previousPageButton.disabled = currentPage === 0;
  nextPageButton.disabled = !hasNextPage;
  pageIndicator.textContent = `Página ${currentPage + 1}`;
}

function updateHistory(query) {
  searchHistory = [query, ...searchHistory.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 6);
  saveStorage("flora-history", searchHistory);
}

function renderHistory() {
  historySection.hidden = searchHistory.length === 0;
  historyList.innerHTML = searchHistory.map((item) =>
    `<button class="history-chip" type="button" data-history-query="${escapeHTML(item)}">${escapeHTML(item)}</button>`
  ).join("");
}

function updateFavoriteCount() {
  favoriteCount.textContent = favorites.length;
  favoritesButton.setAttribute("aria-pressed", String(isFavoritesView));
}

function toggleFavorite(taxonKey) {
  const selectedSpecies = currentResults.find((item) => item.key === taxonKey);

  if (favorites.some((item) => item.key === taxonKey)) {
    favorites = favorites.filter((item) => item.key !== taxonKey);
  } else if (selectedSpecies) {
    favorites.push({
      key: selectedSpecies.key,
      canonicalName: selectedSpecies.canonicalName,
      scientificName: selectedSpecies.scientificName,
      vernacularName: selectedSpecies.vernacularName,
      family: selectedSpecies.family,
      image: selectedSpecies.image
    });
  }

  saveStorage("flora-favorites", favorites);
  updateFavoriteCount();

  if (isFavoritesView) {
    renderFavorites();
  } else {
    renderSpecies(currentResults);
  }
}

function renderFavorites() {
  // Recupera os favoritos salvos no navegador
  favorites = readStorage("flora-favorites", []);

  isFavoritesView = true;
  favoritesButton.setAttribute("aria-pressed", "true");
  favoritesButton.classList.add("active");

  resultsTitle.textContent = "Meus favoritos";
  resultsSummary.textContent =
    `${favorites.length} espécie(s) salva(s) neste navegador.`;

  pagination.hidden = true;
  updateFavoriteCount();

  if (favorites.length === 0) {
    showStatus(
      "empty",
      "Seu jardim de favoritos está vazio.",
      "Toque no coração de uma espécie para guardá-la aqui."
    );
    return;
  }

  currentResults = favorites;
  renderSpecies(favorites);
}


searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  performSearch(searchInput.value, 0);
});

document.querySelectorAll(".quick-chip").forEach((button) => {
  button.addEventListener("click", () => {
    const query = button.dataset.query;
    searchInput.value = query;
    performSearch(query, 0);
    document.querySelector("#catalogo").scrollIntoView({ behavior: "smooth" });
  });
});

flowerGrid.addEventListener("click", (event) => {
  const favoriteButtonElement = event.target.closest("[data-favorite-key]");
  if (!favoriteButtonElement) return;

  const taxonKey = Number(favoriteButtonElement.dataset.favoriteKey);
  toggleFavorite(taxonKey);
});

favoritesButton.addEventListener("click", (event) => {
  event.preventDefault();

  if (!isFavoritesView) {
    renderFavorites();

    document.querySelector("#catalogo").scrollIntoView({
      behavior: "smooth"
    });

  } else {
    isFavoritesView = false;

    favoritesButton.setAttribute("aria-pressed", "false");
    favoritesButton.classList.remove("active");

    if (currentQuery) {
      performSearch(currentQuery, currentPage);
    } else {
      resultsTitle.textContent = "Espécies encontradas";
      resultsSummary.textContent =
        "Faça uma pesquisa para começar a explorar.";

      showStatus(
        "empty",
        "Seu jardim está esperando.",
        "Digite o nome de uma flor ou escolha uma das sugestões acima."
      );
    }
  }
});

previousPageButton.addEventListener("click", () => {
  if (currentPage > 0 && currentQuery) performSearch(currentQuery, currentPage - 1);
});

nextPageButton.addEventListener("click", () => {
  if (hasNextPage && currentQuery) performSearch(currentQuery, currentPage + 1);
});

sortSelect.addEventListener("change", () => {
  if (isFavoritesView) {
    renderSpecies(favorites);
  } else if (currentResults.length > 0) {
    renderSpecies(currentResults);
  }
});

historyList.addEventListener("click", (event) => {
  const historyButton = event.target.closest("[data-history-query]");
  if (!historyButton) return;

  const query = historyButton.dataset.historyQuery;
  searchInput.value = query;
  performSearch(query, 0);
  document.querySelector("#catalogo").scrollIntoView({ behavior: "smooth" });
});

updateFavoriteCount();
renderHistory();
