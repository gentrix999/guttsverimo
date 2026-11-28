
// ========================================
// GUTTSVERIMO - SUPABASE CONFIGURATION
// ========================================

// Your Supabase Project URL
const SUPABASE_URL = "https://keiyltsfxuonsoafppav.supabase.co/rest/v1/";

// Your Supabase Publishable Key
const SUPABASE_KEY = "sb_publishable_GlfwqXRY3Ku6_MXoI9_epg_QbL9aKBH";


// ========================================
// CONNECT TO SUPABASE
// ========================================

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

    const searchText = searchInput.value
        .toLowerCase()
        .trim();

    document.querySelectorAll(".anime-card").forEach(function(card) {

        const animeInfo = card.textContent.toLowerCase();

        card.style.display =
            animeInfo.includes(searchText) ? "block" : "none";

    });

    document.querySelectorAll(".anime-section").forEach(function(section) {

        const visibleCards = section.querySelectorAll(
            '.anime-card:not([style*="display: none"])'
        );

        section.style.display =
            visibleCards.length > 0 ? "block" : "none";

    });

}

searchInput.addEventListener("input", searchAnime);


// ========================================
// CREATE ANIME CARD
// ========================================

function createAnimeCard(anime) {

    const card = document.createElement("div");

    card.className = "anime-card";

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

        if (error) {
            throw error;
        }

        console.log("Anime loaded successfully:", data);

        const trendingGrid =
            document.getElementById("trending-grid");

        const popularGrid =
            document.getElementById("popular-grid");

        if (!trendingGrid || !popularGrid) {
            console.error("Anime grid not found!");
            return;
        }

        data.forEach(function(anime) {

            const card = createAnimeCard(anime);

            trendingGrid.appendChild(card.cloneNode(true));

            popularGrid.appendChild(card);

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
