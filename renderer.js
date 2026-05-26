// Estado da aplicação
let clientes = [];
let clientesFiltrados = [];
let paginaAtual = 1;
const itensPorPagina = 10;
let clienteEmEdicao = null;

// Elementos DOM
const modalConfirmar = document.getElementById("modalConfirmar");
const confirmarMensagem = document.getElementById("confirmarMensagem");
const btnConfirmarSim = document.getElementById("btnConfirmarSim");
const btnConfirmarNao = document.getElementById("btnConfirmarNao");
const closeConfirmar = document.querySelector(".close-confirmar");
const tabelaBody = document.getElementById("clientesBody");
const filtroBusca = document.getElementById("filtroBusca");
const btnNovo = document.getElementById("btnNovo");
const modal = document.getElementById("modalCliente");
const modalVisualizar = document.getElementById("modalVisualizar");
const clienteForm = document.getElementById("clienteForm");
const modalTitle = document.getElementById("modalTitle");
const btnCancelar = document.getElementById("btnCancelar");
const totalClientesSpan = document.getElementById("totalClientes");
const closeSpan = document.querySelector(".close");
const paginationContainer = document.getElementById("pagination");

// Função para restaurar foco - VERSÃO SIMPLIFICADA
function restaurarFoco() {
  // Pequeno delay para garantir que o DOM está pronto
  setTimeout(() => {
    if (modal.style.display === "block") {
      const nomeInput = document.getElementById("nome");
      if (nomeInput) nomeInput.focus();
    } else if (modalVisualizar.style.display !== "block") {
      if (filtroBusca) filtroBusca.focus();
    }
  }, 50);
}

// Função para mostrar notificações - SEM TRAVAR O FOCO
function mostrarNotificacao(mensagem, isError = true) {
  const notificacao = document.createElement("div");
  notificacao.textContent = mensagem;
  notificacao.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    background-color: ${isError ? "#dc3545" : "#28a745"};
    color: white;
    border-radius: 5px;
    z-index: 10000;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    font-size: 14px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    animation: slideIn 0.3s ease-out;
    pointer-events: none;
  `;

  document.body.appendChild(notificacao);

  setTimeout(() => {
    notificacao.style.animation = "slideOut 0.3s ease-out";
    setTimeout(() => {
      if (notificacao.parentNode) notificacao.remove();
    }, 300);
  }, 3000);

  // Não chamar restaurarFoco aqui para não interferir
}

// Formatar data relativa
function formatarDataRelativa(dataISO) {
  if (!dataISO) return "N/A";
  const data = new Date(dataISO);
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const ontem = new Date(hoje);
  ontem.setDate(ontem.getDate() - 1);
  const anteontem = new Date(hoje);
  anteontem.setDate(anteontem.getDate() - 2);

  const dataComparacao = new Date(
    data.getFullYear(),
    data.getMonth(),
    data.getDate(),
  );
  const horas = data.getHours().toString().padStart(2, "0");
  const minutos = data.getMinutes().toString().padStart(2, "0");
  const horaFormatada = `${horas}:${minutos}`;

  if (dataComparacao.getTime() === hoje.getTime()) {
    return `Hoje às ${horaFormatada}`;
  } else if (dataComparacao.getTime() === ontem.getTime()) {
    return `Ontem às ${horaFormatada}`;
  } else if (dataComparacao.getTime() === anteontem.getTime()) {
    return `Anteontem às ${horaFormatada}`;
  } else {
    return data.toLocaleDateString("pt-BR") + ` às ${horaFormatada}`;
  }
}

// Funções principais
async function carregarClientes() {
  try {
    tabelaBody.innerHTML =
      '<tr><td colspan="7" class="loading">Carregando clientes...</td></tr>';
    clientes = await window.electronAPI.listarClientes();
    aplicarFiltro();
  } catch (error) {
    console.error("Erro ao carregar clientes:", error);
    tabelaBody.innerHTML =
      '<tr><td colspan="7" class="loading">Erro ao carregar clientes</td></tr>';
    mostrarNotificacao("Erro ao carregar clientes", true);
  }
  restaurarFoco();
}

function aplicarFiltro() {
  const filtro = filtroBusca.value.toLowerCase().trim();

  if (!filtro) {
    clientesFiltrados = [...clientes];
  } else {
    clientesFiltrados = clientes.filter(
      (cliente) =>
        cliente.nome.toLowerCase().includes(filtro) ||
        (cliente.cpf && cliente.cpf.includes(filtro)) ||
        (cliente.cnpj && cliente.cnpj.includes(filtro)) ||
        (cliente.email && cliente.email.toLowerCase().includes(filtro)) ||
        (cliente.telefone && cliente.telefone.includes(filtro)),
    );
  }

  paginaAtual = 1;
  atualizarTotalClientes();
  renderizarTabela();
  renderizarPaginacao();
}

function formatarCPF(cpf) {
  if (!cpf) return "—";
  const cleaned = cpf.replace(/\D/g, "");
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  return cpf;
}

function renderizarTabela() {
  const inicio = (paginaAtual - 1) * itensPorPagina;
  const fim = inicio + itensPorPagina;
  const clientesPagina = clientesFiltrados.slice(inicio, fim);

  if (clientesPagina.length === 0) {
    tabelaBody.innerHTML =
      '<tr><td colspan="7" class="loading">Nenhum cliente encontrado</td></tr>';
    return;
  }

  tabelaBody.innerHTML = clientesPagina
    .map(
      (cliente) => `
    <tr>
      <td>${escapeHtml(cliente.nome)}</td>
      <td>${formatarCPF(cliente.cpf)}</td>
      <td>${formatarCNPJ(cliente.cnpj)}</td>
      <td>${cliente.email ? escapeHtml(cliente.email) : "—"}</td>
      <td>${cliente.telefone ? formatarTelefone(cliente.telefone) : "—"}</td>
      <td class="data-relativa">${formatarDataRelativa(cliente.data_cadastro)}</td>
      <td class="actions">
        <button class="btn-view" data-id="${cliente.id}">👁️ Visualizar</button>
        <button class="btn-edit" data-id="${cliente.id}">✏️ Editar</button>
        <button class="btn-danger" data-id="${cliente.id}">🗑️ Excluir</button>
      </td>
    </tr>
  `,
    )
    .join("");

  document.querySelectorAll(".btn-view").forEach((btn) => {
    btn.addEventListener("click", () =>
      visualizarCliente(parseInt(btn.dataset.id)),
    );
  });
  document.querySelectorAll(".btn-edit").forEach((btn) => {
    btn.addEventListener("click", () =>
      editarCliente(parseInt(btn.dataset.id)),
    );
  });
  document.querySelectorAll(".btn-danger").forEach((btn) => {
    btn.addEventListener("click", () =>
      deletarCliente(parseInt(btn.dataset.id)),
    );
  });
}

function renderizarPaginacao() {
  const totalPaginas = Math.ceil(clientesFiltrados.length / itensPorPagina);

  if (totalPaginas <= 1) {
    paginationContainer.innerHTML = "";
    return;
  }

  let paginationHTML = '<div class="pagination-controls">';
  paginationHTML += `<button class="page-btn" data-page="prev" ${
    paginaAtual === 1 ? "disabled" : ""
  }>« Anterior</button>`;

  let inicioPaginas = Math.max(1, paginaAtual - 2);
  let fimPaginas = Math.min(totalPaginas, paginaAtual + 2);

  if (inicioPaginas > 1) {
    paginationHTML += `<button class="page-btn" data-page="1">1</button>`;
    if (inicioPaginas > 2)
      paginationHTML += `<span class="page-dots">...</span>`;
  }

  for (let i = inicioPaginas; i <= fimPaginas; i++) {
    paginationHTML += `<button class="page-btn ${
      i === paginaAtual ? "active" : ""
    }" data-page="${i}">${i}</button>`;
  }

  if (fimPaginas < totalPaginas) {
    if (fimPaginas < totalPaginas - 1)
      paginationHTML += `<span class="page-dots">...</span>`;
    paginationHTML += `<button class="page-btn" data-page="${totalPaginas}">${totalPaginas}</button>`;
  }

  paginationHTML += `<button class="page-btn" data-page="next" ${
    paginaAtual === totalPaginas ? "disabled" : ""
  }>Próximo »</button>`;
  paginationHTML += `<span class="page-info">Página ${paginaAtual} de ${totalPaginas} (${
    clientesFiltrados.length
  } itens)</span>`;
  paginationHTML += "</div>";

  paginationContainer.innerHTML = paginationHTML;

  document.querySelectorAll(".page-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;

      const page = btn.dataset.page;
      if (page === "prev") {
        if (paginaAtual > 1) paginaAtual--;
      } else if (page === "next") {
        if (paginaAtual < totalPaginas) paginaAtual++;
      } else {
        paginaAtual = parseInt(page);
      }

      renderizarTabela();
      renderizarPaginacao();
      document
        .querySelector(".tabela-container")
        .scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function atualizarTotalClientes() {
  totalClientesSpan.textContent = clientesFiltrados.length;
}

// FUNÇÃO DE ABRIR MODAL - SEM setTimeout desnecessário
function abrirModal() {
  modal.style.display = "block";
  // Foco imediato sem delay
  const nomeInput = document.getElementById("nome");
  if (nomeInput) nomeInput.focus();
}

// FUNÇÃO DE FECHAR MODAL
function fecharModal() {
  modal.style.display = "none";
  clienteForm.reset();
  document.getElementById("clienteId").value = "";
  modalTitle.textContent = "Novo Cliente";
  clienteEmEdicao = null;
  // Restaurar foco para o filtro
  filtroBusca.focus();
}

// FUNÇÃO DE EDITAR
async function editarCliente(id) {
  try {
    const cliente = await window.electronAPI.buscarCliente(id);

    if (!cliente) {
      mostrarNotificacao("Cliente não encontrado!", true);
      return;
    }

    clienteEmEdicao = cliente.id;

    document.getElementById("clienteId").value = cliente.id;
    document.getElementById("nome").value = cliente.nome || "";
    document.getElementById("cpf").value = cliente.cpf
      ? formatarCPF(cliente.cpf)
      : "";
    document.getElementById("cnpj").value = cliente.cnpj
      ? formatarCNPJ(cliente.cnpj)
      : "";
    document.getElementById("email").value = cliente.email || "";
    document.getElementById("telefone").value = cliente.telefone || "";
    document.getElementById("observacoes").value = cliente.observacoes || "";

    modalTitle.textContent = "Editar Cliente";
    abrirModal();
  } catch (error) {
    console.error("Erro ao carregar cliente para edição:", error);
    mostrarNotificacao("Erro ao carregar dados do cliente", true);
  }
}

// FUNÇÃO DE SALVAR
async function salvarCliente(event) {
  event.preventDefault();
  event.stopPropagation();

  const id = document.getElementById("clienteId").value;
  const nome = document.getElementById("nome").value.trim();
  const cpf = document.getElementById("cpf").value;
  const cnpj = document.getElementById("cnpj").value;
  const email = document.getElementById("email").value.trim();
  const telefone = document.getElementById("telefone").value;
  const observacoes = document.getElementById("observacoes").value;

  if (!nome) {
    mostrarNotificacao("Nome é obrigatório!", true);
    document.getElementById("nome").focus();
    return;
  }

  const submitBtn = document.querySelector(
    '#clienteForm button[type="submit"]',
  );
  const originalText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = "Salvando...";

  try {
    if (id) {
      await window.electronAPI.atualizarCliente(parseInt(id), {
        nome,
        cpf,
        cnpj,
        email,
        telefone,
        observacoes,
      });
      mostrarNotificacao("Cliente atualizado com sucesso!", false);
    } else {
      await window.electronAPI.adicionarCliente({
        nome,
        cpf,
        cnpj,
        email,
        telefone,
        observacoes,
      });
      mostrarNotificacao("Cliente adicionado com sucesso!", false);
    }

    fecharModal();
    await carregarClientes();
  } catch (error) {
    console.error("Erro ao salvar cliente:", error);
    mostrarNotificacao(error.message || "Erro ao salvar cliente", true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

async function visualizarCliente(id) {
  try {
    const cliente = await window.electronAPI.buscarCliente(id);
    if (cliente) {
      const conteudo = `
        <div class="cliente-detalhe">
          <div class="detalhe-item">
            <div class="detalhe-label">Nome:</div>
            <div class="detalhe-valor">${escapeHtml(cliente.nome)}</div>
          </div>
          <div class="detalhe-item">
            <div class="detalhe-label">CPF:</div>
            <div class="detalhe-valor">${formatarCPF(cliente.cpf)}</div>
          </div>
          <div class="detalhe-item">
            <div class="detalhe-label">CNPJ:</div>
            <div class="detalhe-valor">${formatarCNPJ(cliente.cnpj)}</div>
          </div>
          <div class="detalhe-item">
            <div class="detalhe-label">Email:</div>
            <div class="detalhe-valor">${
              cliente.email ? escapeHtml(cliente.email) : "—"
            }</div>
          </div>
          <div class="detalhe-item">
            <div class="detalhe-label">Telefone:</div>
            <div class="detalhe-valor">${
              cliente.telefone ? formatarTelefone(cliente.telefone) : "—"
            }</div>
          </div>
          <div class="detalhe-item">
            <div class="detalhe-label">Data Cadastro:</div>
            <div class="detalhe-valor">${formatarDataRelativa(
              cliente.data_cadastro,
            )}</div>
          </div>
          <div class="detalhe-item">
            <div class="detalhe-label">Observações:</div>
            <div class="detalhe-valor">${
              cliente.observacoes
                ? escapeHtml(cliente.observacoes).replace(/\n/g, "<br>")
                : "—"
            }</div>
          </div>
        </div>
      `;
      document.getElementById("visualizarConteudo").innerHTML = conteudo;
      modalVisualizar.style.display = "block";
    }
  } catch (error) {
    console.error("Erro ao visualizar cliente:", error);
    mostrarNotificacao("Erro ao carregar detalhes do cliente", true);
  }
}

function fecharModalVisualizar() {
  modalVisualizar.style.display = "none";
  filtroBusca.focus();
}

function deletarCliente(id) {
  // Buscar o cliente para mostrar o nome na confirmação
  const cliente = clientes.find((c) => c.id === id);
  if (cliente) {
    clienteIdParaExcluir = id;
    confirmarMensagem.textContent = `Tem certeza que deseja excluir o cliente "${cliente.nome}"?`;
    modalConfirmar.style.display = "block";
    document.getElementById("btnConfirmarSim").focus();
  }
}

// Função para confirmar exclusão
async function confirmarExclusao() {
  if (clienteIdParaExcluir) {
    try {
      await window.electronAPI.deletarCliente(clienteIdParaExcluir);
      mostrarNotificacao("Cliente excluído com sucesso!", false);
      await carregarClientes();
    } catch (error) {
      console.error("Erro ao deletar cliente:", error);
      mostrarNotificacao("Erro ao deletar cliente", true);
    } finally {
      fecharModalConfirmar();
      clienteIdParaExcluir = null;
    }
  }
}

// Função para fechar modal de confirmação
function fecharModalConfirmar() {
  modalConfirmar.style.display = "none";
  clienteIdParaExcluir = null;
  filtroBusca.focus();
}

// Funções utilitárias
function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatarTelefone(telefone) {
  if (!telefone) return "";
  const cleaned = telefone.replace(/\D/g, "");
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  } else if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 6)}-${cleaned.slice(6)}`;
  }
  return telefone;
}

function aplicarMascaraCPF(input) {
  let valor = input.value.replace(/\D/g, "");
  if (valor.length <= 11) {
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  input.value = valor;
}

function aplicarMascaraTelefone(input) {
  let valor = input.value.replace(/\D/g, "");
  if (valor.length <= 10) {
    valor = valor.replace(/(\d{2})(\d)/, "($1) $2");
    valor = valor.replace(/(\d{4})(\d)/, "$1-$2");
  } else {
    valor = valor.replace(/(\d{2})(\d)/, "($1) $2");
    valor = valor.replace(/(\d{5})(\d)/, "$1-$2");
  }
  input.value = valor;
}
function formatarCNPJ(cnpj) {
  if (!cnpj) return "—";
  const cleaned = cnpj.replace(/\D/g, "");
  if (cleaned.length === 14) {
    return cleaned.replace(
      /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
      "$1.$2.$3/$4-$5",
    );
  }
  return cnpj;
}

// Máscara para CNPJ
function aplicarMascaraCNPJ(input) {
  let valor = input.value.replace(/\D/g, "");
  if (valor.length <= 14) {
    valor = valor.replace(/(\d{2})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d)/, "$1.$2");
    valor = valor.replace(/(\d{3})(\d)/, "$1/$2");
    valor = valor.replace(/(\d{4})(\d{1,2})$/, "$1-$2");
  }
  input.value = valor;
}
// Event Listeners

// Adicione os event listeners (com os outros)
document
  .getElementById("cnpj")
  .addEventListener("input", (e) => aplicarMascaraCNPJ(e.target));
if (btnConfirmarSim) {
  btnConfirmarSim.addEventListener("click", confirmarExclusao);
}
if (btnConfirmarNao) {
  btnConfirmarNao.addEventListener("click", fecharModalConfirmar);
}
if (closeConfirmar) {
  closeConfirmar.addEventListener("click", fecharModalConfirmar);
}

// Fechar modal ao clicar fora
window.addEventListener("click", (event) => {
  if (event.target === modal) fecharModal();
  if (event.target === modalVisualizar) fecharModalVisualizar();
  if (event.target === modalConfirmar) fecharModalConfirmar();
});

// Fechar com ESC
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (modal.style.display === "block") fecharModal();
    if (modalVisualizar.style.display === "block") fecharModalVisualizar();
    if (modalConfirmar.style.display === "block") fecharModalConfirmar();
  }
});

btnNovo.addEventListener("click", () => {
  clienteEmEdicao = null;
  modalTitle.textContent = "Novo Cliente";
  document.getElementById("clienteId").value = "";
  clienteForm.reset();
  abrirModal();
});

btnCancelar.addEventListener("click", fecharModal);
filtroBusca.addEventListener("input", aplicarFiltro);
clienteForm.addEventListener("submit", salvarCliente);

document
  .getElementById("cpf")
  .addEventListener("input", (e) => aplicarMascaraCPF(e.target));
document
  .getElementById("telefone")
  .addEventListener("input", (e) => aplicarMascaraTelefone(e.target));

closeSpan.addEventListener("click", fecharModal);
document
  .querySelector(".close-visualizar")
  .addEventListener("click", fecharModalVisualizar);
document
  .getElementById("btnFecharVisualizar")
  .addEventListener("click", fecharModalVisualizar);

window.addEventListener("click", (event) => {
  if (event.target === modal) fecharModal();
  if (event.target === modalVisualizar) fecharModalVisualizar();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (modal.style.display === "block") fecharModal();
    if (modalVisualizar.style.display === "block") fecharModalVisualizar();
  }
});

// Inicialização
document.addEventListener("DOMContentLoaded", () => {
  carregarClientes();
  modal.style.display = "none";
  modalVisualizar.style.display = "none";
  // Foco inicial no filtro
  setTimeout(() => filtroBusca.focus(), 100);
});

// Não substituir o confirm para não causar problemas
