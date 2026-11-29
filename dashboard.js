
// ========================================
// GUTTSVERIMO - COMPLETE ADMIN DASHBOARD
// ========================================

const SUPABASE_URL = "https://keiyltsfxuonsoafppav.supabase.co";
const SUPABASE_KEY = "sb_publishable_GlfwqXRY3Ku6_MXoI9_epg_QbL9aKBH";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ========================================
// ELEMENTS
// ========================================

const $ = id => document.getElementById(id);

const animeForm = $("anime-form");
const animeList = $("anime-list");
const message = $("dashboard-message");
const uploadButton = $("upload-btn");
const posterInput = $("anime-poster");
const posterPreview = $("poster-preview");
const logoutButton = $("logout-btn");

const seasonForm = $("season-form");
const seasonAnimeSelect = $("season-anime-select");
const seasonNumber = $("season-number");
const seasonTitle = $("season-title");
const seasonMessage = $("season-message");

const episodeForm = $("episode-form");
const episodeSeasonSelect = $("episode-season-select");
const episodeNumber = $("episode-number");
const episodeTitle = $("episode-title");
const episodeDescription = $("episode-description");
const episodeThumbnail = $("episode-thumbnail");
const episodeVideo = $("episode-video");
const episodeMessage = $("episode-message");

const seasonsList = $("seasons-list");
const episodesList = $("episodes-list");


// ========================================
// MESSAGES
// ========================================

function showMessage(element, text, success = false) {
    element.textContent = text;
    element.style.color = success ? "#4ade80" : "#ff5555";
}


// ========================================
// ADMIN VERIFICATION
// ========================================

async function checkAdmin() {
    try {
        const { data, error } = await db.auth.getSession();

        if (error || !data.session) {
            window.location.replace("admin.html");
            return false;
        }

        const { data: isAdmin, error: adminError } =
            await db.rpc("is_admin");

        if (adminError || isAdmin !== true) {
            await db.auth.signOut();
            window.location.replace("admin.html");
            return false;
        }

        return true;

    } catch (error) {
        console.error(error);
        window.location.replace("admin.html");
        return false;
    }
}


// ========================================
// POSTER PREVIEW
// ========================================

posterInput.addEventListener("change", function () {
    const file = posterInput.files[0];

    if (!file) {
        posterPreview.style.display = "none";
        return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        showMessage(message, "Use JPG, PNG or WebP images.");
        posterInput.value = "";
        posterPreview.style.display = "none";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        showMessage(message, "Image must be smaller than 5 MB.");
        posterInput.value = "";
        posterPreview.style.display = "none";
        return;
    }

    posterPreview.src = URL.createObjectURL(file);
    posterPreview.style.display = "block";
});


// ========================================
// UPLOAD ANIME
// ========================================

animeForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    uploadButton.disabled = true;
    uploadButton.textContent = "UPLOADING...";

    let uploadedFilePath = null;

    try {
        if (!(await checkAdmin())) return;

        const title = $("anime-title").value.trim();
        const description = $("anime-description").value.trim();
        const genresText = $("anime-genres").value.trim();
        const yearText = $("anime-year").value.trim();
        const file = posterInput.files[0];

        if (!title || !description || !file) {
            throw new Error("Please complete all required fields.");
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            throw new Error("Use JPG, PNG or WebP images.");
        }

        if (file.size > 5 * 1024 * 1024) {
            throw new Error("Poster must be smaller than 5 MB.");
        }

        const year = yearText ? Number(yearText) : null;

        if (year !== null && (!Number.isInteger(year) || year < 1900 || year > 2100)) {
            throw new Error("Enter a valid release year.");
        }

        const extension = file.name.split(".").pop().toLowerCase();
        const safeName = file.name
            .replace(/\.[^/.]+$/, "")
            .replace(/[^a-zA-Z0-9_-]/g, "-");

        const filePath = Date.now() + "-" + safeName + "." + extension;

        const { error: uploadError } = await db.storage
            .from("anime-posters")
            .upload(filePath, file, {
                contentType: file.type,
                upsert: false
            });

        if (uploadError) throw uploadError;

        uploadedFilePath = filePath;

        const { data: posterData } = db.storage
            .from("anime-posters")
            .getPublicUrl(filePath);

        const genres = genresText
            ? genresText.split(",").map(g => g.trim()).filter(Boolean)
            : [];

        const { error: insertError } = await db
            .from("anime")
            .insert([{
                title,
                anime_name: title,
                description,
                poster_url: posterData.publicUrl,
                genres,
                release_year: year
            }]);

        if (insertError) throw insertError;

        uploadedFilePath = null;

        animeForm.reset();
        posterPreview.style.display = "none";

        showMessage(message, "Anime uploaded successfully!", true);

        await loadAll();

    } catch (error) {
        console.error("Anime upload error:", error);

        showMessage(message, error.message);

        if (uploadedFilePath) {
            await db.storage
                .from("anime-posters")
                .remove([uploadedFilePath]);
        }

    } finally {
        uploadButton.disabled = false;
        uploadButton.textContent = "UPLOAD ANIME";
    }
});


// ========================================
// LOAD ANIME
// ========================================

let animeCache = [];
let seasonCache = [];
let episodeCache = [];

async function loadAnimeList() {
    animeList.textContent = "Loading anime...";

    const { data, error } = await db
        .from("anime")
        .select("*")
        .order("id", { ascending: false });

    if (error) throw error;

    animeCache = data || [];

    animeList.replaceChildren();
    seasonAnimeSelect.replaceChildren();
    seasonAnimeSelect.add(new Option("Select Anime", ""));

    animeCache.forEach(anime => {
        const option = new Option(
            anime.title || anime.anime_name,
            anime.id
        );

        seasonAnimeSelect.add(option);

        const item = document.createElement("div");
        item.className = "item";

        const image = document.createElement("img");
        image.src = anime.poster_url || "";
        image.alt = anime.title || "Anime";

        const details = document.createElement("div");
        details.className = "item-details";

        const heading = document.createElement("h3");
        heading.textContent = anime.title || anime.anime_name || "Untitled";

        const description = document.createElement("p");
        description.textContent = Array.isArray(anime.genres)
            ? anime.genres.join(" • ")
            : "";

        const button = document.createElement("button");
        button.className = "delete-btn";
        button.textContent = "DELETE";

        button.addEventListener("click", () => deleteAnime(anime));

        details.append(heading, description);
        item.append(image, details, button);
        animeList.appendChild(item);
    });

    if (!animeCache.length) {
        animeList.textContent = "No anime uploaded yet.";
    }
}


// ========================================
// ADD SEASON
// ========================================

seasonForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const button = $("season-upload-btn");
    button.disabled = true;
    button.textContent = "ADDING...";

    try {
        if (!(await checkAdmin())) return;

        const animeId = Number(seasonAnimeSelect.value);
        const number = Number(seasonNumber.value);
        const title = seasonTitle.value.trim();

        if (!animeId || !Number.isInteger(number) || number < 1) {
            throw new Error("Select an anime and enter a valid season number.");
        }

        const { error } = await db
            .from("seasons")
            .insert([{
                anime_id: animeId,
                season_number: number,
                season_title: title || "Season " + number
            }]);

        if (error) throw error;

        seasonForm.reset();

        showMessage(seasonMessage, "Season added successfully!", true);

        await loadAll();

    } catch (error) {
        console.error(error);
        showMessage(seasonMessage, error.message);

    } finally {
        button.disabled = false;
        button.textContent = "ADD SEASON";
    }
});


// ========================================
// LOAD SEASONS
// ========================================

async function loadSeasons() {
    seasonsList.textContent = "Loading seasons...";

    const { data, error } = await db
        .from("seasons")
        .select("*, anime(title, anime_name)")
        .order("anime_id")
        .order("season_number");

    if (error) throw error;

    seasonCache = data || [];

    seasonsList.replaceChildren();
    episodeSeasonSelect.replaceChildren();
    episodeSeasonSelect.add(new Option("Select Season", ""));

    seasonCache.forEach(season => {
        const animeName = season.anime?.title ||
            season.anime?.anime_name || "Anime";

        const label = animeName + " - " +
            (season.season_title || "Season " + season.season_number);

        episodeSeasonSelect.add(
            new Option(label, season.id)
        );

        const item = document.createElement("div");
        item.className = "item";

        const details = document.createElement("div");
        details.className = "item-details";

        const heading = document.createElement("h3");
        heading.textContent = label;

        const description = document.createElement("p");
        description.textContent = "Season ID: " + season.id;

        const button = document.createElement("button");
        button.className = "delete-btn";
        button.textContent = "DELETE";

        button.addEventListener("click", () => deleteSeason(season));

        details.append(heading, description);
        item.append(details, button);
        seasonsList.appendChild(item);
    });

    if (!seasonCache.length) {
        seasonsList.textContent = "No seasons added yet.";
    }
}


// ========================================
// ADD EPISODE
// ========================================

episodeForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const button = $("episode-upload-btn");
    button.disabled = true;
    button.textContent = "ADDING...";

    try {
        if (!(await checkAdmin())) return;

        const seasonId = Number(episodeSeasonSelect.value);
        const number = Number(episodeNumber.value);
        const title = episodeTitle.value.trim();
        const description = episodeDescription.value.trim();
        const thumbnail = episodeThumbnail.value.trim();
        const video = episodeVideo.value.trim();

        if (!seasonId || !Number.isInteger(number) || number < 1) {
            throw new Error("Select a season and enter a valid episode number.");
        }

        if (!title || !video) {
            throw new Error("Episode name and video URL are required.");
        }

        const { error } = await db
            .from("episodes")
            .insert([{
                season_id: seasonId,
                episode_number: number,
                episode_title: title,
                description: description || null,
                thumbnail_url: thumbnail || null,
                video_url: video
            }]);

        if (error) throw error;

        episodeForm.reset();

        showMessage(episodeMessage, "Episode added successfully!", true);

        await loadEpisodes();

    } catch (error) {
        console.error(error);
        showMessage(episodeMessage, error.message);

    } finally {
        button.disabled = false;
        button.textContent = "ADD EPISODE";
    }
});


// ========================================
// LOAD EPISODES
// ========================================

async function loadEpisodes() {
    episodesList.textContent = "Loading episodes...";

    const { data, error } = await db
        .from("episodes")
        .select("*, seasons(season_number, season_title, anime(title, anime_name))")
        .order("id", { ascending: false });

    if (error) throw error;

    episodeCache = data || [];

    episodesList.replaceChildren();

    episodeCache.forEach(episode => {
        const season = episode.seasons;
        const animeName = season?.anime?.title ||
            season?.anime?.anime_name || "Anime";

        const seasonName = season?.season_title ||
            "Season " + (season?.season_number || "");

        const item = document.createElement("div");
        item.className = "item";

        if (episode.thumbnail_url) {
            const image = document.createElement("img");
            image.src = episode.thumbnail_url;
            image.alt = episode.episode_title;
            item.appendChild(image);
        }

        const details = document.createElement("div");
        details.className = "item-details";

        const heading = document.createElement("h3");
        heading.textContent = animeName + " | " + seasonName;

        const description = document.createElement("p");
        description.textContent =
            "Episode " + episode.episode_number + ": " +
            episode.episode_title;

        const button = document.createElement("button");
        button.className = "delete-btn";
        button.textContent = "DELETE";

        button.addEventListener("click", () => deleteEpisode(episode.id));

        details.append(heading, description);
        item.append(details, button);
        episodesList.appendChild(item);
    });

    if (!episodeCache.length) {
        episodesList.textContent = "No episodes added yet.";
    }
}


// ========================================
// DELETE ANIME
// ========================================

async function deleteAnime(anime) {
    if (!confirm("Delete this anime and all its seasons and episodes?")) {
        return;
    }

    try {
        if (!(await checkAdmin())) return;

        const { error } = await db
            .from("anime")
            .delete()
            .eq("id", anime.id);

        if (error) throw error;

        if (anime.poster_url) {
            const marker = "/storage/v1/object/public/anime-posters/";
            const position = anime.poster_url.indexOf(marker);

            if (position !== -1) {
                const path = decodeURIComponent(
                    anime.poster_url.substring(position + marker.length)
                );

                const { error: storageError } = await db.storage
                    .from("anime-posters")
                    .remove([path]);

                if (storageError) console.error(storageError);
            }
        }

        showMessage(message, "Anime and its seasons/episodes deleted!", true);

        await loadAll();

    } catch (error) {
        showMessage(message, error.message);
    }
}


// ========================================
// DELETE SEASON
// ========================================

async function deleteSeason(season) {
    if (!confirm("Delete this season and all its episodes?")) return;

    try {
        if (!(await checkAdmin())) return;

        const { error } = await db
            .from("seasons")
            .delete()
            .eq("id", season.id);

        if (error) throw error;

        showMessage(seasonMessage, "Season deleted successfully!", true);

        await loadAll();

    } catch (error) {
        showMessage(seasonMessage, error.message);
    }
}


// ========================================
// DELETE EPISODE
// ========================================

async function deleteEpisode(id) {
    if (!confirm("Delete this episode?")) return;

    try {
        if (!(await checkAdmin())) return;

        const { error } = await db
            .from("episodes")
            .delete()
            .eq("id", id);

        if (error) throw error;

        showMessage(episodeMessage, "Episode deleted successfully!", true);

        await loadEpisodes();

    } catch (error) {
        showMessage(episodeMessage, error.message);
    }
}


// ========================================
// LOAD EVERYTHING
// ========================================

async function loadAll() {
    try {
        await loadAnimeList();
        await loadSeasons();
        await loadEpisodes();

    } catch (error) {
        console.error("Dashboard loading error:", error);

        showMessage(message, error.message);
    }
}


// ========================================
// LOGOUT
// ========================================

logoutButton.addEventListener("click", async function () {
    logoutButton.disabled = true;
    logoutButton.textContent = "LOGGING OUT...";

    const { error } = await db.auth.signOut();

    if (error) {
        showMessage(message, error.message);
        logoutButton.disabled = false;
        logoutButton.textContent = "LOGOUT";
        return;
    }

    window.location.replace("admin.html");
});


// ========================================
// INITIALIZE
// ========================================

async function initializeDashboard() {
    if (!(await checkAdmin())) return;

    await loadAll();

    console.log("GUTTSVERIMO Complete Dashboard Ready!");
}

initializeDashboard();
            
