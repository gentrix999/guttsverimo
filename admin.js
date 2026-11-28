
// ========================================
// GUTTSVERIMO - ADMIN LOGIN SYSTEM
// ========================================

(function () {

    const SUPABASE_URL =
        "https://keiyltsfxuonsoafppav.supabase.co";

    const SUPABASE_KEY =
        "sb_publishable_GlfwqXRY3Ku6_MXoI9_epg_QbL9aKBH";

    function startAdminLogin() {

        console.log("GUTTSVERIMO ADMIN JS LOADED");

        // Check Supabase library
        if (!window.supabase) {
            alert("ERROR: Supabase library not loaded!");
            return;
        }

        // Connect Supabase
        const db = window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_KEY
        );

        // Get HTML elements
        const loginForm =
            document.getElementById("admin-login-form");

        const emailInput =
            document.getElementById("admin-email");

        const passwordInput =
            document.getElementById("admin-password");

        const loginButton =
            document.getElementById("login-button");

        const message =
            document.getElementById("login-message");

        // Check HTML elements
        if (
            !loginForm ||
            !emailInput ||
            !passwordInput ||
            !loginButton ||
            !message
        ) {
            alert("ERROR: Admin login HTML elements missing!");
            console.error("Check admin.html element IDs.");
            return;
        }

        // Show status message
        function showMessage(text, color) {
            message.textContent = text;
            message.style.color = color;
        }

        // Prevent normal form submission and page reload
        loginForm.addEventListener("submit", async function (event) {

            event.preventDefault();
            event.stopPropagation();

            console.log("LOGIN FORM SUBMITTED");

            const email = emailInput.value.trim();
            const password = passwordInput.value;

            if (!email || !password) {
                showMessage(
                    "Please enter email and password.",
                    "#ff5555"
                );
                return;
            }

            loginButton.disabled = true;
            loginButton.textContent = "CHECKING...";

            showMessage(
                "Connecting to Supabase...",
                "#aaaaaa"
            );

            try {

                // STEP 1: SIGN IN
                const { data, error } =
                    await db.auth.signInWithPassword({
                        email: email,
                        password: password
                    });

                if (error) {
                    throw error;
                }

                if (!data || !data.user) {
                    throw new Error(
                        "Login failed. User not found."
                    );
                }

                console.log("USER AUTHENTICATED");

                // STEP 2: CHECK ADMIN PERMISSION
                showMessage(
                    "Checking admin permission...",
                    "#aaaaaa"
                );

                const {
                    data: isAdmin,
                    error: adminError
                } = await db.rpc("is_admin");

                if (adminError) {
                    throw new Error(
                        "Admin check failed: " +
                        adminError.message
                    );
                }

                if (isAdmin !== true) {
                    throw new Error(
                        "This account is not an authorized admin."
                    );
                }

                // STEP 3: SUCCESS
                console.log("ADMIN LOGIN SUCCESSFUL");

                showMessage(
                    "Login successful! Opening dashboard...",
                    "#4ade80"
                );

                loginButton.textContent = "SUCCESS!";

                // Open dashboard
                window.location.href = "./dashboard.html";

            } catch (error) {

                console.error(
                    "GUTTSVERIMO LOGIN ERROR:",
                    error
                );

                // Sign out if a session was created
                try {
                    await db.auth.signOut();
                } catch (signOutError) {
                    console.error(
                        "Sign out error:",
                        signOutError
                    );
                }

                showMessage(
                    error.message || "Unknown login error.",
                    "#ff5555"
                );

                loginButton.disabled = false;
                loginButton.textContent = "LOGIN AS ADMIN";
            }

        }, true);

        console.log("ADMIN LOGIN SYSTEM READY");
    }

    // Start after HTML is ready
    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            startAdminLogin
        );
    } else {
        startAdminLogin();
    }

})();
