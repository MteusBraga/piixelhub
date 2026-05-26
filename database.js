const sqlite3 = require("sqlite3").verbose();
const path = require("path");

class DatabaseManager {
  constructor() {
    this.db = new sqlite3.Database(path.join(__dirname, "clientes.db"));
  }

  init() {
    this.db.serialize(() => {
      // Verificar se a coluna cnpj já existe
      this.db.get("PRAGMA table_info(clientes)", (err, rows) => {
        if (!err) {
          this.db.all("PRAGMA table_info(clientes)", (err, columns) => {
            if (!err && columns) {
              const hasCnpj = columns.some((col) => col.name === "cnpj");
              if (!hasCnpj) {
                this.db.run("ALTER TABLE clientes ADD COLUMN cnpj TEXT");
                console.log("Coluna CNPJ adicionada");
              }
            }
          });
        }
      });

      this.db.run(`
        CREATE TABLE IF NOT EXISTS clientes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nome TEXT NOT NULL,
          cpf TEXT UNIQUE,
          cnpj TEXT UNIQUE,
          email TEXT,
          telefone TEXT,
          observacoes TEXT,
          data_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      this.db.run("CREATE INDEX IF NOT EXISTS idx_nome ON clientes(nome)");
      this.db.run("CREATE INDEX IF NOT EXISTS idx_cpf ON clientes(cpf)");
      this.db.run("CREATE INDEX IF NOT EXISTS idx_cnpj ON clientes(cnpj)");
      this.db.run("CREATE INDEX IF NOT EXISTS idx_email ON clientes(email)");
    });

    console.log("Banco de dados inicializado com sucesso");
  }

  listarClientes(filtro = "") {
    return new Promise((resolve, reject) => {
      let sql = "SELECT * FROM clientes";
      const params = [];

      if (filtro && filtro.trim()) {
        sql +=
          " WHERE nome LIKE ? OR cpf LIKE ? OR cnpj LIKE ? OR email LIKE ? OR telefone LIKE ?";
        const searchTerm = `%${filtro}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
      }

      sql += " ORDER BY data_cadastro DESC";

      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  adicionarCliente(cliente) {
    return new Promise((resolve, reject) => {
      const { nome, cpf, cnpj, email, telefone, observacoes } = cliente;

      if (!nome || nome.trim() === "") {
        reject(new Error("Nome é obrigatório"));
        return;
      }

      const sql = `INSERT INTO clientes (nome, cpf, cnpj, email, telefone, observacoes, data_cadastro) 
                   VALUES (?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))`;

      this.db.run(
        sql,
        [
          nome.trim(),
          cpf && cpf.trim() ? this.limparCPF(cpf) : null,
          cnpj && cnpj.trim() ? this.limparCNPJ(cnpj) : null,
          email && email.trim() ? email : null,
          telefone && telefone.trim() ? telefone : null,
          observacoes && observacoes.trim() ? observacoes : null,
        ],
        function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        },
      );
    });
  }

  atualizarCliente(id, cliente) {
    return new Promise((resolve, reject) => {
      const { nome, cpf, cnpj, email, telefone, observacoes } = cliente;

      if (!nome || nome.trim() === "") {
        reject(new Error("Nome é obrigatório"));
        return;
      }

      const sql = `UPDATE clientes SET nome = ?, cpf = ?, cnpj = ?, email = ?, telefone = ?, observacoes = ? 
                   WHERE id = ?`;

      this.db.run(
        sql,
        [
          nome.trim(),
          cpf && cpf.trim() ? this.limparCPF(cpf) : null,
          cnpj && cnpj.trim() ? this.limparCNPJ(cnpj) : null,
          email && email.trim() ? email : null,
          telefone && telefone.trim() ? telefone : null,
          observacoes && observacoes.trim() ? observacoes : null,
          id,
        ],
        function (err) {
          if (err) reject(err);
          else resolve({ changes: this.changes });
        },
      );
    });
  }

  deletarCliente(id) {
    return new Promise((resolve, reject) => {
      this.db.run("DELETE FROM clientes WHERE id = ?", [id], function (err) {
        if (err) reject(err);
        else resolve({ changes: this.changes });
      });
    });
  }

  buscarClientePorId(id) {
    return new Promise((resolve, reject) => {
      this.db.get("SELECT * FROM clientes WHERE id = ?", [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  limparCPF(cpf) {
    return cpf.replace(/\D/g, "");
  }

  limparCNPJ(cnpj) {
    return cnpj.replace(/\D/g, "");
  }

  formatarCNPJ(cnpj) {
    if (!cnpj) return "";
    const cleaned = this.limparCNPJ(cnpj);
    if (cleaned.length === 14) {
      return cleaned.replace(
        /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
        "$1.$2.$3/$4-$5",
      );
    }
    return cnpj;
  }

  close() {
    this.db.close();
  }
}

module.exports = DatabaseManager;
