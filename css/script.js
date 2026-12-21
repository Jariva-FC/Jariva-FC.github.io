
const menuButton = document.getElementById("menuButton");
const nav = document.querySelector(".nav");

if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
        nav.classList.toggle("mobile-open");
    });
}

// Animações dos elementos
const elements = document.querySelectorAll(
    ".stat-box, .sponsor-card, .match-card"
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

// Carregar jogos do Supabase
async function carregarJogos() {
    const container = document.getElementById("gamesContainer");
    if (!container) return;

    if (!window.supabase || typeof supabaseClient === "undefined") {
        container.textContent = "Não foi possível iniciar a conexão com o banco de dados.";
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

    atualizarEstatisticasJogos(data);

    if (!data || data.length === 0) {
        container.textContent = "Nenhum jogo cadastrado ainda.";
        return;
    }

    container.replaceChildren();

    data.forEach(jogo => {
        const jariva = Number(jogo.gols_jariva);
        const adversario = Number(jogo.gols_adversario);
        const venceu = jariva > adversario;
        const perdeu = jariva < adversario;
        const resultado = venceu ? "VITÓRIA" : perdeu ? "DERROTA" : "EMPATE";
        const saldo = jariva - adversario;

        const card = document.createElement("article");
        card.className = `game-card ${venceu ? "win" : perdeu ? "loss" : "draw"}`;

        const topo = document.createElement("div");
        topo.className = "game-card-top";

        const info = document.createElement("div");
        info.className = "game-info";

        const dataPartida = document.createElement("span");
        dataPartida.textContent = jogo.data_partida
            ? new Date(`${jogo.data_partida}T12:00:00`).toLocaleDateString("pt-BR", {
                day: "2-digit", month: "short", year: "numeric"
            }).toUpperCase()
            : "DATA NÃO INFORMADA";

        const detalhes = document.createElement("strong");
        detalhes.textContent = `${jogo.competicao || "AMISTOSO"}${jogo.local_partida ? " · " + jogo.local_partida : ""}`;

        info.append(dataPartida, detalhes);

        const status = document.createElement("span");
        status.className = `game-status ${venceu ? "win-status" : perdeu ? "loss-status" : ""}`;
        status.textContent = resultado;

        topo.append(info, status);

        const principal = document.createElement("div");
        principal.className = "game-main";

        const timeJariva = document.createElement("div");
        timeJariva.className = "team";

        const escudoJariva = document.createElement("img");
        escudoJariva.src = "img/escudo.png";
        escudoJariva.alt = "Jariva FC";

        const nomeJariva = document.createElement("strong");
        nomeJariva.textContent = "JARIVA FC";

        timeJariva.append(escudoJariva, nomeJariva);

        const placar = document.createElement("div");
        placar.className = "score";

        const golsJariva = document.createElement("strong");
        golsJariva.textContent = jariva;

        const separador = document.createElement("span");
        separador.textContent = "×";

        const golsAdversario = document.createElement("strong");
        golsAdversario.textContent = adversario;

        placar.append(golsJariva, separador, golsAdversario);

        const timeAdversario = document.createElement("div");
        timeAdversario.className = "team opponent";

        const escudoAdversario = document.createElement("img");
        escudoAdversario.src = jogo.adversario?.escudo_url || "";
        escudoAdversario.alt = jogo.adversario?.nome || "Escudo do adversário";

        // Torna o escudo clicável e direciona ao Instagram do adversário
        if (jogo.adversario?.instagram_url) {
            const linkInstagram = document.createElement("a");
            linkInstagram.href = jogo.adversario.instagram_url;
            linkInstagram.target = "_blank";
            linkInstagram.rel = "noopener noreferrer";
            linkInstagram.className = "opponent-instagram-link";
            linkInstagram.setAttribute(
                "aria-label",
                `Instagram de ${jogo.adversario.nome}`
            );

            linkInstagram.appendChild(escudoAdversario);
            timeAdversario.appendChild(linkInstagram);
        } else {
            timeAdversario.appendChild(escudoAdversario);
        }

        const nomeAdversario = document.createElement("strong");
        nomeAdversario.textContent =
            (jogo.adversario?.nome || "ADVERSÁRIO").toUpperCase();

        timeAdversario.append(nomeAdversario);

        principal.append(timeJariva, placar, timeAdversario);

        const rodape = document.createElement("div");
        rodape.className = "game-footer";

        const local = document.createElement("span");
        local.textContent = jogo.local_partida
            ? `📍 ${jogo.local_partida}`
            : "📍 Local não informado";

        const diferenca = document.createElement("span");
        diferenca.textContent = `${saldo > 0 ? "+" : ""}${saldo} ${Math.abs(saldo) === 1 ? "GOL" : "GOLS"}`;

        rodape.append(local, diferenca);
        card.append(topo, principal, rodape);
        container.append(card);
    });
}

carregarJogos();
// Carregar escudo e Instagram do adversário no último resultado
async function carregarUltimoResultado() {
    const imagem = document.getElementById("resultOpponentCrest");
    const link = document.getElementById("resultOpponentLink");

    if (!imagem || !link) {
    return;
}

    imagem.src = "https://fykexszruwekjkwexkql.supabase.co/storage/v1/object/public/escudos-adversarios/uniao_tiradentes.jpg";

    imagem.alt = "Escudo do União Tiradentes";

    link.href = "https://www.instagram.com/uniaotiradentesftc/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
}

carregarUltimoResultado();

function atualizarEstatisticasJogos(partidas) {
    const finalizadas = partidas.filter(jogo =>
        String(jogo.status || "").trim().toLowerCase() === "finalizada"
    );

    let vitorias = 0;
    let empates = 0;
    let derrotas = 0;
    let golsMarcados = 0;
    let golsSofridos = 0;

    finalizadas.forEach(jogo => {
        const jariva = Number(jogo.gols_jariva ?? 0);
        const adversario = Number(jogo.gols_adversario ?? 0);

        golsMarcados += jariva;
        golsSofridos += adversario;

        if (jariva > adversario) {
            vitorias++;
        } else if (jariva === adversario) {
            empates++;
        } else {
            derrotas++;
        }
    });

    const saldo = golsMarcados - golsSofridos;

    document.getElementById("totalJogos").textContent = finalizadas.length;
    document.getElementById("totalVitorias").textContent = vitorias;
    document.getElementById("totalEmpates").textContent = empates;
    document.getElementById("totalDerrotas").textContent = derrotas;
    document.getElementById("totalGolsMarcados").textContent = golsMarcados;
    document.getElementById("totalGolsSofridos").textContent = golsSofridos;
    document.getElementById("saldoGols").textContent =
        saldo > 0 ? `+${saldo}` : saldo;
}
