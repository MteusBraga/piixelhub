const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const Database = require("./database");

let mainWindow;
let db;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1300,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "icon.ico"),
    title: "PiixelHub",
  });

  mainWindow.loadFile("index.html");
}

app.whenReady().then(async () => {
  db = new Database();
  await db.init();
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    if (db) db.close();
    app.quit();
  }
});

// Handlers IPC
ipcMain.handle("clientes:listar", async (event, filtro) => {
  return await db.listarClientes(filtro);
});

ipcMain.handle("clientes:adicionar", async (event, cliente) => {
  return await db.adicionarCliente(cliente);
});

ipcMain.handle("clientes:atualizar", async (event, id, cliente) => {
  return await db.atualizarCliente(id, cliente);
});

ipcMain.handle("clientes:deletar", async (event, id) => {
  return await db.deletarCliente(id);
});

ipcMain.handle("clientes:buscar", async (event, id) => {
  return await db.buscarClientePorId(id);
});
