const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  listarClientes: (filtro) => ipcRenderer.invoke("clientes:listar", filtro),
  adicionarCliente: (cliente) =>
    ipcRenderer.invoke("clientes:adicionar", cliente),
  atualizarCliente: (id, cliente) =>
    ipcRenderer.invoke("clientes:atualizar", id, cliente),
  deletarCliente: (id) => ipcRenderer.invoke("clientes:deletar", id),
  buscarCliente: (id) => ipcRenderer.invoke("clientes:buscar", id),
});
