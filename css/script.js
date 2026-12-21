
// =========================================
// JARIVA FC — SCRIPT PRINCIPAL
// =========================================

// MENU MOBILE
const menuButton = document.getElementById("menuButton");
const nav = document.querySelector(".nav");

if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
        nav.classList.toggle("mobile-open");
    });
}

// ANIMAÇÕES
const elements = document.querySelectorAll(
    ".stat-box, .scorer-row, .sponsor-card, .match-card"
);

if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("show");
            }
        });
    }, { threshold: 0.1 });

    elements.forEach(element => {
        element.classList.add("hidden");
        observer.observe(element);
    });
}

// =========================================
// ESTATÍSTICAS DA PÁGINA DE JOGOS
// =========================================

function atualizarEstatisticasJogos(partidas) {
    const finalizadas = (Array.isArray(partidas) ? partidas : [])
        .filter(jogo =>
            String(jogo.status || "").trim().toLowerCase() === "finalizada"
        );

    let vitorias = 0;
    let empates = 0;
    let derrotas = 0;
    let golsMarcados = 0;
    let golsSofridos = 0;

    finalizadas.forEach(jogo => {
        const golsJariva = Number(jogo.gols_jariva ?? 0);
        const golsAdversario = Number(jogo.gols_adversario ?? 0);

        golsMarcados += golsJariva;
        golsSofridos += golsAdversario;

        if (golsJariva > golsAdversario) {
            vitorias++;
        } else if (golsJariva === golsAdversario) {
            empates++;
        } else {
            derrotas++;
        }
    });

    const estatisticas = {
        totalJogos: finalizadas.length,
        totalVitorias: vitorias,
        totalEmpates: empates,
        totalDerrotas: derrotas,
        totalGolsMarcados: golsMarcados,
        totalGolsSofridos: golsSofridos,
        saldoGols: golsMarcados - golsSofridos
    };

    Object.entries(estatisticas).forEach(([id, valor]) => {
        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent =
                id === "saldoGols" && valor > 0 ? `+${valor}` : valor;
        }
    });
}

// =========================================
// CARREGAR JOGOS DO SUPABASE
// =========================================

async function carregarJogos() {
    const container = document.getElementById("gamesContainer");

    // A função só roda na página que possui essa área.
    if (!container) return;

    if (!window.supabase || typeof supabaseClient === "undefined") {
        container.textContent =
            "Não foi possível iniciar a conexão com o banco de dados.";
        return;
    }

    container.textContent = "Carregando jogos do Jariva...";

    const { data, error } = await supabaseClient
        .from("partidas")
        .select(`
            *,
            adversario:times!partidas_adversario_id_fkey (
                nome,
                escudo_url,
                instagram_url
            )
        `)
        .order("data_partida", { ascending: false });

    if (error) {
        console.error("Erro ao buscar partidas:", error);
        container.textContent = "Não foi possível carregar os jogos.";
        return;
    }

    // Atualiza as estatísticas com todos os jogos retornados.
    atualizarEstatisticasJogos(data);

    if (!data || data.length === 0) {
        container.textContent = "Nenhum jogo cadastrado ainda.";
        return;
    }

    container.replaceChildren();

    data.forEach(jogo => {
        const golsJariva = Number(jogo.gols_jariva ?? 0);
        const golsAdversario = Number(jogo.gols_adversario ?? 0);

        const venceu = golsJariva > golsAdversario;
        const perdeu = golsJariva < golsAdversario;
        const saldo = golsJariva - golsAdversario;

        const resultado = venceu
            ? "VITÓRIA"
            : perdeu
                ? "DERROTA"
                : "EMPATE";

        const card = document.createElement("article");
        card.className = `game-card ${venceu ? "win" : perdeu ? "loss" : "draw"}`;

        // TOPO DO CARD
        const topo = document.createElement("div");
        topo.className = "game-card-top";

        const info = document.createElement("div");
        info.className = "game-info";

        const dataPartida = document.createElement("span");

        dataPartida.textContent = jogo.data_partida
            ? new Date(`${jogo.data_partida}T12:00:00`)
                .toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                })
                .toUpperCase()
            : "DATA NÃO INFORMADA";

        const detalhes = document.createElement("strong");
        detalhes.textContent =
            `${jogo.competicao || "AMISTOSO"}${
                jogo.local_partida ? " · " + jogo.local_partida : ""
            }`;

        info.append(dataPartida, detalhes);

        const status = document.createElement("span");
        status.className = `game-status ${
            venceu ? "win-status" : perdeu ? "loss-status" : ""
        }`;
        status.textContent = resultado;

        topo.append(info, status);

        // PARTE PRINCIPAL
        const principal = document.createElement("div");
        principal.className = "game-main";

        // JARIVA
        const timeJariva = document.createElement("div");
        timeJariva.className = "team";

        const escudoJariva = document.createElement("img");
        escudoJariva.src = "img/escudo.png";
        escudoJariva.alt = "Jariva FC";

        const nomeJariva = document.createElement("strong");
        nomeJariva.textContent = "JARIVA FC";

        timeJariva.append(escudoJariva, nomeJariva);

        // PLACAR
        const placar = document.createElement("div");
        placar.className = "score";

        const numeroJariva = document.createElement("strong");
        numeroJariva.textContent = golsJariva;

        const separador = document.createElement("span");
        separador.textContent = "×";

        const numeroAdversario = document.createElement("strong");
        numeroAdversario.textContent = golsAdversario;

        placar.append(
            numeroJariva,
            separador,
            numeroAdversario
        );

        // ADVERSÁRIO
        const timeAdversario = document.createElement("div");
        timeAdversario.className = "team opponent";

        const urlEscudo = jogo.adversario?.escudo_url;
        const urlInstagram = jogo.adversario?.instagram_url;
        const nomeTime = jogo.adversario?.nome || "ADVERSÁRIO";

        if (urlEscudo) {
            const escudoAdversario = document.createElement("img");
            escudoAdversario.src = urlEscudo;
            escudoAdversario.alt = `Escudo do ${nomeTime}`;

            if (urlInstagram) {
                const linkInstagram = document.createElement("a");
                linkInstagram.href = urlInstagram;
                linkInstagram.target = "_blank";
                linkInstagram.rel = "noopener noreferrer";
                linkInstagram.setAttribute(
                    "aria-label",
                    `Instagram do ${nomeTime}`
                );

                linkInstagram.appendChild(escudoAdversario);
                timeAdversario.appendChild(linkInstagram);
            } else {
                timeAdversario.appendChild(escudoAdversario);
            }
        } else {
            const placeholder = document.createElement("div");
            placeholder.className = "team-placeholder";
            placeholder.textContent = "?";
            timeAdversario.appendChild(placeholder);
        }

        const nomeAdversario = document.createElement("strong");
        nomeAdversario.textContent = nomeTime.toUpperCase();

        timeAdversario.appendChild(nomeAdversario);

        principal.append(
            timeJariva,
            placar,
            timeAdversario
        );

        // RODAPÉ
        const rodape = document.createElement("div");
        rodape.className = "game-footer";

        const local = document.createElement("span");
        local.textContent = jogo.local_partida
            ? `📍 ${jogo.local_partida}`
            : "📍 Local não informado";

        const diferenca = document.createElement("span");
        diferenca.textContent =
            `${saldo > 0 ? "+" : ""}${saldo} ${
                Math.abs(saldo) === 1 ? "GOL" : "GOLS"
            }`;

        rodape.append(local, diferenca);

        card.append(topo, principal, rodape);
        container.appendChild(card);
    });
}

// =========================================
// ARTILHARIA
// =========================================

async function carregarArtilharia() {
    const container = document.getElementById("scorersContainer");

    // Só executa na página que possui a artilharia.
    if (!container) return;

    if (typeof supabaseClient === "undefined") {
        container.textContent =
            "Não foi possível iniciar a conexão com o banco de dados.";
        return;
    }

    container.textContent = "Carregando artilharia...";

    try {
        const { data: jogadores, error: erroJogadores } =
            await supabaseClient
                .from("jogadores")
                .select("id, nome, numero_camisa, ativo")
                .eq("ativo", true);

        if (erroJogadores) throw erroJogadores;

        const { data: gols, error: erroGols } =
            await supabaseClient
                .from("gols")
                .select("jogador_id, quantidade");

        if (erroGols) throw erroGols;

        const contagem = {};

        (gols || []).forEach(gol => {
            if (gol.jogador_id == null) return;

            const id = String(gol.jogador_id);

            contagem[id] =
                (contagem[id] || 0) + Number(gol.quantidade || 0);
        });

        const ranking = (jogadores || [])
            .map(jogador => ({
                ...jogador,
                totalGols: contagem[String(jogador.id)] || 0
            }))
            .sort((a, b) =>
                b.totalGols - a.totalGols ||
                a.nome.localeCompare(b.nome, "pt-BR")
            );

        container.replaceChildren();

        const cabecalho = document.createElement("div");
        cabecalho.className = "scorer-row header-row";

        ["#", "JOGADOR", "JOGOS", "GOLS"].forEach(texto => {
            const coluna = document.createElement("span");
            coluna.textContent = texto;
            cabecalho.appendChild(coluna);
        });

        container.appendChild(cabecalho);

        ranking.forEach((jogador, indice) => {
            const linha = document.createElement("div");
            linha.className = "scorer-row";

            const posicao = document.createElement("span");
            posicao.textContent = indice + 1;

            const nomeArea = document.createElement("div");
            nomeArea.className = "player-mini";

            const avatar = document.createElement("span");
            avatar.className = "player-avatar";
            avatar.textContent =
                jogador.nome.trim().charAt(0).toUpperCase();

            const nome = document.createElement("span");
            nome.textContent = jogador.nome;

            nomeArea.append(avatar, nome);

            const jogos = document.createElement("span");
            jogos.textContent = "—";

            const total = document.createElement("strong");
            total.textContent = jogador.totalGols;

            linha.append(
                posicao,
                nomeArea,
                jogos,
                total
            );

            container.appendChild(linha);
        });

    } catch (erro) {
        console.error("Erro ao carregar artilharia:", erro);
        container.textContent =
            "Não foi possível carregar a artilharia.";
    }
}

// =========================================
// INICIALIZAÇÃO
// =========================================

carregarJogos();
carregarArtilharia();
