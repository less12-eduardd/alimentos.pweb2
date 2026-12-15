const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');

const app = express();
app.use(express.json());

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './alimentos.sqlite',
  logging: false,
});

const Categoria = sequelize.define('Categoria', {
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  descricao: {
    type: DataTypes.STRING,
    allowNull: true,
  },
});

const Receita = sequelize.define('Receita', {
  titulo: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  ingredientes: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  tempoPreparoMin: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  disponivel: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
});

Categoria.hasMany(Receita, {
  foreignKey: { name: 'categoriaId', allowNull: false },
  as: 'receitas',
  onDelete: 'CASCADE',
});
Receita.belongsTo(Categoria, {
  foreignKey: { name: 'categoriaId', allowNull: false },
  as: 'categoria',
});

app.get('/categorias', async (req, res) => {
  try {
    const categorias = await Categoria.findAll({
      include: [{ model: Receita, as: 'receitas' }],
    });
    return res.status(200).json(categorias);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao listar categorias', detalhes: err.message });
  }
});

app.get('/categorias/:id', async (req, res) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id, {
      include: [{ model: Receita, as: 'receitas' }],
    });
    if (!categoria) return res.status(404).json({ mensagem: 'Categoria não encontrada' });
    return res.status(200).json(categoria);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao buscar categoria', detalhes: err.message });
  }
});

app.post('/categorias', async (req, res) => {
  try {
    const { nome, descricao } = req.body;
    const categoria = await Categoria.create({ nome, descricao });
    return res.status(201).json(categoria);
  } catch (err) {
    return res.status(400).json({ erro: 'Erro ao criar categoria', detalhes: err.message });
  }
});

app.put('/categorias/:id', async (req, res) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).json({ mensagem: 'Categoria não encontrada' });

    const { nome, descricao } = req.body;
    await categoria.update({ nome, descricao: descricao ?? null });
    return res.status(200).json(categoria);
  } catch (err) {
    return res.status(400).json({ erro: 'Erro ao atualizar categoria', detalhes: err.message });
  }
});

app.patch('/categorias/:id', async (req, res) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).json({ mensagem: 'Categoria não encontrada' });

    const dados = {};
    if (req.body.nome !== undefined) dados.nome = req.body.nome;
    if (req.body.descricao !== undefined) dados.descricao = req.body.descricao;

    await categoria.update(dados);
    return res.status(200).json(categoria);
  } catch (err) {
    return res.status(400).json({ erro: 'Erro ao atualizar categoria parcialmente', detalhes: err.message });
  }
});

app.delete('/categorias/:id', async (req, res) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) return res.status(404).json({ mensagem: 'Categoria não encontrada' });

    await categoria.destroy();
    return res.status(200).json({ mensagem: 'Categoria removida com sucesso' });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao remover categoria', detalhes: err.message });
  }
});

app.get('/receitas', async (req, res) => {
  try {
    const receitas = await Receita.findAll({
      include: [{ model: Categoria, as: 'categoria', attributes: ['id', 'nome'] }],
    });
    return res.status(200).json(receitas);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao listar receitas', detalhes: err.message });
  }
});

app.get('/receitas/:id', async (req, res) => {
  try {
    const receita = await Receita.findByPk(req.params.id, {
      include: [{ model: Categoria, as: 'categoria' }],
    });
    if (!receita) return res.status(404).json({ mensagem: 'Receita não encontrada' });
    return res.status(200).json(receita);
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao buscar receita', detalhes: err.message });
  }
});

app.post('/receitas', async (req, res) => {
  try {
    const { titulo, ingredientes, tempoPreparoMin, disponivel, categoriaId } = req.body;

    const categoria = await Categoria.findByPk(categoriaId);
    if (!categoria) {
      return res.status(400).json({ mensagem: 'Categoria informada não existe' });
    }

    const receita = await Receita.create({
      titulo,
      ingredientes,
      tempoPreparoMin,
      disponivel,
      categoriaId,
    });
    return res.status(201).json(receita);
  } catch (err) {
    return res.status(400).json({ erro: 'Erro ao criar receita', detalhes: err.message });
  }
});

app.put('/receitas/:id', async (req, res) => {
  try {
    const receita = await Receita.findByPk(req.params.id);
    if (!receita) return res.status(404).json({ mensagem: 'Receita não encontrada' });

    const { titulo, ingredientes, tempoPreparoMin, disponivel, categoriaId } = req.body;

    if (categoriaId) {
      const categoria = await Categoria.findByPk(categoriaId);
      if (!categoria) {
        return res.status(400).json({ mensagem: 'Categoria informada não existe' });
      }
    }

    await receita.update({
      titulo,
      ingredientes,
      tempoPreparoMin,
      disponivel: Boolean(disponivel),
      categoriaId,
    });
    return res.status(200).json(receita);
  } catch (err) {
    return res.status(400).json({ erro: 'Erro ao atualizar receita', detalhes: err.message });
  }
});

app.patch('/receitas/:id', async (req, res) => {
  try {
    const receita = await Receita.findByPk(req.params.id);
    if (!receita) return res.status(404).json({ mensagem: 'Receita não encontrada' });

    const dados = {};
    if (req.body.titulo !== undefined) dados.titulo = req.body.titulo;
    if (req.body.ingredientes !== undefined) dados.ingredientes = req.body.ingredientes;
    if (req.body.tempoPreparoMin !== undefined) dados.tempoPreparoMin = req.body.tempoPreparoMin;
    if (req.body.disponivel !== undefined) dados.disponivel = req.body.disponivel;
    if (req.body.categoriaId !== undefined) dados.categoriaId = req.body.categoriaId;

    await receita.update(dados);
    return res.status(200).json(receita);
  } catch (err) {
    return res.status(400).json({ erro: 'Erro ao atualizar receita parcialmente', detalhes: err.message });
  }
});

app.delete('/receitas/:id', async (req, res) => {
  try {
    const receita = await Receita.findByPk(req.params.id);
    if (!receita) return res.status(404).json({ mensagem: 'Receita não encontrada' });

    await receita.destroy();
    return res.status(200).json({ mensagem: 'Receita removida com sucesso' });
  } catch (err) {
    return res.status(500).json({ erro: 'Erro ao remover receita', detalhes: err.message });
  }
});

const PORT = 3000;

sequelize
  .sync({ alter: true })
  .then(() => {
    console.log('Banco SQLite sincronizado com Sequelize.');
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Erro ao conectar no banco:', err);
  });