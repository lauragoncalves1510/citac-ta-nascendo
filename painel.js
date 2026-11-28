document.addEventListener("DOMContentLoaded", () => {
    // 1. Alternância e Deslize da Sidebar
    const sidebar = document.getElementById("sidebar");
    const sidebarToggle = document.getElementById("sidebar-toggle");
    const openSidebarBtn = document.getElementById("open-sidebar-btn");

    sidebarToggle.addEventListener("change", () => {
        if (!sidebarToggle.checked) {
            sidebar.classList.add("collapsed");
            document.body.classList.add("sidebar-collapsed");
            openSidebarBtn.classList.add("visible");
        }
    });

    openSidebarBtn.addEventListener("click", () => {
        sidebar.classList.remove("collapsed");
        document.body.classList.remove("sidebar-collapsed");
        openSidebarBtn.classList.remove("visible");
        sidebarToggle.checked = true;
    });

    // 2. Dropdowns do Histórico
    const dropdownBtns = document.querySelectorAll(".dropdown-btn");
    dropdownBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            const subMenu = btn.nextElementSibling;
            subMenu.classList.toggle("open");
        });
    });

    // 3. Controle dos Modais
    const modalButtons = document.querySelectorAll(".btn-modal");
    const closeButtons = document.querySelectorAll(".close-modal");
    const overlays = document.querySelectorAll(".modal-overlay");

    modalButtons.forEach(button => {
        button.addEventListener("click", () => {
            const targetId = button.getAttribute("data-target");
            const targetModal = document.getElementById(targetId);
            if (targetModal) targetModal.classList.add("active");
        });
    });

    closeButtons.forEach(button => {
        button.addEventListener("click", () => {
            button.closest(".modal-overlay").classList.remove("active");
        });
    });

    overlays.forEach(overlay => {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) overlay.classList.remove("active");
        });
    });

    // 4. Barra de Pesquisa e Alternância de Página (Eventos / Projetos)
    const searchBtn = document.getElementById("search-btn");
    const searchContainer = document.querySelector(".search-container");
    const searchInput = document.getElementById("search-input");
    const navViewToggle = document.getElementById("nav-view-toggle");
    const pageTitle = document.getElementById("page-title");

    // 5. Seleção de Avatares no Perfil
    const avatarOptions = document.querySelectorAll(".avatar-option");
    avatarOptions.forEach(option => {
        option.addEventListener("click", () => {
            avatarOptions.forEach(opt => opt.classList.remove("selected"));
            option.classList.add("selected");
        });
    });

    // 6. Autenticação e Diferenciação de Conta (Aluno / Professor / Visitante)
    const urlParams = new URLSearchParams(window.location.search);
    const isVisitorParam = urlParams.get("visitante") === "1" || urlParams.get("demo") === "1";
    const sidebarUserName = document.getElementById("sidebar-user-name");
    const sidebarUserRole = document.getElementById("sidebar-user-role");
    const profileRoleBadge = document.getElementById("profile-role-badge");
    const navNovoEvento = document.getElementById("nav-novo-evento");
    const navNovoProjeto = document.getElementById("nav-novo-projeto");
    const navSeusEventos = document.getElementById("nav-seus-eventos");
    const navSeusProjetos = document.getElementById("nav-seus-projetos");
    const profileAvatarSection = document.getElementById("profile-avatar-section");
    const profileVisitorNotice = document.getElementById("profile-visitor-notice");
    const btnVisitorLogin = document.getElementById("btn-visitor-login");
    const profileForm = document.getElementById("profile-form");
    const profileNome = document.getElementById("profile-nome");
    const profileEmail = document.getElementById("profile-email");
    const profileTelefone = document.getElementById("profile-telefone");
    const profileFeedback = document.getElementById("profile-feedback");
    const btnLogout = document.getElementById("btn-logout");
    const btnDeleteAccount = document.getElementById("btn-delete-account");

    // Associações Professor <-> Aluno no Perfil
    const profileAssociationsProf = document.getElementById("profile-associations-prof");
    const profileAssociationsAluno = document.getElementById("profile-associations-aluno");
    const formAssociarAluno = document.getElementById("form-associar-aluno");
    const associarAlunoEmail = document.getElementById("associar-aluno-email");
    const associarFeedback = document.getElementById("associar-feedback");
    const professorAlunosList = document.getElementById("professor-alunos-list");
    const alunoProfessoresList = document.getElementById("aluno-professores-list");

    // 7. Elementos do Sistema de Eventos
    const eventsGrid = document.getElementById("events-grid");
    const myEventsList = document.getElementById("my-events-list");
    const formCadastroEvento = document.getElementById("form-cadastro-evento");
    const eventoNome = document.getElementById("evento-nome");
    const eventoDescricao = document.getElementById("evento-descricao");
    const fileUpload = document.getElementById("file-upload");
    const eventoImagePreview = document.getElementById("evento-image-preview");
    const eventoFeedback = document.getElementById("evento-feedback");
    const btnSubmitEvento = document.getElementById("btn-submit-evento");
    const modalCadastroItem = document.getElementById("modal-cadastro-item");

    const modalDetalheEvento = document.getElementById("modal-detalhe-evento");
    const detalheTitulo = document.getElementById("detalhe-evento-titulo");
    const detalheImagem = document.getElementById("detalhe-evento-imagem");
    const detalheDescricao = document.getElementById("detalhe-evento-descricao");
    const detalheCriador = document.getElementById("detalhe-evento-criador");
    const btnDeleteEvento = document.getElementById("btn-delete-evento");

    // 8. Elementos do Sistema de Projetos
    const projectsGrid = document.getElementById("projects-grid");
    const myProjectsList = document.getElementById("my-projects-list");
    const modalCadastroProjeto = document.getElementById("modal-cadastro-projeto");
    const formCadastroProjeto = document.getElementById("form-cadastro-projeto");
    const projetoNome = document.getElementById("projeto-nome");
    const projetoDescricao = document.getElementById("projeto-descricao");
    const projetoLinks = document.getElementById("projeto-links");
    const projetoFileUpload = document.getElementById("projeto-file-upload");
    const projetoImagePreview = document.getElementById("projeto-image-preview");
    const projetoAlunosList = document.getElementById("projeto-alunos-list");
    const projetoFeedback = document.getElementById("projeto-feedback");
    const btnSubmitProjeto = document.getElementById("btn-submit-projeto");

    const modalDetalheProjeto = document.getElementById("modal-detalhe-projeto");
    const detalheProjetoTitulo = document.getElementById("detalhe-projeto-titulo");
    const detalheProjetoImagem = document.getElementById("detalhe-projeto-imagem");
    const detalheProjetoDescricao = document.getElementById("detalhe-projeto-descricao");
    const detalheProjetoLinks = document.getElementById("detalhe-projeto-links");
    const detalheProjetoEquipe = document.getElementById("detalhe-projeto-equipe");
    const btnDeleteProjeto = document.getElementById("btn-delete-projeto");

    let currentUser = null;
    let isVisitorMode = isVisitorParam;
    let currentView = "eventos";
    let selectedEventImageDataUrl = null;
    let selectedEventId = null;
    let selectedProjectImageDataUrl = null;
    let selectedProjectId = null;
    let associatedStudents = [];

    function showFeedback(el, message, type) {
        if (!el) return;
        el.textContent = message;
        el.className = `modal-feedback ${type}`;
    }

    function clearFeedback(el) {
        if (!el) return;
        el.textContent = "";
        el.className = "modal-feedback";
    }

    function setActiveView(view) {
        currentView = view === "projetos" ? "projetos" : "eventos";
        if (currentView === "projetos") {
            pageTitle.textContent = "PROJETOS";
            navViewToggle.textContent = "EVENTOS";
            eventsGrid.style.display = "none";
            projectsGrid.style.display = "grid";
        } else {
            pageTitle.textContent = "EVENTOS";
            navViewToggle.textContent = "PROJETOS";
            projectsGrid.style.display = "none";
            eventsGrid.style.display = "grid";
        }
    }

    if (navViewToggle) {
        navViewToggle.addEventListener("click", (e) => {
            e.preventDefault();
            const nextView = currentView === "eventos" ? "projetos" : "eventos";
            setActiveView(nextView);
            const query = searchInput?.value.trim() || "";
            if (nextView === "projetos") {
                loadProjects(query);
            } else {
                loadEvents(query);
            }
        });
    }

    function applyVisitorMode() {
        isVisitorMode = true;
        currentUser = { id: null, nome: "Visitante", tipo: "visitante" };
        if (sidebarUserName) sidebarUserName.textContent = "Visitante";
        if (sidebarUserRole) sidebarUserRole.textContent = "Visitante";
        if (profileRoleBadge) profileRoleBadge.textContent = "Modo Visitante";

        if (navNovoEvento) navNovoEvento.style.display = "none";
        if (navNovoProjeto) navNovoProjeto.style.display = "none";
        if (navSeusEventos) navSeusEventos.style.display = "none";
        if (navSeusProjetos) navSeusProjetos.style.display = "none";

        if (profileAvatarSection) profileAvatarSection.style.display = "none";
        if (profileForm) profileForm.style.display = "none";
        if (profileAssociationsProf) profileAssociationsProf.style.display = "none";
        if (profileAssociationsAluno) profileAssociationsAluno.style.display = "none";
        if (profileVisitorNotice) profileVisitorNotice.style.display = "flex";
    }

    if (btnVisitorLogin) {
        btnVisitorLogin.addEventListener("click", async () => {
            try {
                await fetch("/api/logout", { method: "POST" });
            } finally {
                window.location.href = "login.html";
            }
        });
    }

    function applyUserSession(usuario) {
        if (usuario.tipo === "visitante") {
            applyVisitorMode();
            return;
        }
        isVisitorMode = false;
        currentUser = usuario;
        const roleLabel = usuario.tipo === "professor" ? "Professor" : "Aluno";
        if (sidebarUserName) sidebarUserName.textContent = usuario.nome;
        if (sidebarUserRole) sidebarUserRole.textContent = roleLabel;
        if (profileRoleBadge) profileRoleBadge.textContent = `Conta: ${roleLabel}`;
        if (profileNome) profileNome.value = usuario.nome || "";
        if (profileEmail) profileEmail.value = usuario.email || "";
        if (profileTelefone) profileTelefone.value = usuario.telefone || "";
        if (profileVisitorNotice) profileVisitorNotice.style.display = "none";
        if (profileAvatarSection) profileAvatarSection.style.display = "";
        if (profileForm) profileForm.style.display = "";

        // Apenas professores podem criar eventos e projetos
        if (usuario.tipo === "aluno") {
            if (navNovoEvento) navNovoEvento.style.display = "none";
            if (navNovoProjeto) navNovoProjeto.style.display = "none";
            if (profileAssociationsProf) profileAssociationsProf.style.display = "none";
            if (profileAssociationsAluno) profileAssociationsAluno.style.display = "flex";
        } else {
            if (profileAssociationsProf) profileAssociationsProf.style.display = "flex";
            if (profileAssociationsAluno) profileAssociationsAluno.style.display = "none";
        }
    }

    // ==================== ASSOCIAÇÕES PROFESSOR <-> ALUNO ====================

    function renderProfessorAlunos(alunos) {
        associatedStudents = alunos || [];

        if (professorAlunosList) {
            professorAlunosList.replaceChildren();
            if (associatedStudents.length === 0) {
                const empty = document.createElement("span");
                empty.className = "assoc-empty";
                empty.textContent = "Nenhum aluno associado ainda.";
                professorAlunosList.appendChild(empty);
            } else {
                associatedStudents.forEach((aluno) => {
                    const item = document.createElement("div");
                    item.className = "assoc-item";

                    const info = document.createElement("div");
                    info.className = "assoc-item-info";
                    const nameSpan = document.createElement("span");
                    nameSpan.textContent = aluno.nome;
                    const emailSmall = document.createElement("small");
                    emailSmall.textContent = aluno.email;
                    info.appendChild(nameSpan);
                    info.appendChild(emailSmall);

                    const removeBtn = document.createElement("button");
                    removeBtn.type = "button";
                    removeBtn.className = "assoc-remove-btn";
                    removeBtn.title = "Remover associação";
                    removeBtn.innerHTML = "&times;";
                    removeBtn.addEventListener("click", async () => {
                        try {
                            const resp = await fetch(`/api/professor/alunos/${aluno.id}`, {
                                method: "DELETE"
                            });
                            if (resp.ok) {
                                await loadProfessorAlunos();
                            }
                        } catch {
                            // Silencioso
                        }
                    });

                    item.appendChild(info);
                    item.appendChild(removeBtn);
                    professorAlunosList.appendChild(item);
                });
            }
        }

        if (projetoAlunosList) {
            projetoAlunosList.replaceChildren();
            if (associatedStudents.length === 0) {
                const empty = document.createElement("span");
                empty.className = "assoc-empty";
                empty.textContent = "Associe alunos no seu perfil para vinculá-los a projetos.";
                projetoAlunosList.appendChild(empty);
            } else {
                associatedStudents.forEach((aluno) => {
                    const label = document.createElement("label");
                    label.className = "student-chip";

                    const checkbox = document.createElement("input");
                    checkbox.type = "checkbox";
                    checkbox.value = String(aluno.id);
                    checkbox.addEventListener("change", () => {
                        label.classList.toggle("selected", checkbox.checked);
                    });

                    const text = document.createElement("span");
                    text.textContent = aluno.nome;

                    label.appendChild(checkbox);
                    label.appendChild(text);
                    projetoAlunosList.appendChild(label);
                });
            }
        }
    }

    function renderAlunoProfessores(professores) {
        if (!alunoProfessoresList) return;
        alunoProfessoresList.replaceChildren();

        if (!professores || professores.length === 0) {
            const empty = document.createElement("span");
            empty.className = "assoc-empty";
            empty.textContent = "Você ainda não está associado a nenhum professor.";
            alunoProfessoresList.appendChild(empty);
            return;
        }

        professores.forEach((prof) => {
            const item = document.createElement("div");
            item.className = "assoc-item";

            const info = document.createElement("div");
            info.className = "assoc-item-info";
            const nameSpan = document.createElement("span");
            nameSpan.textContent = prof.nome;
            const emailSmall = document.createElement("small");
            emailSmall.textContent = prof.email;
            info.appendChild(nameSpan);
            info.appendChild(emailSmall);

            item.appendChild(info);
            alunoProfessoresList.appendChild(item);
        });
    }

    async function loadProfessorAlunos() {
        if (isVisitorMode || !currentUser || currentUser.tipo !== "professor") return;
        try {
            const response = await fetch("/api/professor/alunos");
            if (!response.ok) return;
            const data = await response.json();
            renderProfessorAlunos(data.alunos || []);
        } catch {
            // Silencioso
        }
    }

    async function loadAlunoProfessores() {
        if (isVisitorMode || !currentUser || currentUser.tipo !== "aluno") return;
        try {
            const response = await fetch("/api/aluno/professores");
            if (!response.ok) return;
            const data = await response.json();
            renderAlunoProfessores(data.professores || []);
        } catch {
            // Silencioso
        }
    }

    if (formAssociarAluno) {
        formAssociarAluno.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearFeedback(associarFeedback);

            const email = associarAlunoEmail.value.trim();
            if (!email) return;

            try {
                const response = await fetch("/api/professor/alunos", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email })
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    showFeedback(associarFeedback, data.erro || "Erro ao associar aluno.", "error");
                    return;
                }
                associarAlunoEmail.value = "";
                showFeedback(associarFeedback, data.mensagem || "Aluno associado!", "success");
                await loadProfessorAlunos();
            } catch {
                showFeedback(associarFeedback, "Erro de conexão com o servidor.", "error");
            }
        });
    }

    // ==================== EVENTOS ====================

    function openEventDetail(evento) {
        selectedEventId = evento.id;
        detalheTitulo.textContent = evento.nome;
        detalheDescricao.textContent = evento.descricao || "Sem descrição.";
        detalheCriador.textContent = evento.criador_nome
            ? `Criado por: ${evento.criador_nome}`
            : "";

        if (evento.imagem) {
            detalheImagem.src = evento.imagem;
            detalheImagem.classList.add("visible");
        } else {
            detalheImagem.removeAttribute("src");
            detalheImagem.classList.remove("visible");
        }

        const isCreator = currentUser &&
            currentUser.tipo === "professor" &&
            currentUser.id === evento.id_criador;

        btnDeleteEvento.style.display = isCreator ? "inline-block" : "none";
        modalDetalheEvento.classList.add("active");
    }

    function renderEventsGrid(eventos) {
        if (!eventsGrid) return;
        eventsGrid.replaceChildren();

        if (!eventos || eventos.length === 0) {
            const empty = document.createElement("div");
            empty.className = "glass-card empty-events-msg";
            empty.textContent = "Nenhum evento cadastrado ainda.";
            eventsGrid.appendChild(empty);
            return;
        }

        eventos.forEach((evento) => {
            const card = document.createElement("article");
            card.className = "glass-card grid-card";

            if (evento.imagem && evento.imagem.startsWith("data:image/")) {
                card.style.backgroundImage = `url("${evento.imagem}")`;
            }

            const overlay = document.createElement("div");
            overlay.className = "card-overlay";

            const title = document.createElement("h3");
            title.textContent = evento.nome;
            overlay.appendChild(title);

            if (evento.descricao) {
                const desc = document.createElement("p");
                desc.className = "card-desc";
                desc.textContent = evento.descricao;
                overlay.appendChild(desc);
            }

            card.appendChild(overlay);
            card.addEventListener("click", () => openEventDetail(evento));
            eventsGrid.appendChild(card);
        });
    }

    function renderMyEventsSidebar(eventos) {
        if (!myEventsList) return;
        myEventsList.replaceChildren();

        if (!eventos || eventos.length === 0) {
            const empty = document.createElement("span");
            empty.className = "sub-menu-empty";
            empty.textContent = "Nenhum evento ainda";
            myEventsList.appendChild(empty);
            return;
        }

        eventos.forEach((evento) => {
            const link = document.createElement("a");
            link.href = "#";
            link.textContent = evento.nome;
            link.addEventListener("click", (e) => {
                e.preventDefault();
                openEventDetail(evento);
            });
            myEventsList.appendChild(link);
        });
    }

    async function loadEvents(query = "") {
        try {
            const url = query
                ? `/api/eventos?q=${encodeURIComponent(query)}`
                : "/api/eventos";
            const response = await fetch(url);
            if (!response.ok) return;
            const data = await response.json();
            renderEventsGrid(data.eventos || []);
        } catch {
            // Silencioso em modo offline/demo
        }
    }

    async function loadMyEvents() {
        if (isVisitorMode) return;
        try {
            const response = await fetch("/api/eventos/meus");
            if (!response.ok) return;
            const data = await response.json();
            renderMyEventsSidebar(data.eventos || []);
        } catch {
            // Silencioso em modo offline/demo
        }
    }

    // ==================== PROJETOS ====================

    function parseValidLinks(rawLinks) {
        if (!rawLinks || typeof rawLinks !== "string") return [];
        return rawLinks
            .split(/[\n,]+/)
            .map((item) => item.trim())
            .filter(Boolean)
            .map((item) => {
                const normalized = /^https?:\/\//i.test(item) ? item : `https://${item}`;
                try {
                    const parsed = new URL(normalized);
                    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
                        return parsed.href;
                    }
                } catch {
                    return null;
                }
                return null;
            })
            .filter(Boolean);
    }

    function openProjectDetail(projeto) {
        selectedProjectId = projeto.id;
        detalheProjetoTitulo.textContent = projeto.nome;
        detalheProjetoDescricao.textContent = projeto.descricao || "Sem descrição.";

        if (projeto.imagem) {
            detalheProjetoImagem.src = projeto.imagem;
            detalheProjetoImagem.classList.add("visible");
        } else {
            detalheProjetoImagem.removeAttribute("src");
            detalheProjetoImagem.classList.remove("visible");
        }

        detalheProjetoLinks.replaceChildren();
        const validLinks = parseValidLinks(projeto.links);
        validLinks.forEach((href, index) => {
            const anchor = document.createElement("a");
            anchor.href = href;
            anchor.target = "_blank";
            anchor.rel = "noopener noreferrer";
            anchor.className = "project-link-pill";
            anchor.textContent = validLinks.length === 1 ? "Acessar Link" : `Link ${index + 1}`;
            detalheProjetoLinks.appendChild(anchor);
        });

        detalheProjetoEquipe.replaceChildren();
        const profs = Array.isArray(projeto.professores) ? projeto.professores : [];
        const alunos = Array.isArray(projeto.alunos) ? projeto.alunos : [];

        profs.forEach((prof) => {
            const pill = document.createElement("span");
            pill.className = "project-member-pill prof";
            pill.textContent = `Prof. ${prof.nome}`;
            detalheProjetoEquipe.appendChild(pill);
        });

        alunos.forEach((aluno) => {
            const pill = document.createElement("span");
            pill.className = "project-member-pill";
            pill.textContent = aluno.nome;
            detalheProjetoEquipe.appendChild(pill);
        });

        if (profs.length === 0 && alunos.length === 0) {
            const empty = document.createElement("span");
            empty.className = "assoc-empty";
            empty.textContent = "Nenhum membro associado.";
            detalheProjetoEquipe.appendChild(empty);
        }

        const isOwner = currentUser &&
            currentUser.tipo === "professor" &&
            profs.some((p) => p.id === currentUser.id);

        btnDeleteProjeto.style.display = isOwner ? "inline-block" : "none";
        modalDetalheProjeto.classList.add("active");
    }

    function renderProjectsGrid(projetos) {
        if (!projectsGrid) return;
        projectsGrid.replaceChildren();

        if (!projetos || projetos.length === 0) {
            const empty = document.createElement("div");
            empty.className = "glass-card empty-events-msg";
            empty.textContent = "Nenhum projeto cadastrado ainda.";
            projectsGrid.appendChild(empty);
            return;
        }

        projetos.forEach((projeto) => {
            const card = document.createElement("article");
            card.className = "glass-card grid-card";

            if (projeto.imagem && projeto.imagem.startsWith("data:image/")) {
                card.style.backgroundImage = `url("${projeto.imagem}")`;
            }

            const overlay = document.createElement("div");
            overlay.className = "card-overlay";

            const title = document.createElement("h3");
            title.textContent = projeto.nome;
            overlay.appendChild(title);

            if (projeto.descricao) {
                const desc = document.createElement("p");
                desc.className = "card-desc";
                desc.textContent = projeto.descricao;
                overlay.appendChild(desc);
            }

            card.appendChild(overlay);
            card.addEventListener("click", () => openProjectDetail(projeto));
            projectsGrid.appendChild(card);
        });
    }

    function renderMyProjectsSidebar(projetos) {
        if (!myProjectsList) return;
        myProjectsList.replaceChildren();

        if (!projetos || projetos.length === 0) {
            const empty = document.createElement("span");
            empty.className = "sub-menu-empty";
            empty.textContent = "Nenhum projeto ainda";
            myProjectsList.appendChild(empty);
            return;
        }

        projetos.forEach((projeto) => {
            const link = document.createElement("a");
            link.href = "#";
            link.textContent = projeto.nome;
            link.addEventListener("click", (e) => {
                e.preventDefault();
                openProjectDetail(projeto);
            });
            myProjectsList.appendChild(link);
        });
    }

    async function loadProjects(query = "") {
        try {
            const url = query
                ? `/api/projetos?q=${encodeURIComponent(query)}`
                : "/api/projetos";
            const response = await fetch(url);
            if (!response.ok) return;
            const data = await response.json();
            renderProjectsGrid(data.projetos || []);
        } catch {
            // Silencioso
        }
    }

    async function loadMyProjects() {
        if (isVisitorMode) return;
        try {
            const response = await fetch("/api/projetos/meus");
            if (!response.ok) return;
            const data = await response.json();
            renderMyProjectsSidebar(data.projetos || []);
        } catch {
            // Silencioso
        }
    }

    // ==================== BUSCA E UPLOADS ====================

    if (searchBtn) {
        searchBtn.addEventListener("click", (e) => {
            e.preventDefault();
            if (searchContainer.classList.contains("active") && searchInput.value.trim()) {
                const query = searchInput.value.trim();
                if (currentView === "projetos") {
                    loadProjects(query);
                } else {
                    loadEvents(query);
                }
                return;
            }
            searchContainer.classList.toggle("active");
            if (searchContainer.classList.contains("active")) {
                searchInput.focus();
            } else {
                searchInput.value = "";
                loadEvents();
                loadProjects();
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            const query = searchInput.value.trim();
            if (currentView === "projetos") {
                loadProjects(query);
            } else {
                loadEvents(query);
            }
        });
    }

    function bindImagePreview(inputEl, previewEl, feedbackEl, onChange) {
        if (!inputEl) return;
        inputEl.addEventListener("change", () => {
            clearFeedback(feedbackEl);
            const file = inputEl.files && inputEl.files[0];
            if (!file) {
                onChange(null);
                previewEl.removeAttribute("src");
                previewEl.classList.remove("visible");
                return;
            }

            if (file.size > 3.5 * 1024 * 1024) {
                showFeedback(feedbackEl, "A imagem deve ter no máximo 3,5 MB.", "error");
                inputEl.value = "";
                onChange(null);
                previewEl.classList.remove("visible");
                return;
            }

            const reader = new FileReader();
            reader.onload = () => {
                const dataUrl = typeof reader.result === "string" ? reader.result : null;
                onChange(dataUrl);
                if (dataUrl) {
                    previewEl.src = dataUrl;
                    previewEl.classList.add("visible");
                }
            };
            reader.readAsDataURL(file);
        });
    }

    bindImagePreview(fileUpload, eventoImagePreview, eventoFeedback, (val) => {
        selectedEventImageDataUrl = val;
    });

    bindImagePreview(projetoFileUpload, projetoImagePreview, projetoFeedback, (val) => {
        selectedProjectImageDataUrl = val;
    });

    if (formCadastroEvento) {
        formCadastroEvento.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearFeedback(eventoFeedback);

            if (isVisitorMode) {
                showFeedback(eventoFeedback, "Modo visitante: faça login como professor para criar eventos.", "error");
                return;
            }

            const originalText = btnSubmitEvento.textContent;
            btnSubmitEvento.disabled = true;
            btnSubmitEvento.textContent = "Publicando...";

            try {
                const response = await fetch("/api/eventos", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nome: eventoNome.value,
                        descricao: eventoDescricao.value,
                        imagem: selectedEventImageDataUrl
                    })
                });

                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    showFeedback(eventoFeedback, data.erro || "Não foi possível criar o evento.", "error");
                    return;
                }

                formCadastroEvento.reset();
                selectedEventImageDataUrl = null;
                eventoImagePreview.removeAttribute("src");
                eventoImagePreview.classList.remove("visible");
                modalCadastroItem.classList.remove("active");

                await Promise.all([loadEvents(searchInput?.value.trim() || ""), loadMyEvents()]);
            } catch {
                showFeedback(eventoFeedback, "Erro de conexão com o servidor.", "error");
            } finally {
                btnSubmitEvento.disabled = false;
                btnSubmitEvento.textContent = originalText;
            }
        });
    }

    if (formCadastroProjeto) {
        formCadastroProjeto.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearFeedback(projetoFeedback);

            if (isVisitorMode) {
                showFeedback(projetoFeedback, "Modo visitante: faça login como professor para criar projetos.", "error");
                return;
            }

            const selectedStudentIds = Array.from(
                projetoAlunosList.querySelectorAll('input[type="checkbox"]:checked')
            ).map((cb) => Number(cb.value));

            const originalText = btnSubmitProjeto.textContent;
            btnSubmitProjeto.disabled = true;
            btnSubmitProjeto.textContent = "Publicando...";

            try {
                const response = await fetch("/api/projetos", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nome: projetoNome.value,
                        descricao: projetoDescricao.value,
                        links: projetoLinks.value,
                        imagem: selectedProjectImageDataUrl,
                        alunoIds: selectedStudentIds
                    })
                });

                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    showFeedback(projetoFeedback, data.erro || "Não foi possível criar o projeto.", "error");
                    return;
                }

                formCadastroProjeto.reset();
                selectedProjectImageDataUrl = null;
                projetoImagePreview.removeAttribute("src");
                projetoImagePreview.classList.remove("visible");
                projetoAlunosList.querySelectorAll(".student-chip").forEach((chip) => {
                    chip.classList.remove("selected");
                });
                modalCadastroProjeto.classList.remove("active");

                setActiveView("projetos");
                await Promise.all([loadProjects(searchInput?.value.trim() || ""), loadMyProjects()]);
            } catch {
                showFeedback(projetoFeedback, "Erro de conexão com o servidor.", "error");
            } finally {
                btnSubmitProjeto.disabled = false;
                btnSubmitProjeto.textContent = originalText;
            }
        });
    }

    if (btnDeleteEvento) {
        btnDeleteEvento.addEventListener("click", async () => {
            if (!selectedEventId) return;
            if (!window.confirm("Tem certeza que deseja excluir este evento?")) return;

            try {
                const response = await fetch(`/api/eventos/${selectedEventId}`, {
                    method: "DELETE"
                });
                if (response.ok) {
                    modalDetalheEvento.classList.remove("active");
                    selectedEventId = null;
                    await Promise.all([loadEvents(searchInput?.value.trim() || ""), loadMyEvents()]);
                }
            } catch {
                // Silencioso
            }
        });
    }

    if (btnDeleteProjeto) {
        btnDeleteProjeto.addEventListener("click", async () => {
            if (!selectedProjectId) return;
            if (!window.confirm("Tem certeza que deseja excluir este projeto?")) return;

            try {
                const response = await fetch(`/api/projetos/${selectedProjectId}`, {
                    method: "DELETE"
                });
                if (response.ok) {
                    modalDetalheProjeto.classList.remove("active");
                    selectedProjectId = null;
                    await Promise.all([loadProjects(searchInput?.value.trim() || ""), loadMyProjects()]);
                }
            } catch {
                // Silencioso
            }
        });
    }

    // ==================== SESSÃO E PERFIL ====================

    async function loadSession() {
        if (isVisitorParam) {
            applyVisitorMode();
            await Promise.all([loadEvents(), loadProjects()]);
            return;
        }

        try {
            const response = await fetch("/api/me");
            if (!response.ok) {
                window.location.href = "login.html";
                return;
            }
            const data = await response.json();
            if (!data.usuario) {
                window.location.href = "login.html";
                return;
            }
            applyUserSession(data.usuario);

            if (data.usuario.tipo === "visitante") {
                await Promise.all([loadEvents(), loadProjects()]);
                return;
            }

            const tasks = [loadEvents(), loadMyEvents(), loadProjects(), loadMyProjects()];
            if (data.usuario.tipo === "professor") {
                tasks.push(loadProfessorAlunos());
            } else {
                tasks.push(loadAlunoProfessores());
            }
            await Promise.all(tasks);
        } catch {
            window.location.href = "login.html";
        }
    }

    if (profileForm) {
        profileForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (isVisitorMode) {
                showFeedback(profileFeedback, "Modo visitante: faça login para salvar alterações.", "error");
                return;
            }

            try {
                const response = await fetch("/api/me", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nome: profileNome.value,
                        telefone: profileTelefone.value
                    })
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    showFeedback(profileFeedback, data.erro || "Erro ao atualizar perfil.", "error");
                    return;
                }
                applyUserSession(data.usuario);
                showFeedback(profileFeedback, data.mensagem || "Perfil atualizado!", "success");
            } catch {
                showFeedback(profileFeedback, "Erro de conexão com o servidor.", "error");
            }
        });
    }

    if (btnLogout) {
        btnLogout.addEventListener("click", async () => {
            try {
                await fetch("/api/logout", { method: "POST" });
            } finally {
                window.location.href = "login.html";
            }
        });
    }

    if (btnDeleteAccount) {
        btnDeleteAccount.addEventListener("click", async () => {
            if (isVisitorMode) {
                showFeedback(profileFeedback, "Modo visitante: nenhuma conta vinculada.", "error");
                return;
            }
            if (!window.confirm("Tem certeza que deseja excluir sua conta permanentemente?")) {
                return;
            }

            try {
                const response = await fetch("/api/me", { method: "DELETE" });
                if (response.ok) {
                    window.location.href = "cadastro.html";
                } else {
                    const data = await response.json().catch(() => ({}));
                    showFeedback(profileFeedback, data.erro || "Erro ao excluir conta.", "error");
                }
            } catch {
                showFeedback(profileFeedback, "Erro de conexão com o servidor.", "error");
            }
        });
    }

    loadSession();
});
