    /* Vaultify — Dashboard SPA logic (mock-data driven; swap Store internals for API calls once the backend is live) */

    /* ---------------------------------------------------------------- */
    /* AUTH GUARD                                                        */
    /* ---------------------------------------------------------------- */
    if (!API.getToken()) {
        window.location.href = "login.html";
    }
    const currentUser = API.getUser() || { fullName: "Demo User", email: "demo@vaultify.app", role: "ROLE_USER" };

    /* ---------------------------------------------------------------- */
    /* STORE — localStorage-backed per-user mock data layer              */
    /* ---------------------------------------------------------------- */
    const Store = (() => {
        const key = `vaultify_vault_${currentUser.email}`;
        const DEFAULT_CATEGORIES = [
            { id: "documents", name: "Documents", icon: "▤", color: "var(--cat-blue)" },
            { id: "images", name: "Images", icon: "▧", color: "var(--cat-teal)" },
            { id: "projects", name: "Projects", icon: "◧", color: "var(--cat-plum)" },
            { id: "personal", name: "Personal", icon: "◑", color: "var(--cat-clay)" },
            { id: "study", name: "Study", icon: "▦", color: "var(--cat-olive)" },
        ];

        function load() {
            const raw = localStorage.getItem(key);
            if (raw) {
                const parsed = JSON.parse(raw);
                // backward-compat: older saved vaults won't have chatSeen yet.
                // Treat everything currently in messages as already seen so we
                // don't surface a false "unread" dot for existing users.
                if (typeof parsed.chatSeen !== "number") {
                    parsed.chatSeen = parsed.messages ? parsed.messages.length : 0;
                }
                return parsed;
            }
            const fresh = { categories: DEFAULT_CATEGORIES.map(c => ({...c })), files: [], messages: [], activity: [], chatSeen: 0 };
            save(fresh);
            return fresh;
        }

        function save(state) { localStorage.setItem(key, JSON.stringify(state)); }

        let state = load();

        function get() {
            return state;
        }

        function deleteFile(id) {
            state.files = state.files.filter(file => file.id !== id);
            save(state);
        }

        function updateFile(id, updates) {
            const file = state.files.find(f => f.id === id);
            if (file) {
                Object.assign(file, updates);
                save(state);
            }
        }

        function addFile(file) {
            state.files.unshift(file);
            save(state);
        }

        function addMessage(msg) {
            state.messages.push(msg);
            save(state);
        }

        function updateMessage(id, updates) {
            const m = state.messages.find(m => m.id === id);
            if (m) {
                Object.assign(m, updates);
                save(state);
            }
        }

        function deleteMessage(id) {
            state.messages = state.messages.filter(m => m.id !== id);
            save(state);
        }

        function addCategory(cat) {
            state.categories.push(cat);
            save(state);
        }

        function updateCategory(id, updates) {
            const cat = state.categories.find(c => c.id === id);
            if (cat) {
                Object.assign(cat, updates);
                save(state);
            }
        }

        function logActivity(action, detail) {
            state.activity.unshift({ id: crypto.randomUUID(), action, detail, time: new Date().toISOString() });
            state.activity = state.activity.slice(0, 200);
            save(state);
        }

        function getUnseenChatCount() {
            return Math.max(0, state.messages.length - (state.chatSeen || 0));
        }

        function markChatSeen() {
            state.chatSeen = state.messages.length;
            save(state);
        }

        function seedDemoData() {
            if (state.files.length || state.messages.length) return;

            const now = Date.now();

            state.files.push({
                id: crypto.randomUUID(),
                name: "Semester_Notes.pdf",
                category: "study",
                type: "doc",
                size: 50400000,
                starred: true,
                uploaded: new Date(now - 3600e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                name: "ID_Card_Scan.png",
                category: "personal",
                type: "image",
                size: 850000,
                starred: false,
                uploaded: new Date(now - 86400e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                name: "VaultifyApp.java",
                category: "projects",
                type: "code",
                size: 12000,
                starred: false,
                uploaded: new Date(now - 2 * 86400e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                name: "Resume_2026.pdf",
                category: "documents",
                type: "doc",
                size: 190000,
                starred: true,
                uploaded: new Date(now - 3 * 86400e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                name: "Project_Diagram.png",
                category: "projects",
                type: "image",
                size: 640000,
                starred: false,
                uploaded: new Date(now - 4 * 86400e3).toISOString()
            });

            state.messages.push({
                id: crypto.randomUUID(),
                type: "text",
                text: "Wifi password: 9F2-Alpine-27",
                pinned: true,
                time: new Date(now - 5 * 86400e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                type: "text",
                text: "Reminder: submit the Big Data assignment by Friday.",
                pinned: false,
                time: new Date(now - 2 * 86400e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                type: "code",
                text: `public class Main {
        public static void main(String[] a){
            System.out.println("vault ready");
        }
    }`,
                pinned: false,
                time: new Date(now - 86400e3).toISOString()
            }, {
                id: crypto.randomUUID(),
                type: "file",
                fileName: "Resume_2026.pdf",
                fileSize: 190000,
                fileTypeGuess: "doc",
                pinned: false,
                time: new Date(now - 86400e3).toISOString()
            });

            save(state);
        }

        return {
            get,
            addFile,
            deleteFile,
            updateFile,
            addMessage,
            updateMessage,
            deleteMessage,
            addCategory,
            updateCategory,
            logActivity,
            getUnseenChatCount,
            markChatSeen,
            seedDemoData
        };
    })();

    /* ---------------------------------------------------------------- */
    /* FILE TYPE ICONS                                                   */
    /* ---------------------------------------------------------------- */
    const TYPE_ICON = { doc: ["D", "#3b5bdb"], image: ["I", "#2b8a8a"], code: ["<>", "#8a4b8a"], archive: ["Z", "#b5633a"], media: ["M", "#7a8a3a"] };

    function fileIcon(type) { const [label, color] = TYPE_ICON[type] || TYPE_ICON.doc; return `<span class="file-ico" style="background:${color}">${label}</span>`; }

    /* ---------------------------------------------------------------- */
    /* CHAT "UNREAD" DOT                                                  */
    /* ---------------------------------------------------------------- */
    function updateChatDot() {
        const dot = document.getElementById("chatDot");
        if (!dot) return;
        dot.hidden = Store.getUnseenChatCount() === 0;
    }

    /* ---------------------------------------------------------------- */
    /* ROUTER                                                             */
    /* ---------------------------------------------------------------- */
    const VIEWS = ["dashboard", "documents", "upload", "categories", "selfchat", "search", "activity", "profile", "settings", "admin"];

    function navigate(view) {
        if (!VIEWS.includes(view)) view = "dashboard";
        if (view === "admin" && currentUser.role !== "ROLE_ADMIN") view = "dashboard";
        VIEWS.forEach(v => {
            const el = document.getElementById(`view-${v}`);
            if (el) el.hidden = v !== view;
        });
        document.querySelectorAll(".nav-item").forEach(a => a.classList.toggle("active", a.dataset.view === view));
        window.location.hash = view;
        document.getElementById("sidebar").classList.remove("mobile-open");
        renderView(view);
        updateChatDot();
    }

    function renderView(view) {
        if (view === "dashboard") renderDashboard();
        if (view === "documents") renderDocuments();
        if (view === "categories") renderCategories();
        if (view === "selfchat") renderChat();
        if (view === "search") { document.getElementById("searchResults").innerHTML = ""; }
        if (view === "activity") renderActivity(document.getElementById("fullActivity"), 200);
        if (view === "profile") renderProfile();
        if (view === "admin") renderAdmin();
    }

    window.addEventListener("hashchange", () => navigate(window.location.hash.replace("#", "")));
    document.querySelectorAll("[data-view]").forEach(el => {
        el.addEventListener("click", (e) => {
            if (el.tagName === "A") e.preventDefault();
            navigate(el.dataset.view);
        });
    });
    document.querySelectorAll("[data-view-link]").forEach(el => {
        el.addEventListener("click", (e) => {
            e.preventDefault();
            navigate(el.dataset.viewLink);
        });
    });

    /* ---------------------------------------------------------------- */
    /* SHELL: sidebar / topbar / user menu / notifications               */
    /* ---------------------------------------------------------------- */
    document.getElementById("sidebarCollapse").addEventListener("click", () => {
        document.getElementById("sidebar").classList.toggle("collapsed");
    });
    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
        document.getElementById("sidebar").classList.toggle("mobile-open");
    });

    function initials(name) { return name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase(); }

    document.getElementById("userChipName").textContent = currentUser.fullName;
    document.getElementById("userAvatar").textContent = initials(currentUser.fullName);
    if (currentUser.role === "ROLE_ADMIN") document.getElementById("adminNavItem").hidden = false;

    document.getElementById("userChip").addEventListener("click", () => toggleDropdown("userMenu"));
    document.getElementById("notifBtn").addEventListener("click", () => toggleDropdown("notifPanel"));

    function toggleDropdown(id) {
        const el = document.getElementById(id);
        const wasHidden = el.hidden;
        document.getElementById("userMenu").hidden = true;
        document.getElementById("notifPanel").hidden = true;
        el.hidden = !wasHidden;
    }
    document.addEventListener("click", (e) => {
        if (!e.target.closest(".user-menu-wrap")) document.getElementById("userMenu").hidden = true;
        if (!e.target.closest(".notif-wrap")) document.getElementById("notifPanel").hidden = true;
    });

    function doLogout() {
        API.Auth.logout();
        window.location.href = "login.html";
    }
    document.getElementById("logoutBtn").addEventListener("click", doLogout);
    document.getElementById("userMenuLogout").addEventListener("click", doLogout);
    document.getElementById("quickUploadBtn").addEventListener("click", () => navigate("upload"));

    /* notifications derived from activity */
    function renderNotifications() {
        const list = document.getElementById("notifList");
        const recent = Store.get().activity.slice(0, 6);
        document.getElementById("notifBadge").hidden = recent.length === 0;
        if (recent.length) document.getElementById("notifBadge").textContent = recent.length;
        list.innerHTML = recent.length ?
            recent.map(a => `<div class="notif-item"><strong>${a.action}</strong><span>${a.detail || ""} · ${UI.timeAgo(a.time)}</span></div>`).join("") :
            `<div class="notif-empty">No notifications yet</div>`;
    }

    /* global search bar → jump to search view */
    document.getElementById("globalSearch").addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            navigate("search");
            document.getElementById("globalSearchPage").value = e.target.value;
            runGlobalSearch(e.target.value);
        }
    });

    /* ---------------------------------------------------------------- */
    /* DASHBOARD VIEW                                                     */
    /* ---------------------------------------------------------------- */
    function renderDashboard() {
        const s = Store.get();
        document.getElementById("welcomeHeading").textContent = `Welcome back, ${currentUser.fullName.split(" ")[0]}`;
        document.getElementById("statFiles").textContent = s.files.length;
        document.getElementById("statCategories").textContent = s.categories.length;
        document.getElementById("statMessages").textContent = s.messages.length;
        const weekAgo = Date.now() - 7 * 86400e3;
        document.getElementById("statActivity").textContent = s.activity.filter(a => new Date(a.time).getTime() > weekAgo).length;

        const usedBytes = s.files.reduce((sum, f) => sum + f.size, 0);
        const totalBytes = 2 * 1024 * 1024 * 1024;
        const pct = Math.min(100, Math.max(2, (usedBytes / totalBytes) * 100));
        document.getElementById("storageFill").style.width = pct + "%";
        document.getElementById("storageText").textContent = `${UI.formatBytes(usedBytes)} of 2 GB`;

        const recentFiles = document.getElementById("recentFiles");
        recentFiles.innerHTML = s.files.length ?
            s.files.slice(0, 5).map(f => `
            <div class="recent-row" data-file="${f.id}">
              ${fileIcon(f.type)}
              <div class="meta"><strong>${f.name}</strong><span>${categoryName(f.category)} · ${UI.timeAgo(f.uploaded)}</span></div>
            </div>`).join("") :
            emptyState("▤", "No files yet", "Upload your first file to get started.", true);
        recentFiles.querySelectorAll("[data-file]").forEach(el => el.addEventListener("click", () => openPreview(el.dataset.file)));

        const catOverview = document.getElementById("categoryOverview");
        catOverview.innerHTML = s.categories.slice(0, 5).map(c => {
            const count = s.files.filter(f => f.category === c.id).length;
            return `<div class="cat-row" data-cat="${c.id}">
          <span class="cat-ico" style="background:${c.color}">${c.icon}</span>
          <div class="meta"><strong>${c.name}</strong><span>${count} file${count === 1 ? "" : "s"}</span></div>
        </div>`;
        }).join("");
        catOverview.querySelectorAll("[data-cat]").forEach(el => el.addEventListener("click", () => {
            navigate("documents");
            document.getElementById("filterCategory").value = el.dataset.cat;
            filterAndRenderFiles();
        }));

        renderActivity(document.getElementById("dashActivity"), 6);
        renderNotifications();
        wireDemoLinks();
    }

    function emptyState(icon, title, text, withDemo) {
        return `<div class="empty-state">
        <div class="empty-ico">${icon}</div>
        <h3>${title}</h3><p>${text}</p>
        ${withDemo ? `<span class="demo-link" data-demo="1">Load a sample preview to see the UI</span>` : ""}
      </div>`;
    }
    function wireDemoLinks() {
      document.querySelectorAll("[data-demo]").forEach(el => {
        el.addEventListener("click", () => {
          Store.seedDemoData();
          UI.toast("Sample preview loaded — this is local demo data only.", "info");
          renderView(document.querySelector(".view:not([hidden])").id.replace("view-", ""));
          updateChatDot();
        });
      });
    }

    function categoryName(id) { const c = Store.get().categories.find(c => c.id === id); return c ? c.name : "Uncategorized"; }

    function renderActivity(container, limit) {
      const items = Store.get().activity.slice(0, limit);
      container.innerHTML = items.length
        ? items.map(a => `<div class="activity-row"><span class="a-dot"></span><span><strong>${a.action}</strong>${a.detail ? " — " + a.detail : ""}</span><span class="a-time">${UI.timeAgo(a.time)}</span></div>`).join("")
        : emptyState("◎", "No activity yet", "Uploads, downloads and edits will show up here.", false);
    }

    /* ---------------------------------------------------------------- */
    /* DOCUMENTS VIEW                                                     */
    /* ---------------------------------------------------------------- */
    let fileViewMode = "grid";
    let filePage = 1;
    const FILES_PER_PAGE = 12;

    function populateCategoryFilter() {
      const sel = document.getElementById("filterCategory");
      sel.innerHTML = `<option value="">All categories</option>` + Store.get().categories.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
    }

    function renderDocuments() {
      populateCategoryFilter();
      filterAndRenderFiles();
    }

    function filterAndRenderFiles() {
    console.log("filterAndRenderFiles called");
      const q = document.getElementById("fileSearch").value.toLowerCase();
      const cat = document.getElementById("filterCategory").value;
      const type = document.getElementById("filterType").value;
      const sort = document.getElementById("sortFiles").value;

      let files = Store.get().files.filter(f =>
        f.name.toLowerCase().includes(q) &&
        (!cat || f.category === cat) &&
        (!type || f.type === type)
      );

      if (sort === "newest") files.sort((a, b) => new Date(b.uploaded) - new Date(a.uploaded));
      if (sort === "oldest") files.sort((a, b) => new Date(a.uploaded) - new Date(b.uploaded));
      if (sort === "name") files.sort((a, b) => a.name.localeCompare(b.name));
      if (sort === "size") files.sort((a, b) => b.size - a.size);

      const totalPages = Math.max(1, Math.ceil(files.length / FILES_PER_PAGE));
      filePage = Math.min(filePage, totalPages);
      const pageFiles = files.slice((filePage - 1) * FILES_PER_PAGE, filePage * FILES_PER_PAGE);

      const container = document.getElementById("filesContainer");
      container.className = `files-grid ${fileViewMode === "list" ? "list-mode" : ""}`;

      if (files.length === 0) {
        container.innerHTML = Store.get().files.length === 0
          ? emptyState("▤", "Your Vault is empty", "Upload your first file to get started, or load a sample preview.", true)
          : emptyState("⌕", "No files match your filters", "Try a different search term or clear your filters.", false);
        wireDemoLinks();
      } else {
        container.innerHTML = pageFiles.map(f => `
          <div class="file-card" data-file="${f.id}">
            <button class="star-btn ${f.starred ? "starred" : ""}" data-star="${f.id}">${f.starred ? "★" : "☆"}</button>
            ${fileIcon(f.type)}
            <div class="file-name">${f.name}</div>
            <div class="file-meta">${UI.formatBytes(f.size)} · ${categoryName(f.category)}</div>
          </div>`).join("");
          console.log("pageFiles:", pageFiles);
          console.log("Number of cards:", container.querySelectorAll("[data-file]").length);
          console.log(container.querySelectorAll("[data-file]"));
        container.querySelectorAll("[data-file]").forEach(el => el.addEventListener("click", (e) => { if (!e.target.dataset.star) openPreview(el.dataset.file); }));
        container.querySelectorAll("[data-star]").forEach(el => el.addEventListener("click", (e) => {
          e.stopPropagation();
          const f = Store.get().files.find(f => f.id === el.dataset.star);
          Store.updateFile(f.id, { starred: !f.starred });
          filterAndRenderFiles();
        }));
      }

      const pag = document.getElementById("filesPagination");
      pag.innerHTML = totalPages > 1
        ? Array.from({ length: totalPages }, (_, i) => `<button class="${i + 1 === filePage ? "active" : ""}" data-page="${i + 1}">${i + 1}</button>`).join("")
        : "";
      pag.querySelectorAll("[data-page]").forEach(b => b.addEventListener("click", () => { filePage = parseInt(b.dataset.page); filterAndRenderFiles(); }));
    }

    ["fileSearch"].forEach(id => document.getElementById(id).addEventListener("input", UI.debounce(() => { filePage = 1; filterAndRenderFiles(); }, 200)));
    ["filterCategory", "filterType", "sortFiles"].forEach(id => document.getElementById(id).addEventListener("change", () => { filePage = 1; filterAndRenderFiles(); }));

    document.getElementById("gridViewBtn").addEventListener("click", () => { fileViewMode = "grid"; document.getElementById("gridViewBtn").classList.add("active"); document.getElementById("listViewBtn").classList.remove("active"); filterAndRenderFiles(); });
    document.getElementById("listViewBtn").addEventListener("click", () => { fileViewMode = "list"; document.getElementById("listViewBtn").classList.add("active"); document.getElementById("gridViewBtn").classList.remove("active"); filterAndRenderFiles(); });

    let activePreviewId = null;

    function openPreview(id) {

const previewModal = document.getElementById("filePreviewModal");


        console.log("===== openPreview START =====");

        console.log("Clicked ID:", id);

        const f = Store.get().files.find(file => file.id == id);

        console.log("File:", f);

        if (!f) {
            console.log("File not found");
            return;
        }

        activePreviewId = id;

        const modal = document.getElementById("filePreviewModal");

        console.log("Modal:", modal);

        console.log("1");

        document.getElementById("previewFileName").textContent = f.name;

        console.log("2");

        document.getElementById("previewBody").innerHTML =
            f.type === "image"
            ? `<div>Image Preview</div>`
            : `<div>${f.name}</div>`;

        console.log("3");

        document.getElementById("previewStarBtn").textContent =
            f.starred ? "★ Starred" : "☆ Star";

        console.log("4");

        console.log("Hidden before:", modal.hidden);

        modal.hidden = false;

        console.log("Hidden after:", modal.hidden);

        console.log("Display:", getComputedStyle(modal).display);
        console.log("Visibility:", getComputedStyle(modal).visibility);
        console.log("Opacity:", getComputedStyle(modal).opacity);

        console.log("===== openPreview END =====");
    }
    /* Close button (X) */
    document.getElementById("closePreviewModal").addEventListener("click", () => {
        document.getElementById("filePreviewModal").hidden = true;
    });

    /* Star toggle */
    document.getElementById("previewStarBtn").addEventListener("click", () => {
        const file = Store.get().files.find(f => f.id == activePreviewId);
        if (!file) { UI.toast("File not found", "error"); return; }

        Store.updateFile(file.id, { starred: !file.starred });
        document.getElementById("previewStarBtn").textContent = file.starred ? "★ Starred" : "☆ Star";
        Store.logActivity(file.starred ? "Starred a file" : "Unstarred a file", file.name);
        filterAndRenderFiles();
        renderDashboard();
    });

    /* Rename */
    document.getElementById("previewRenameBtn").addEventListener("click", () => {
        const file = Store.get().files.find(f => f.id == activePreviewId);
        if (!file) { UI.toast("File not found", "error"); return; }

        const newName = prompt("Rename file", file.name);
        if (!newName || !newName.trim() || newName.trim() === file.name) return;

        Store.updateFile(file.id, { name: newName.trim() });
        Store.logActivity("Renamed a file", `${file.name} → ${newName.trim()}`);
        document.getElementById("previewFileName").textContent = newName.trim();
        filterAndRenderFiles();
        renderDashboard();
        UI.toast("File renamed.", "success");
    });

    /* Move to... */
    document.getElementById("previewMoveBtn").addEventListener("click", () => {
        const file = Store.get().files.find(f => f.id == activePreviewId);
        if (!file) { UI.toast("File not found", "error"); return; }

        const cats = Store.get().categories;
        const list = cats.map((c, i) => `${i + 1}. ${c.name}`).join("\n");
        const choice = prompt(`Move "${file.name}" to which category?\n\n${list}\n\nEnter a number:`);
        const idx = parseInt(choice) - 1;
        if (isNaN(idx) || idx < 0 || idx >= cats.length) return;

        Store.updateFile(file.id, { category: cats[idx].id });
        Store.logActivity("Moved a file", `${file.name} → ${cats[idx].name}`);
        filterAndRenderFiles();
        renderDashboard();
        UI.toast(`Moved to ${cats[idx].name}.`, "success");
    });
    /* ---------------------------------------------------------------- */
    /* UPLOAD VIEW                                                        */
    /* ---------------------------------------------------------------- */
    const dropzone = document.getElementById("dropzone");
    ["dragenter", "dragover"].forEach(evt => dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.add("dragover"); }));
    ["dragleave", "drop"].forEach(evt => dropzone.addEventListener(evt, (e) => { e.preventDefault(); dropzone.classList.remove("dragover"); }));
    dropzone.addEventListener("drop", (e) => handleFiles(e.dataTransfer.files));
    document.getElementById("browseBtn").addEventListener("click", () => document.getElementById("fileInput").click());
    document.getElementById("fileInput").addEventListener("change", (e) => handleFiles(e.target.files));

    function guessType(name) {
      const ext = name.split(".").pop().toLowerCase();
      if (["png", "jpg", "jpeg", "gif", "svg"].includes(ext)) return "image";
      if (["zip", "rar"].includes(ext)) return "archive";
      if (["mp4", "avi", "mov", "mp3", "wav"].includes(ext)) return "media";
      if (["java", "c", "cpp", "py", "js", "html", "css", "json", "xml", "sql"].includes(ext)) return "code";
      return "doc";
    }

    async function handleFiles(fileList) {

      for (const file of Array.from(fileList)) {

        const row = document.createElement("div");
        row.className = "upload-row";

        const type = guessType(file.name);

        row.innerHTML =
          `${fileIcon(type)}
          <div class="u-meta">
            <strong>${file.name}</strong>
            <div class="upload-progress">
              <div class="upload-progress-fill"></div>
            </div>
          </div>
          <span class="badge" data-status>Uploading...</span>`;

        document.getElementById("uploadQueue").prepend(row);

        try {

          // Create FormData
          const formData = new FormData();
          formData.append("file", file);
          formData.append("category", "documents");

          // JWT Token
          const token = localStorage.getItem("vaultify_token");

          // Upload to Spring Boot
          const response = await fetch(
            "http://localhost:8081/api/files/upload",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`
              },
              body: formData
            }
          );

          if (!response.ok) {
            throw new Error("Upload failed");
          }

          // Response from backend
          const savedFile = await response.json();

          let pct = 0;

          const fill = row.querySelector(".upload-progress-fill");

          const timer = setInterval(() => {

            pct += 10;

            if (pct >= 100) {

              pct = 100;

              clearInterval(timer);

              row.classList.add("done");

              row.querySelector("[data-status]").textContent = "Done";
              row.querySelector("[data-status]").classList.add("badge-success");

              Store.addFile({

                id: savedFile.id,
                name: savedFile.originalFilename,
                category: savedFile.category,
                type: type,
                size: savedFile.fileSize,
                starred: savedFile.starred,
                uploaded: savedFile.uploadDate

              });

              UI.toast(`${savedFile.originalFilename} uploaded`, "success");
            }

            fill.style.width = pct + "%";

          }, 150);

        } catch (error) {

          console.error(error);

          row.querySelector("[data-status]").textContent = "Failed";

          UI.toast("Upload failed", "error");
        }
      }
    }
        /* ---------------------------------------------------------------- */
    /* CATEGORIES VIEW                                                    */
    /* ---------------------------------------------------------------- */
    const ICONS = ["▤", "▧", "◧", "◑", "▦", "★", "⌕", "◎", "⛨", "✦", "◫", "◔"];
    const COLORS = ["var(--cat-blue)", "var(--cat-teal)", "var(--cat-plum)", "var(--cat-clay)", "var(--cat-olive)", "var(--cat-slate)"];
    let editingCategoryId = null;

    function renderCategories() {
      const s = Store.get();
      const grid = document.getElementById("categoriesGrid");
      grid.innerHTML = s.categories.map(c => {
        const count = s.files.filter(f => f.category === c.id).length;
        const pct = s.files.length ? Math.round((count / s.files.length) * 100) : 0;
        return `<div class="card category-card" data-cat="${c.id}">
          <span class="cat-ico" style="background:${c.color}">${c.icon}</span>
          <h4>${c.name}</h4>
          <div class="cat-count">${count} file${count === 1 ? "" : "s"}</div>
          <div class="cat-bar"><div class="cat-bar-fill" style="width:${pct}%;background:${c.color}"></div></div>
        </div>`;
      }).join("");
      grid.querySelectorAll("[data-cat]").forEach(el => el.addEventListener("click", () => {
        navigate("documents");
        document.getElementById("filterCategory").value = el.dataset.cat;
        filterAndRenderFiles();
      }));
    }

    function openCategoryModal(editId) {
      editingCategoryId = editId || null;
      const cat = editId ? Store.get().categories.find(c => c.id === editId) : null;
      document.getElementById("categoryModalTitle").textContent = editId ? "Edit category" : "New category";
      document.getElementById("categoryName").value = cat ? cat.name : "";

      const iconPicker = document.getElementById("iconPicker");
      iconPicker.innerHTML = ICONS.map(i => `<button type="button" data-icon="${i}" class="${cat && cat.icon === i ? "selected" : ""}">${i}</button>`).join("");
      iconPicker.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        iconPicker.querySelectorAll("button").forEach(x => x.classList.remove("selected"));
        b.classList.add("selected");
      }));

      const colorPicker = document.getElementById("colorPicker");
      colorPicker.innerHTML = COLORS.map(c => `<button type="button" data-color="${c}" style="background:${c}" class="${cat && cat.color === c ? "selected" : ""}"></button>`).join("");
      colorPicker.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
        colorPicker.querySelectorAll("button").forEach(x => x.classList.remove("selected"));
        b.classList.add("selected");
      }));

      if (!cat) { iconPicker.querySelector("button").classList.add("selected"); colorPicker.querySelector("button").classList.add("selected"); }
      document.getElementById("categoryModal").hidden = false;
    }
    document.getElementById("newCategoryBtn").addEventListener("click", () => openCategoryModal());
    document.getElementById("closeCategoryModal").addEventListener("click", () => document.getElementById("categoryModal").hidden = true);
    document.getElementById("saveCategoryBtn").addEventListener("click", () => {
      const name = document.getElementById("categoryName").value.trim();
      const icon = document.querySelector("#iconPicker .selected")?.dataset.icon || "▤";
      const color = document.querySelector("#colorPicker .selected")?.dataset.color || "var(--primary)";
      if (!name) { UI.toast("Give the category a name.", "error"); return; }
      if (editingCategoryId) {
        Store.updateCategory(editingCategoryId, { name, icon, color });
        Store.logActivity("Updated a category", name);
      } else {
        Store.addCategory({ id: crypto.randomUUID(), name, icon, color });
        Store.logActivity("Created a category", name);
      }
      document.getElementById("categoryModal").hidden = true;
      renderCategories();
      UI.toast("Category saved.", "success");
    });

    /* ---------------------------------------------------------------- */
    /* SELF CHAT VIEW                                                     */
    /* ---------------------------------------------------------------- */
    let chatSearchTerm = "";
    let chatPinnedOnly = false;

    function fmtTime(iso) { return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
    function fmtDateLabel(iso) {
      const d = new Date(iso), today = new Date();
      const diffDays = Math.floor((today.setHours(0,0,0,0) - new Date(d).setHours(0,0,0,0)) / 86400000);
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
    }

    function renderChat() {
      // Opening Self Chat means the user has now seen everything currently in it.
      Store.markChatSeen();
      updateChatDot();

      const body = document.getElementById("chatBody");
      let msgs = Store.get().messages.slice().sort((a, b) => new Date(a.time) - new Date(b.time));
      if (chatSearchTerm) msgs = msgs.filter(m => (m.text || m.fileName || "").toLowerCase().includes(chatSearchTerm.toLowerCase()));
      if (chatPinnedOnly) msgs = msgs.filter(m => m.pinned);

      if (msgs.length === 0) {
        body.innerHTML = emptyState("★", chatSearchTerm || chatPinnedOnly ? "No matching messages" : "Nothing here yet", chatSearchTerm || chatPinnedOnly ? "Try a different search." : "Save a note, a link, or a file to yourself to get started.", !chatSearchTerm && !chatPinnedOnly);
        wireDemoLinks();
        return;
      }

      let html = "";
      let lastDate = null;
      msgs.forEach(m => {
        const dateLabel = fmtDateLabel(m.time);
        if (dateLabel !== lastDate) { html += `<div class="date-divider"><span>${dateLabel}</span></div>`; lastDate = dateLabel; }
        html += renderMessage(m);
      });
      body.innerHTML = html;
      body.scrollTop = body.scrollHeight;

      body.querySelectorAll("[data-msg]").forEach(el => {
        el.addEventListener("contextmenu", (e) => { e.preventDefault(); openContextMenu(e.clientX, e.clientY, el.dataset.msg); });
        el.addEventListener("dblclick", () => openContextMenu(null, null, el.dataset.msg, el));
      });
    }

    function renderMessage(m) {
      let inner = "";
      if (m.type === "file") {
        inner = `<div class="msg-file">${fileIcon(m.fileTypeGuess || "doc")}<div><div class="mf-name">${m.fileName}</div><div class="mf-size">${UI.formatBytes(m.fileSize || 0)}</div></div></div>`;
      } else if (m.type === "code") {
        inner = `<span class="msg-text mono">${escapeHtml(m.text)}</span>`;
      } else {
        inner = `<span class="msg-text">${escapeHtml(m.text)}</span>`;
      }
      return `<div class="msg-row">
        <div class="msg-bubble ${m.pinned ? "pinned" : ""}" data-msg="${m.id}">
          ${m.pinned ? `<span class="pin-flag">📌</span>` : ""}
          ${inner}
          <div class="msg-time">${m.edited ? `<span class="msg-edited">edited</span>` : ""}${fmtTime(m.time)}</div>
        </div>
      </div>`;
    }
    function escapeHtml(s) { return (s || "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }

    /* composer */
    const chatInput = document.getElementById("chatInput");
    chatInput.addEventListener("input", () => { chatInput.style.height = "auto"; chatInput.style.height = Math.min(120, chatInput.scrollHeight) + "px"; });
    chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); document.getElementById("chatComposer").requestSubmit(); }
    });
    document.getElementById("chatComposer").addEventListener("submit", (e) => {
      e.preventDefault();
      const text = chatInput.value.trim();
      if (!text) return;
      const isCode = /^(public |function |def |class |import |const |let |var |#include)/.test(text) || text.includes("\n");
      Store.addMessage({ id: crypto.randomUUID(), type: isCode && text.length > 40 ? "code" : "text", text, pinned: false, time: new Date().toISOString() });
      Store.logActivity("Saved a self-chat message");
      Store.markChatSeen(); // user is actively composing in this view, so it's seen
      updateChatDot();
      chatInput.value = ""; chatInput.style.height = "auto";
      renderChat();
    });

    document.getElementById("chatAttachBtn").addEventListener("click", () => document.getElementById("chatFileInput").click());
    document.getElementById("chatFileInput").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      Store.addMessage({ id: crypto.randomUUID(), type: "file", fileName: file.name, fileSize: file.size, fileTypeGuess: guessType(file.name), pinned: false, time: new Date().toISOString() });
      Store.logActivity("Shared a file in Self Chat", file.name);
      Store.markChatSeen();
      updateChatDot();
      renderChat();
      UI.toast("File attached to Self Chat.", "success");
    });

    const chatShell = document.querySelector(".chat-shell");
    chatShell.addEventListener("dragover", (e) => e.preventDefault());
    chatShell.addEventListener("drop", (e) => {
      e.preventDefault();
      Array.from(e.dataTransfer.files).forEach(file => {
        Store.addMessage({ id: crypto.randomUUID(), type: "file", fileName: file.name, fileSize: file.size, fileTypeGuess: guessType(file.name), pinned: false, time: new Date().toISOString() });
      });
      Store.logActivity("Dropped file(s) into Self Chat");
      Store.markChatSeen();
      updateChatDot();
      renderChat();
    });

    /* emoji picker */
    const EMOJIS = ["😀","😂","👍","🙏","🔥","✅","📌","📎","💡","❤️","🎉","😴"];
    document.getElementById("chatEmojiBtn").addEventListener("click", () => {
      const picker = document.getElementById("emojiPicker");
      picker.innerHTML = EMOJIS.map(e => `<span>${e}</span>`).join("");
      picker.hidden = !picker.hidden;
      picker.querySelectorAll("span").forEach(s => s.addEventListener("click", () => { chatInput.value += s.textContent; picker.hidden = true; chatInput.focus(); }));
    });

    /* search + pinned toggle in chat */
    document.getElementById("chatSearchBtn").addEventListener("click", () => {
      const bar = document.getElementById("chatSearchBar");
      bar.hidden = !bar.hidden;
      if (!bar.hidden) document.getElementById("chatSearchInput").focus();
    });
    document.getElementById("chatSearchInput").addEventListener("input", (e) => { chatSearchTerm = e.target.value; renderChat(); });
    document.getElementById("chatPinnedBtn").addEventListener("click", () => { chatPinnedOnly = !chatPinnedOnly; document.getElementById("chatPinnedBtn").style.color = chatPinnedOnly ? "var(--warning)" : ""; renderChat(); });

    /* context menu: edit / delete / pin / copy */
    function openContextMenu(x, y, msgId, anchorEl) {
      const menu = document.getElementById("msgContextMenu");
      const m = Store.get().messages.find(m => m.id === msgId);
      menu.innerHTML = `
        <button data-act="copy">Copy</button>
        ${m.type !== "file" ? `<button data-act="edit">Edit</button>` : ""}
        <button data-act="pin">${m.pinned ? "Unpin" : "Pin"}</button>
        <button data-act="delete" class="danger">Delete</button>`;
      let px = x, py = y;
      if (!px && anchorEl) { const r = anchorEl.getBoundingClientRect(); px = r.left; py = r.bottom + 6; }
      menu.style.left = Math.min(px, window.innerWidth - 180) + "px";
      menu.style.top = Math.min(py, window.innerHeight - 160) + "px";
      menu.hidden = false;

    }
    document.addEventListener("click", (e) => { if (!e.target.closest(".context-menu")) document.getElementById("msgContextMenu").hidden = true; });

    /* ---------------------------------------------------------------- */
    /* GLOBAL SEARCH VIEW                                                  */
    /* ---------------------------------------------------------------- */
    document.getElementById("globalSearchPage").addEventListener("input", UI.debounce((e) => runGlobalSearch(e.target.value), 200));
    function runGlobalSearch(term) {
      const q = (term || "").toLowerCase().trim();
      const container = document.getElementById("searchResults");
      if (!q) { container.innerHTML = ""; return; }
      const s = Store.get();
      const files = s.files.filter(f => f.name.toLowerCase().includes(q));
      const cats = s.categories.filter(c => c.name.toLowerCase().includes(q));
      const msgs = s.messages.filter(m => (m.text || m.fileName || "").toLowerCase().includes(q));

      if (!files.length && !cats.length && !msgs.length) { container.innerHTML = emptyState("⌕", "No results", `Nothing matches "${term}".`, false); return; }

      container.innerHTML = `
        ${files.length ? `<div class="result-group"><h4>Files (${files.length})</h4><div class="files-grid">${files.map(f => `<div class="file-card" data-file="${f.id}">${fileIcon(f.type)}<div class="file-name">${f.name}</div><div class="file-meta">${categoryName(f.category)}</div></div>`).join("")}</div></div>` : ""}
        ${cats.length ? `<div class="result-group"><h4>Categories (${cats.length})</h4><div class="categories-grid">${cats.map(c => `<div class="card category-card" data-cat="${c.id}"><span class="cat-ico" style="background:${c.color}">${c.icon}</span><h4>${c.name}</h4></div>`).join("")}</div></div>` : ""}
        ${msgs.length ? `<div class="result-group"><h4>Self Chat (${msgs.length})</h4><div class="recent-list">${msgs.map(m => `<div class="recent-row" data-msg-jump="1"><span class="file-ico" style="background:var(--primary)">★</span><div class="meta"><strong>${(m.text || m.fileName || "").slice(0, 60)}</strong><span>${fmtTime(m.time)}</span></div></div>`).join("")}</div></div>` : ""}
      `;
    container.querySelectorAll("[data-file]").forEach(el => {

        el.addEventListener("click", function (e) {

            console.log("===== FILE CLICKED =====");
            console.log("Clicked element:", this);
            console.log("File ID:", this.dataset.file);

            if (!e.target.dataset.star) {
                openPreview(this.dataset.file);
            }

        });

    });
      container.querySelectorAll("[data-cat]").forEach(el => el.addEventListener("click", () => { navigate("documents"); document.getElementById("filterCategory").value = el.dataset.cat; filterAndRenderFiles(); }));
      container.querySelectorAll("[data-msg-jump]").forEach(el => el.addEventListener("click", () => navigate("selfchat")));
    }

    /* ---------------------------------------------------------------- */
    /* PROFILE VIEW                                                       */
    /* ---------------------------------------------------------------- */
    function renderProfile() {
      const s = Store.get();
      document.getElementById("profileAvatarLg").textContent = initials(currentUser.fullName);
      document.getElementById("profileName").textContent = currentUser.fullName;
      document.getElementById("profileEmail").textContent = currentUser.email;
      document.getElementById("editFullName").value = currentUser.fullName;
      document.getElementById("editEmail").value = currentUser.email;
      document.getElementById("profileJoined").textContent = new Date().toLocaleDateString([], { month: "short", year: "numeric" });
      document.getElementById("profileStorage").textContent = UI.formatBytes(s.files.reduce((sum, f) => sum + f.size, 0));
      document.getElementById("profileFileCount").textContent = s.files.length;
    }
    document.getElementById("saveProfileBtn").addEventListener("click", () => {
      const name = document.getElementById("editFullName").value.trim();
      if (!name) return;
      currentUser.fullName = name;
      API.setUser(currentUser);
      document.getElementById("userChipName").textContent = name;
      document.getElementById("userAvatar").textContent = initials(name);
      Store.logActivity("Updated profile", "Name changed");
      renderProfile();
      UI.toast("Profile updated.", "success");
    });
    document.getElementById("changePasswordBtn").addEventListener("click", () => {
      const cur = document.getElementById("curPassword").value;
      const next = document.getElementById("newPassword").value;
      if (!cur || next.length < 8) { UI.toast("Enter your current password and a new one (8+ characters).", "error"); return; }
      Store.logActivity("Changed password");
      document.getElementById("curPassword").value = "";
      document.getElementById("newPassword").value = "";
      UI.toast("Password updated.", "success");
    });

    /* ---------------------------------------------------------------- */
    /* SETTINGS VIEW                                                       */
    /* ---------------------------------------------------------------- */
    document.getElementById("deleteAccountBtn").addEventListener("click", () => {
      confirmAction("Delete your account?", "This permanently removes your vault, files and self-chat. This cannot be undone.", () => {
        localStorage.removeItem(`vaultify_vault_${currentUser.email}`);
        API.Auth.logout();
        window.location.href = "index.html";
      });
    });

    /* ---------------------------------------------------------------- */
    /* ADMIN VIEW (mock platform data)                                     */
    /* ---------------------------------------------------------------- */
    function renderAdmin() {
      const s = Store.get();
      const mockUsers = [
        { name: currentUser.fullName, email: currentUser.email, files: s.files.length, storage: s.files.reduce((a, f) => a + f.size, 0), status: "Active" },
        { name: "Aakash Kumar", email: "aakash@vaultify.app", files: 14, storage: 42_000_000, status: "Active" },
        { name: "Meera Nair", email: "meera@vaultify.app", files: 6, storage: 8_000_000, status: "Disabled" },
      ];
      document.getElementById("adminUsers").textContent = mockUsers.length;
      document.getElementById("adminFiles").textContent = mockUsers.reduce((a, u) => a + u.files, 0);
      document.getElementById("adminCategories").textContent = s.categories.length;
      document.getElementById("adminStorage").textContent = UI.formatBytes(mockUsers.reduce((a, u) => a + u.storage, 0));

      const tbody = document.querySelector("#adminUserTable tbody");
      function draw(users) {
        tbody.innerHTML = users.map(u => `<tr>
          <td>${u.name}</td><td>${u.email}</td><td>${u.files}</td><td>${UI.formatBytes(u.storage)}</td>
          <td><span class="badge ${u.status === "Active" ? "badge-success" : "badge-danger"}">${u.status}</span></td>
          <td><button class="btn btn-ghost btn-sm" data-toggle="${u.email}">${u.status === "Active" ? "Disable" : "Enable"}</button></td>
        </tr>`).join("");
        tbody.querySelectorAll("[data-toggle]").forEach(b => b.addEventListener("click", () => {
          const u = mockUsers.find(u => u.email === b.dataset.toggle);
          u.status = u.status === "Active" ? "Disabled" : "Active";
          draw(mockUsers);
          UI.toast(`${u.name} ${u.status === "Active" ? "enabled" : "disabled"}.`, "info");
        }));
      }
      draw(mockUsers);

      document.getElementById("adminUserSearch").oninput = UI.debounce((e) => {
        const q = e.target.value.toLowerCase();
        draw(mockUsers.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
      }, 200);

      renderActivity(document.getElementById("adminActivity"), 10);
    }

    /* ---------------------------------------------------------------- */
    /* CONFIRM MODAL (shared)                                             */
    /* ---------------------------------------------------------------- */
    function confirmAction(title, message, onConfirm) {

        const modal = document.getElementById("confirmModal");
        const titleEl = document.getElementById("confirmTitle");
        const bodyEl = document.getElementById("confirmBody");
        const okBtn = document.getElementById("confirmOk");
        const cancelBtn = document.getElementById("confirmCancel");

        titleEl.textContent = title;
        bodyEl.textContent = message;

        modal.hidden = false;

        function closeModal() {
            modal.hidden = true;

            okBtn.onclick = null;
            cancelBtn.onclick = null;
            modal.onclick = null;
        }

        okBtn.onclick = () => {
            closeModal();
            onConfirm();
        };

        cancelBtn.onclick = () => {
            closeModal();
        };

        modal.onclick = (e) => {
            if (e.target === modal) {
                closeModal();
            }
        };
    }

    /* ---------------------------------------------------------------- */
    /* INIT                                                                */
    /* ---------------------------------------------------------------- */
    navigate(window.location.hash.replace("#", "") || "dashboard");
document.getElementById("previewDeleteBtn").addEventListener("click", () => {

    const file = Store.get().files.find(
        f => f.id == activePreviewId
    );

    if (!file) {
        UI.toast("File not found", "error");
        return;
    }

    confirmAction(
        "Delete File",
        `Are you sure you want to delete "${file.name}"?`,
        () => {

            Store.deleteFile(file.id);

            Store.logActivity(
                "Deleted a file",
                file.name
            );

            document.getElementById("filePreviewModal").hidden = true;

            filterAndRenderFiles();

            renderDashboard();

            UI.toast(
                "File deleted successfully.",
                "success"
            );
        }
    );
});
document.getElementById("filePreviewModal").addEventListener("click", (e) => {

    if (e.target.id === "filePreviewModal") {
        e.currentTarget.hidden = true;
    }

});
document.getElementById("previewDownloadBtn").addEventListener("click", async () => {
    const file = Store.get().files.find(f => f.id == activePreviewId);

    if (!file) {
        UI.toast("File not found", "error");
        return;
    }

    try {
        const token = localStorage.getItem("vaultify_token");

        const response = await fetch(
            `http://localhost:8081/api/files/download/${file.id}`,
            {
                method: "GET",
                headers: { Authorization: `Bearer ${token}` }
            }
        );

        if (!response.ok) throw new Error("Download failed");

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

        Store.logActivity("Downloaded a file", file.name);
        UI.toast(`${file.name} downloaded`, "success");
    } catch (err) {
        console.error(err);
        UI.toast("Download failed", "error");
    }
});