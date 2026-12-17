
const API_URL = "https://agencia-viagens-api.patricia-ribeirolima62.workers.dev";

const telaLogin = document.getElementById("telaLogin");
const painelAdmin = document.getElementById("painelAdmin");
const formLogin = document.getElementById("formLogin");
const mensagemLogin = document.getElementById("mensagemLogin");

const formViagem = document.getElementById("formViagem");
const mensagemViagem = document.getElementById("mensagemViagem");

const botaoSalvar = document.getElementById("btnSalvarViagem");

let tokenAdmin = sessionStorage.getItem("jovitou_token");

// Guarda a foto atual durante a edição.
let imagemAtualChave = "";

// =====================================
// COMUNICAÇÃO COM A API
// =====================================

async function requisicaoAPI(endpoint, metodo = "GET", dados = null) {
    const cabecalhos = {};

    if (tokenAdmin) {
        cabecalhos.Authorization = `Bearer ${tokenAdmin}`;
    }

    const configuracao = {
        method: metodo,
        headers: cabecalhos
    };

    if (dados !== null) {
        configuracao.headers["Content-Type"] = "application/json";
        configuracao.body = JSON.stringify(dados);
    }

    const resposta = await fetch(`${API_URL}${endpoint}`, configuracao);

    let resultado;

    try {
        resultado = await resposta.json();
    } catch {
        throw new Error("A API retornou uma resposta inválida.");
    }

    if (!resposta.ok) {
        throw new Error(
            resultado.erro ||
            resultado.mensagem ||
            `Erro HTTP ${resposta.status}`
        );
    }

    return resultado;
}

// =====================================
// UPLOAD DE FOTO PARA O R2
// =====================================

async function enviarImagem(arquivo) {
    const formulario = new FormData();

    formulario.append("imagem", arquivo);

    const resposta = await fetch(`${API_URL}/api/admin/upload`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${tokenAdmin}`
        },
        body: formulario
    });

    let resultado;

    try {
        resultado = await resposta.json();
    } catch {
        throw new Error("Erro na resposta do upload.");
    }

    if (!resposta.ok) {
        throw new Error(resultado.erro || "Erro ao enviar imagem.");
    }

    return resultado.imagem_chave;
}

// =====================================
// LOGIN
// =====================================

formLogin.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const senha = document.getElementById("senha").value.trim();

    if (!senha) {
        mensagemLogin.textContent = "Digite sua senha.";
        mensagemLogin.style.color = "red";
        return;
    }

    const botao = formLogin.querySelector("button[type='submit']");

    botao.disabled = true;
    botao.textContent = "Verificando...";
    mensagemLogin.textContent = "";

    try {
        const resultado = await requisicaoAPI(
            "/api/login",
            "POST",
            { senha }
        );

        if (!resultado.sucesso || !resultado.token) {
            throw new Error("Não foi possível autenticar.");
        }

        tokenAdmin = resultado.token;

        sessionStorage.setItem("jovitou_token", tokenAdmin);

        await abrirPainel();

    } catch (erro) {
        console.error("Erro no login:", erro);

        mensagemLogin.textContent = erro.message;
        mensagemLogin.style.color = "red";

    } finally {
        botao.disabled = false;
        botao.textContent = "Entrar no painel";
    }
});

// =====================================
// ABRIR PAINEL
// =====================================

async function abrirPainel() {
    telaLogin.hidden = true;
    painelAdmin.hidden = false;

    try {
        await carregarViagens();
        mostrarSecao("inicio");

    } catch (erro) {
        console.error("Erro ao carregar painel:", erro);

        alert("Erro ao carregar painel: " + erro.message);

        painelAdmin.hidden = true;
        telaLogin.hidden = false;

        sessionStorage.removeItem("jovitou_token");
        tokenAdmin = null;
    }
}

// =====================================
// CARREGAR VIAGENS
// =====================================

async function carregarViagens() {
    const viagens = await requisicaoAPI("/api/admin/viagens");

    const total = viagens.length;

    const publicadas = viagens.filter(
        viagem => viagem.status === "publicado"
    ).length;

    const rascunhos = total - publicadas;

    document.getElementById("totalViagens").textContent = total;
    document.getElementById("viagensPublicadas").textContent = publicadas;
    document.getElementById("viagensRascunho").textContent = rascunhos;

    const lista = document.getElementById("listaAdminViagens");

    lista.replaceChildren();

    if (total === 0) {
        lista.textContent = "Nenhuma viagem cadastrada.";
        return;
    }

    viagens.forEach(viagem => {
        const item = document.createElement("div");
        item.className = "item-viagem";

        // MINIATURA DA FOTO
        if (viagem.imagem_url) {
            const imagem = document.createElement("img");

            imagem.src = viagem.imagem_url;
            imagem.alt = viagem.destino;
            imagem.className = "miniatura-viagem";
            imagem.loading = "lazy";

            imagem.style.width = "160px";
            imagem.style.height = "100px";
            imagem.style.objectFit = "cover";
            imagem.style.borderRadius = "10px";

            imagem.onerror = () => {
                imagem.alt = "Não foi possível carregar a imagem";
                imagem.style.display = "none";
            };

            item.appendChild(imagem);
        }

        const titulo = document.createElement("h3");
        titulo.textContent = viagem.destino;

        const data = document.createElement("p");
        data.textContent = `Saída: ${viagem.data_viagem || "Não informada"}`;

        const retorno = document.createElement("p");
        retorno.textContent = `Retorno: ${viagem.data_retorno || "Não informado"}`;

        const preco = document.createElement("p");
        preco.textContent =
            `Valor: R$ ${Number(viagem.preco || 0).toFixed(2).replace(".", ",")}`;

        const status = document.createElement("p");
        status.textContent = `Status: ${viagem.status}`;

        // BOTÃO EDITAR
        const botaoEditar = document.createElement("button");

        botaoEditar.type = "button";
        botaoEditar.textContent = "Editar viagem";
        botaoEditar.className = "btn-editar";

        botaoEditar.addEventListener("click", () => {
            editarViagem(viagem);
        });

        // BOTÃO EXCLUIR
        const botaoExcluir = document.createElement("button");

        botaoExcluir.type = "button";
        botaoExcluir.textContent = "Excluir viagem";
        botaoExcluir.className = "btn-excluir";

        botaoExcluir.addEventListener("click", () => {
            excluirViagem(viagem.id, viagem.destino, botaoExcluir);
        });

        item.append(
            titulo,
            data,
            retorno,
            preco,
            status,
            botaoEditar,
            botaoExcluir
        );

        lista.appendChild(item);
    });
}

// =====================================
// ABRIR FORMULÁRIO PARA EDITAR
// =====================================

function editarViagem(viagem) {
    formViagem.reset();

    document.getElementById("viagemId").value = viagem.id;

    document.getElementById("destino").value = viagem.destino || "";

    document.getElementById("data").value =
        viagem.data_viagem || "";

    document.getElementById("dataRetorno").value =
        viagem.data_retorno || "";

    document.getElementById("preco").value =
        viagem.preco ?? "";

    document.getElementById("descricao").value =
        viagem.descricao || "";

    document.getElementById("roteiro").value =
        viagem.roteiro || "";

    document.getElementById("inclusos").value =
        viagem.inclusos || "";

    document.getElementById("naoInclusos").value =
        viagem.nao_inclusos || "";

    document.getElementById("status").value =
        viagem.status || "rascunho";

    // Guarda a imagem atual para mantê-la se não houver troca.
    imagemAtualChave = viagem.imagem_chave || "";

    document.getElementById("tituloFormulario").textContent =
        "Editar viagem";

    botaoSalvar.textContent = "Salvar alterações";

    mensagemViagem.textContent =
        "Altere os dados desejados e salve as alterações.";

    mensagemViagem.style.color = "#246b55";

    mostrarSecao("novaViagem");
}

// =====================================
// EXCLUIR VIAGEM
// =====================================

async function excluirViagem(id, destino, botao) {
    const confirmar = confirm(
        `Tem certeza que deseja excluir "${destino}"?\n\nA fotografia vinculada também será excluída, se não estiver sendo usada por outra viagem.`
    );

    if (!confirmar) return;

    botao.disabled = true;
    botao.textContent = "Excluindo...";

    try {
        await requisicaoAPI(
            `/api/admin/viagens/${id}`,
            "DELETE"
        );

        await carregarViagens();

        alert("Viagem excluída com sucesso!");

    } catch (erro) {
        console.error("Erro ao excluir:", erro);

        alert("Não foi possível excluir: " + erro.message);

        botao.disabled = false;
        botao.textContent = "Excluir viagem";
    }
}

// =====================================
// PREPARAR NOVA VIAGEM
// =====================================

function prepararNovaViagem() {
    formViagem.reset();

    document.getElementById("viagemId").value = "";

    imagemAtualChave = "";

    document.getElementById("tituloFormulario").textContent =
        "Cadastrar nova viagem";

    botaoSalvar.textContent = "Salvar viagem";

    mensagemViagem.textContent = "";
    mensagemViagem.style.color = "";
}

// =====================================
// NAVEGAÇÃO
// =====================================

function mostrarSecao(secao) {
    const secoes = {
        inicio: "secaoInicio",
        viagens: "secaoViagens",
        novaViagem: "secaoNovaViagem"
    };

    Object.values(secoes).forEach(id => {
        document.getElementById(id).hidden = true;
    });

    document.getElementById(secoes[secao]).hidden = false;

    document.querySelectorAll(".menu-item").forEach(botao => {
        botao.classList.toggle(
            "ativo",
            botao.dataset.secao === secao
        );
    });
}

document.querySelectorAll(".menu-item").forEach(botao => {
    botao.addEventListener("click", async () => {
        const secao = botao.dataset.secao;

        if (secao === "novaViagem") {
            prepararNovaViagem();
        }

        if (secao === "viagens") {
            try {
                await carregarViagens();
            } catch (erro) {
                alert("Erro ao carregar viagens: " + erro.message);
                return;
            }
        }

        mostrarSecao(secao);
    });
});

// =====================================
// BOTÃO NOVA VIAGEM
// =====================================

document.getElementById("btnNovaViagem").addEventListener("click", () => {
    prepararNovaViagem();
    mostrarSecao("novaViagem");
});

// =====================================
// CANCELAR
// =====================================

document.getElementById("btnCancelar").addEventListener("click", () => {
    prepararNovaViagem();
    mostrarSecao("viagens");
});

// =====================================
// CADASTRAR OU EDITAR VIAGEM
// =====================================

formViagem.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const id = document.getElementById("viagemId").value;

    const estaEditando = Boolean(id);

    botaoSalvar.disabled = true;

    mensagemViagem.textContent = estaEditando
        ? "Preparando alterações..."
        : "Preparando cadastro...";

    mensagemViagem.style.color = "#246b55";

    try {
        const arquivo = document.getElementById("imagem").files[0];

        // Mantém a imagem atual se nenhuma nova for selecionada.
        let imagemChave = imagemAtualChave;

        if (arquivo) {
            mensagemViagem.textContent = "Enviando fotografia...";

            imagemChave = await enviarImagem(arquivo);
        }

        const dados = {
            destino: document.getElementById("destino").value.trim(),

            data_viagem: document.getElementById("data").value,

            data_retorno: document.getElementById("dataRetorno").value,

            preco: Number(document.getElementById("preco").value),

            imagem: "",

            imagem_chave: imagemChave,

            descricao: document.getElementById("descricao").value.trim(),

            roteiro: document.getElementById("roteiro").value.trim(),

            inclusos: document.getElementById("inclusos").value.trim(),

            nao_inclusos: document.getElementById("naoInclusos").value.trim(),

            status: document.getElementById("status").value
        };

        if (!dados.destino) {
            throw new Error("Informe o destino da viagem.");
        }

        if (!dados.data_viagem || !dados.data_retorno) {
            throw new Error("Informe as datas de saída e retorno.");
        }

        if (dados.data_retorno < dados.data_viagem) {
            throw new Error("O retorno não pode ser anterior à saída.");
        }

        mensagemViagem.textContent = estaEditando
            ? "Atualizando viagem..."
            : "Salvando viagem...";

        if (estaEditando) {
            await requisicaoAPI(
                `/api/admin/viagens/${id}`,
                "PUT",
                dados
            );
        } else {
            await requisicaoAPI(
                "/api/admin/viagens",
                "POST",
                dados
            );
        }

        mensagemViagem.textContent = estaEditando
            ? "Viagem atualizada com sucesso!"
            : "Viagem cadastrada com sucesso!";

        mensagemViagem.style.color = "green";

        await carregarViagens();

        prepararNovaViagem();

        mostrarSecao("viagens");

        alert(
            estaEditando
                ? "Viagem atualizada com sucesso!"
                : "Viagem cadastrada com sucesso!"
        );

    } catch (erro) {
        console.error("Erro ao salvar viagem:", erro);

        mensagemViagem.textContent = erro.message;
        mensagemViagem.style.color = "red";

    } finally {
        botaoSalvar.disabled = false;
    }
});

// =====================================
// SAIR DO PAINEL
// =====================================

function sairPainel() {
    sessionStorage.removeItem("jovitou_token");

    tokenAdmin = null;

    painelAdmin.hidden = true;
    telaLogin.hidden = false;

    formLogin.reset();
    mensagemLogin.textContent = "";
}

document.getElementById("btnSair").addEventListener("click", async () => {
    try {
        await requisicaoAPI("/api/logout", "POST");
    } catch (erro) {
        console.error("Erro ao encerrar sessão:", erro);
    }

    sairPainel();
});

// =====================================
// RESTAURAR SESSÃO
// =====================================

if (tokenAdmin) {
    abrirPainel();
}
