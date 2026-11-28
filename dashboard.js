
// ========================================
// GUTTSVERIMO - ADMIN DASHBOARD
// ========================================

// SUPABASE CONFIGURATION

const SUPABASE_URL = "https://keiyltsfxuonsoafppav.supabase.co";

const SUPABASE_KEY = "sb_publishable_GlfwqXRY3Ku6_MXoI9_epg_QbL9aKBH";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ========================================
// HTML ELEMENTS
// ========================================

const animeForm = document.getElementById("anime-form");
const animeList = document.getElementById("anime-list");
const message = document.getElementById("dashboard-message");
const uploadButton = document.getElementById("upload-btn");
const posterInput = document.getElementById("anime-poster");
const posterPreview = document.getElementById("poster-preview");
const logoutButton = document.getElementById("logout-btn");


// ========================================
// ADMIN VERIFICATION
// ========================================

async function checkAdmin() {

    try {

        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.replace("admin.html");
            return false;
        }

        const { data: isAdmin, error } =
            await db.rpc("is_admin");

        if (error || isAdmin !== true) {

            await db.auth.signOut();

            window.location.replace("admin.html");

            return false;
        }

        console.log("Admin access verified!");

        return true;

    } catch (error) {

        console.error("Admin verification error:", error);

        window.location.replace("admin.html");

        return false;
    }
}


// ========================================
// POSTER PREVIEW
// ========================================

posterInput.addEventListener("change", function() {

    const file = posterInput.files[0];

    if (!file) {
        posterPreview.style.display = "none";
        return;
    }

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {

        message.textContent = "Use JPG, PNG or WebP images.";
        message.style.color = "#ff5555";

        posterInput.value = "";
        posterPreview.style.display = "none";

        return;
    }

    if (file.size > 5 * 1024 * 1024) {

        message.textContent = "Image must be smaller than 5 MB.";
        message.style.color = "#ff5555";

        posterInput.value = "";
        posterPreview.style.display = "none";

        return;
    }

    posterPreview.src = URL.createObjectURL(file);
    posterPreview.style.display = "block";

    message.textContent = "";

});


// ========================================
// UPLOAD ANIME
// ========================================

animeForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    uploadButton.disabled = true;
    uploadButton.textContent = "UPLOADING...";

    message.textContent = "Please wait...";
    message.style.color = "#aaaaaa";

    let uploadedFilePath = null;

    try {

        // VERIFY ADMIN

        const allowed = await checkAdmin();

        if (!allowed) {
            return;
        }


        // GET FORM DATA

        const title =
            document.getElementById("anime-title").value.trim();

        const description =
            document.getElementById("anime-description").value.trim();

        const genresText =
            document.getElementById("anime-genres").value.trim();

        const yearText =
            document.getElementById("anime-year").value.trim();

        const posterFile = posterInput.files[0];


        if (!title || !description) {
            throw new Error("Please fill all required fields.");
        }

        if (!posterFile) {
            throw new Error("Please select an anime poster.");
        }


        // VALIDATE POSTER

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(posterFile.type)) {
            throw new Error("Use JPG, PNG or WebP images.");
        }

        if (posterFile.size > 5 * 1024 * 1024) {
            throw new Error("Poster must be smaller than 5 MB.");
        }


        // VALIDATE YEAR

        const year = yearText ? Number(yearText) : null;

        if (
            year !== null &&
            (!Number.isInteger(year) || year < 1900 || year > 2100)
        ) {
            throw new Error("Please enter a valid release year.");
        }


        // CREATE UNIQUE FILE NAME

        const extension = posterFile.name.split(".").pop().toLowerCase();

        const safeName = posterFile.name
            .replace(/\.[^/.]+$/, "")
            .replace(/[^a-zA-Z0-9_-]/g, "-");

        const filePath =
            Date.now() + "-" + safeName + "." + extension;


        // UPLOAD POSTER

        const { error: uploadError } = await db.storage
            .from("anime-posters")
            .upload(filePath, posterFile, {
                contentType: posterFile.type,
                upsert: false
            });

        if (uploadError) {
            throw uploadError;
        }

        uploadedFilePath = filePath;


        // GET PUBLIC URL

        const { data: posterData } = db.storage
            .from("anime-posters")
            .getPublicUrl(filePath);


        // PREPARE GENRES

        const genres = genresText
            ? genresText.split(",")
                .map(genre => genre.trim())
                .filter(Boolean)
            : [];


        // PREPARE DATABASE DATA

        const animeData = {

            title: title,

            anime_name: title,

            description: description,

            poster_url: posterData.publicUrl,

            genres: genres,

            release_year: year

        };


        // INSERT INTO ANIME TABLE

        const { error: insertError } = await db
            .from("anime")
            .insert([animeData]);

        if (insertError) {
            throw insertError;
        }


        // SUCCESS

        message.textContent = "Anime uploaded successfully!";
        message.style.color = "#4ade80";

        animeForm.reset();

        posterPreview.style.display = "none";

        URL.revokeObjectURL(posterPreview.src);

        uploadedFilePath = null;

        await loadAnimeList();

    }

    catch (error) {

        console.error("Upload Error:", error);

        message.textContent = error.message;
        message.style.color = "#ff5555";


        // CLEANUP FAILED UPLOAD

        if (uploadedFilePath) {

            const { error: cleanupError } = await db.storage
                .from("anime-posters")
                .remove([uploadedFilePath]);

            if (cleanupError) {
                console.error("Poster cleanup error:", cleanupError);
            }
        }

    }

    finally {

        uploadButton.disabled = false;
        uploadButton.textContent = "UPLOAD ANIME";

    }

});


// ========================================
// LOAD ANIME LIST
// ========================================

async function loadAnimeList() {

    animeList.textContent = "Loading anime...";

    try {

        const { data, error } = await db
            .from("anime")
            .select("*")
            .order("id", { ascending: false });

        if (error) {
            throw error;
        }

        animeList.replaceChildren();

        if (!data || data.length === 0) {

            animeList.textContent = "No anime uploaded yet.";

            return;
        }


        data.forEach(function(anime) {

            const item = document.createElement("div");

            item.className = "anime-item";


            // POSTER

            const image = document.createElement("img");

            image.src = anime.poster_url || "";

            image.alt = anime.title || "Anime poster";


            // DETAILS

            const details = document.createElement("div");

            const heading = document.createElement("h3");

            heading.textContent = anime.title || anime.anime_name || "Untitled";


            const description = document.createElement("p");

            description.textContent =
                anime.genres ? anime.genres.join(" • ") : "";


            // DELETE BUTTON

            const deleteButton = document.createElement("button");

            deleteButton.textContent = "DELETE";

            deleteButton.addEventListener("click", function() {

                deleteAnime(anime.id, anime.poster_url);

            });


            details.appendChild(heading);

            details.appendChild(description);

            item.appendChild(image);

            item.appendChild(details);

            item.appendChild(deleteButton);

            animeList.appendChild(item);

        });

    }

    catch (error) {

        console.error("Load Anime Error:", error);

        animeList.textContent = "Error: " + error.message;

    }

}


// ========================================
// DELETE ANIME
// ========================================

async function deleteAnime(id, posterUrl) {

    const confirmed = window.confirm(
        "Are you sure you want to delete this anime?"
    );

    if (!confirmed) return;

    try {

        const allowed = await checkAdmin();

        if (!allowed) return;


        // DELETE DATABASE RECORD

        const { error } = await db
            .from("anime")
            .delete()
            .eq("id", id);

        if (error) {
            throw error;
        }


        // DELETE POSTER FROM STORAGE

        if (posterUrl) {

            try {

                const marker =
                    "/storage/v1/object/public/anime-posters/";

                const position = posterUrl.indexOf(marker);

                if (position !== -1) {

                    const filePath = decodeURIComponent(
                        posterUrl.substring(position + marker.length)
                    );

                    const { error: storageError } = await db.storage
                        .from("anime-posters")
                        .remove([filePath]);

                    if (storageError) {
                        console.error("Poster deletion error:", storageError);
                    }
                }

            }

            catch (storageError) {

                console.error("Storage error:", storageError);

            }

        }


        // SUCCESS

        message.textContent = "Anime deleted successfully!";
        message.style.color = "#4ade80";

        await loadAnimeList();

    }

    catch (error) {

        console.error("Delete Error:", error);

        message.textContent = error.message;
        message.style.color = "#ff5555";

    }

}


// ========================================
// LOGOUT
// ========================================

logoutButton.addEventListener("click", async function() {

    logoutButton.disabled = true;

    logoutButton.textContent = "LOGGING OUT...";

    try {

        const { error } = await db.auth.signOut();

        if (error) {
            throw error;
        }

        window.location.replace("admin.html");

    }

    catch (error) {

        console.error("Logout Error:", error);

        message.textContent = error.message;
        message.style.color = "#ff5555";

        logoutButton.disabled = false;
        logoutButton.textContent = "LOGOUT";

    }

});


// ========================================
// INITIALIZE DASHBOARD
// ========================================

async function initializeDashboard() {

    const allowed = await checkAdmin();

    if (!allowed) return;

    await loadAnimeList();

    console.log("GUTTSVERIMO Dashboard Ready!");

}

initializeDashboard();
