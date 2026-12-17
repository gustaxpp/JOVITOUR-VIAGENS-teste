
const API_URL = "https://agencia-viagens-api.patricia-ribeirolima62.workers.dev";

const lista = document.getElementById("listaViagens");
const modal = document.getElementById("modalRoteiro");

let viagens = [];

const WHATSAPP = "5543998671417";

// FORMATAR DATA
function formatarData(data) {
    if (!data) return "Data a confirmar";

    const partes = data.split("-");

    if (partes.length !== 3) return data;

    const inicio = new Date(
        Number(partes[0]),
        Number(partes[1]) - 1,
        Number(partes[2])
    );

    return inicio.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "long"
    });
}

// FORMATAR PREÇO
function formatarPreco(preco) {
    return Number(preco || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// TRANSFORMAR TEXTO EM LISTA
function criarLista(itens) {
    if (!itens) return "<p>Informações a confirmar.</p>";

    let listaItens = Array.isArray(itens)
        ? itens
        : String(itens).split("\n");

    return "<ul>" +
        listaItens
            .map(item => item.trim())
            .filter(item => item)
            .map(item => `<li>${item}</li>`)
            .join("") +
        "</ul>";
}

// CARREGAR VIAGENS DA API
async function carregarViagens() {
    lista.innerHTML = "<p>Carregando viagens...</p>";

    try {
        const resposta = await fetch(`${API_URL}/api/viagens`);

        if (!resposta.ok) {
            throw new Error("Não foi possível carregar as viagens.");
        }

        const dados = await resposta.json();

        viagens = Array.isArray(dados)
            ? dados
            : dados.viagens || dados.results || [];

        renderizarViagens();

    } catch (erro) {
        console.error("Erro ao carregar viagens:", erro);

        lista.innerHTML = `
            <p>Não foi possível carregar as viagens.
            Tente novamente mais tarde.</p>
        `;
    }
}

// MOSTRAR CARDS
function renderizarViagens() {
    lista.innerHTML = "";

    if (viagens.length === 0) {
        lista.innerHTML = "<p>Nenhuma viagem disponível no momento.</p>";
        return;
    }

    viagens.forEach((viagem, index) => {
        const card = document.createElement("article");

        card.className = "card-viagem";

        const imagem = viagem.imagem_url || viagem.imagem || "";

        const data = formatarData(viagem.data_viagem);

        const retorno = viagem.data_retorno
            ? formatarData(viagem.data_retorno)
            : "";

        const periodo = retorno
            ? `${data} a ${retorno}`
            : data;

        card.innerHTML = `
            <img src="${imagem}" alt="${viagem.destino || "Destino da viagem"}">

            <div class="card-info">

                <h3>${viagem.destino || "Destino"}</h3>

                <p>${periodo}</p>

                <strong>${formatarPreco(viagem.preco)}</strong>

                <div class="botoes-viagem">

                    <button class="botao-roteiro">
                        Ver roteiro
                    </button>

                    <a class="botao-contato"
                       href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
                           `Olá! Vim pelo site e quero saber mais sobre a viagem para ${viagem.destino}.`
                       )}"
                       target="_blank"
                       rel="noopener">
                        WhatsApp
                    </a>

                </div>

            </div>
        `;

        card.querySelector(".botao-roteiro").addEventListener("click", () => {
            abrirRoteiro(index);
        });

        lista.appendChild(card);
    });
}

// ABRIR ROTEIRO
function abrirRoteiro(index) {
    const viagem = viagens[index];

    document.getElementById("modalFoto").src = viagem.imagem_url;
    document.getElementById("modalFoto").alt = viagem.destino || "Destino";

    document.getElementById("modalNome").textContent =
        viagem.destino || "";

    document.getElementById("modalData").textContent =
        formatarData(viagem.data_viagem) +
        (viagem.data_retorno
            ? " a " + formatarData(viagem.data_retorno)
            : "");

    document.getElementById("modalStatus").textContent =
        "VAGAS DISPONÍVEIS";

    document.getElementById("modalDescricao").textContent =
        viagem.descricao || "";

    document.getElementById("modalRoteiroTexto").innerHTML =
        criarLista(viagem.roteiro);

    document.getElementById("modalValores").innerHTML =
        criarLista([
            "Valor: " + formatarPreco(viagem.preco) + " por pessoa."
        ]);

    document.getElementById("modalInclusos").innerHTML =
        criarLista(viagem.inclusos);

    document.getElementById("modalNaoInclusos").innerHTML =
        criarLista(viagem.nao_inclusos);

    document.getElementById("modalContato").href =
        "https://wa.me/" + WHATSAPP +
        "?text=" + encodeURIComponent(
            `Olá! Quero saber mais sobre a viagem para ${viagem.destino}.`
        );

    modal.classList.add("ativo");
}

// FECHAR MODAL
document.getElementById("fecharModal").addEventListener("click", () => {
    modal.classList.remove("ativo");
});

modal.addEventListener("click", (event) => {
    if (event.target === modal) {
        modal.classList.remove("ativo");
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        modal.classList.remove("ativo");
    }
});

// INICIAR
carregarViagens();
