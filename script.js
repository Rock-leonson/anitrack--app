const cardsGrid = document.getElementById("cardsGrid");
const statusMessage = document.getElementById("statusMessage");
const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const exploreTab = document.getElementById("exploreTab");
const watchlistTab = document.getElementById("watchlistTab");
const watchlistCount = document.getElementById("watchlistCount");
const controlsBar = document.getElementById("controlsBar");

let currentView = "explore";
let currentResults = [];
let debounceTimer = null;

// Load saved watchlist from localStorage
let watchlist = JSON.parse(localStorage.getItem("anitrack_watchlist") || "[]");

function saveWatchlist() {
  localStorage.setItem("anitrack_watchlist", JSON.stringify(watchlist));
  watchlistCount.textContent = String(watchlist.length);
}

function isSaved(malId) {
  return watchlist.some((item) => item.mal_id === malId);
}

function toggleWatchlist(anime) {
  if (isSaved(anime.mal_id)) {
    watchlist = watchlist.filter((item) => item.mal_id !== anime.mal_id);
  } else {
    watchlist.push({
      mal_id: anime.mal_id,
      title: anime.title,
      type: anime.type || "N/A",
      score: anime.score || "N/A",
      image: anime.images?.jpg?.image_url || anime.image || ""
    });
  }
  saveWatchlist();
  renderCurrentView();
}

function renderCards(items) {
  cardsGrid.innerHTML = "";

  if (!items.length) {
    statusMessage.textContent =
      currentView === "watchlist"
        ? "Your watchlist is empty. Add anime from Explore!"
        : "No results found. Try another keyword or filter.";
    return;
  }

  statusMessage.textContent = "";

  items.forEach((anime) => {
    const saved = isSaved(anime.mal_id);
    const imageUrl = anime.images?.jpg?.image_url || anime.image || "";
    const score = anime.score ?? "N/A";
    const type = anime.type ?? "Anime";

    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <img src="${imageUrl}" alt="${anime.title}" loading="lazy" />
      <div class="card-body">
        <div class="meta">
          <span>${type}</span>
          <span>★ ${score}</span>
        </div>
        <h2>${anime.title}</h2>
        <button type="button" class="watch-btn ${saved ? "saved" : ""}">
          ${saved ? "✓ In Watchlist" : "+ Add to Watchlist"}
        </button>
      </div>
    `;

    card.querySelector(".watch-btn").addEventListener("click", () => {
      toggleWatchlist(anime);
    });

    cardsGrid.appendChild(card);
  });
}

function renderCurrentView() {
  if (currentView === "watchlist") {
    controlsBar.style.display = "none";
    renderCards(watchlist);
  } else {
    controlsBar.style.display = "flex";
    renderCards(currentResults);
  }
}

async function fetchAnime() {
  const query = searchInput.value.trim();
  const selectedType = typeFilter.value;

  statusMessage.textContent = "Loading anime...";
  cardsGrid.innerHTML = "";

  try {
    let url = "https://api.jikan.moe/v4/top/anime?limit=12";

    if (query || selectedType) {
      const params = new URLSearchParams({ limit: "12" });
      if (query) params.set("q", query);
      if (selectedType) params.set("type", selectedType);
      url = `https://api.jikan.moe/v4/anime?${params.toString()}`;
    }

    const response = await fetch(url);
    if (!response.ok) throw new Error("API request failed");

    const data = await response.json();
    currentResults = data.data || [];
    renderCurrentView();
  } catch (error) {
    statusMessage.textContent = "Unable to load data right now. Please check your connection and try again.";
  }
}

// Debounced search (waits 400ms after user stops typing)
searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(fetchAnime, 400);
});

typeFilter.addEventListener("change", fetchAnime);

exploreTab.addEventListener("click", () => {
  currentView = "explore";
  exploreTab.classList.add("active");
  watchlistTab.classList.remove("active");
  renderCurrentView();
});

watchlistTab.addEventListener("click", () => {
  currentView = "watchlist";
  watchlistTab.classList.add("active");
  exploreTab.classList.remove("active");
  renderCurrentView();
});

// Initial load
saveWatchlist();
fetchAnime();