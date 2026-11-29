
// ========================================
// GUTTSVERIMO - SUPABASE CONFIGURATION
// ========================================

const SUPABASE_URL = "https://keiyltsfxuonsoafppav.supabase.co";

const SUPABASE_KEY = "sb_publishable_GlfwqXRY3Ku6_MXoI9_epg_QbL9aKBH";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("GUTTSVERIMO Supabase Connected!");

// ========================================
// ANIME SEARCH SYSTEM
// ========================================

const searchInput = document.querySelector(".search input");

function searchAnime() {

    if (!searchInput) return;

    const searchText = searchInput.value.toLowerCase().trim();

    document.querySelectorAll(".anime-card").forEach(function(card) {

        const animeInfo = card.textContent.toLowerCase();

        card.style.display =
            animeInfo.includes(searchText) ? "" : "none";

    });

    document.querySelectorAll(".anime-section").forEach(function(section) {

        const visibleCards = section.querySelectorAll(
            '.anime-card:not([style*="display: none"])'
        );

        section.style.display =
            visibleCards.length > 0 ? "block" : "none";

    });

}

if (searchInput) {
    searchInput.addEventListener("input", searchAnime);
}

// ========================================
// OPEN ANIME PAGE
// ========================================

function openAnime(animeId) {

    if (!animeId) {
        alert("Anime ID not found!");
        return;
    }

    window.location.href =
        "./anime.html?id=" + encodeURIComponent(animeId);

}

// ========================================
// CREATE ANIME CARD
// ========================================

function createAnimeCard(anime) {

    const card = document.createElement("div");

    card.className = "anime-card";
    card.style.cursor = "pointer";
    card.setAttribute("role", "link");
    card.setAttribute("tabindex", "0");

    const poster = document.createElement("img");

    poster.className = "poster";
    poster.src = anime.poster_url || "";
    poster.alt = anime.title || anime.anime_name || "Anime";

    const heading = document.createElement("h3");

    heading.textContent =
        anime.title || anime.anime_name || "Untitled Anime";

    const description = document.createElement("p");

    description.textContent = Array.isArray(anime.genres)
        ? anime.genres.join(" • ")
        : (anime.description || "Anime");

    card.appendChild(poster);
    card.appendChild(heading);
    card.appendChild(description);

    // Click anywhere on the card
    card.addEventListener("click", function() {
        openAnime(anime.id);
    });

    // Keyboard support
    card.addEventListener("keydown", function(event) {

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openAnime(anime.id);
        }

    });

    return card;

}

// ========================================
// LOAD ANIME FROM SUPABASE
// ========================================

async function loadAnime() {

    try {

        const { data, error } = await db
            .from("anime")
            .select("*")
            .order("id", { ascending: false });

        if (error) throw error;

        console.log("Anime loaded successfully:", data);

        const trendingGrid =
            document.getElementById("trending-grid");

        const popularGrid =
            document.getElementById("popular-grid");

        if (!trendingGrid || !popularGrid) {
            console.error("Anime grid not found!");
            return;
        }

        // Clear old loading text/cards
        trendingGrid.innerHTML = "";
        popularGrid.innerHTML = "";

        data.forEach(function(anime) {

            trendingGrid.appendChild(createAnimeCard(anime));

            popularGrid.appendChild(createAnimeCard(anime));

        });

        searchAnime();

    } catch (error) {

        console.error(
            "GUTTSVERIMO Database Error:",
            error.message
        );

    }

}

// ========================================
// START WEBSITE
// ========================================

loadAnime();

console.log("GUTTSVERIMO Website Ready!");
        
