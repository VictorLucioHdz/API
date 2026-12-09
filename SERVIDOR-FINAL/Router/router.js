const express = require('express');
const Joi = require('joi');
const { pool } = require('../db');

const router = express.Router();

// Validación con Joi
const esquemaCrear = Joi.object({
  titulo: Joi.string().trim().min(1).max(100).required().messages({
    'string.empty': 'El título no puede estar vacío.',
    'string.min':   'El título debe tener al menos {#limit} carácter.',
    'string.max':   'El título no puede exceder {#limit} caracteres.',
    'any.required': 'El título es obligatorio.'
  }),
  descripcion: Joi.string().trim().max(500).allow('').optional().messages({
    'string.max': 'La descripción no puede exceder {#limit} caracteres.'
  })
});

const esquemaActualizar = Joi.object({
  titulo: Joi.string().trim().min(1).max(100).optional().messages({
    'string.empty': 'El título no puede estar vacío.',
    'string.min':   'El título debe tener al menos {#limit} carácter.',
    'string.max':   'El título no puede exceder {#limit} caracteres.'
  }),
  descripcion: Joi.string().trim().max(500).allow('').optional().messages({
    'string.max': 'La descripción no puede exceder {#limit} caracteres.'
  })
}).min(1).messages({
  'object.min': 'Debes enviar al menos un campo para actualizar (titulo o descripcion).'
});

const validar = (esquema) => (req, res, next) => {
  const { error, value } = esquema.validate(req.body, { abortEarly: false });
  if (error) {
    const errores = error.details.map(d => d.message);
    return res.status(400).json({ errores });
  }
  req.bodyValidado = value;
  next();
};

const formatearTarea = (row) => ({
  ...row,
  completado: Boolean(row.completado)
});

/**
 * @swagger
 * /:
 *   get:
 *     summary: Listar tareas (con filtro y búsqueda)
 *     description: Obtiene las tareas almacenadas en MySQL. Permite filtrar por estado y buscar por título o descripción.
 *     parameters:
 *       - in: query
 *         name: estado
 *         required: false
 *         description: Filtra por estado de la tarea.
 *         schema:
 *           type: string
 *           enum: [pendientes, completadas, todas]
 *       - in: query
 *         name: buscar
 *         required: false
 *         description: Texto a buscar en el título o descripción.
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de tareas obtenida exitosamente.
 */
// GET /api/tareas?estado=pendientes|completadas|todas&buscar=texto
router.get('/', async (req, res) => {
  try {
    const { estado, buscar } = req.query;
    const condiciones = [];
    const params = [];

    if (estado === 'pendientes') {
      condiciones.push('completado = FALSE');
    } else if (estado === 'completadas') {
      condiciones.push('completado = TRUE');
    }

    if (buscar && buscar.trim() !== '') {
      const termino = `%${buscar.trim()}%`;
      condiciones.push('(titulo LIKE ? OR descripcion LIKE ?)');
      params.push(termino, termino);
    }

    const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
    const [rows] = await pool.query(
      `SELECT id, titulo, descripcion, completado, creado_en FROM tareas ${where} ORDER BY id DESC`,
      params
    );

    res.status(200).json(rows.map(formatearTarea));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al consultar las tareas en la base de datos.' });
  }
});

/**
 * @swagger
 * /{id}:
 *   get:
 *     summary: Obtener una tarea por ID
 *     description: Busca y devuelve una tarea específica según su ID único.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: ID numérico de la tarea a buscar.
 *         schema:
 *           type: integer
 *           example: 1
 *     responses:
 *       200:
 *         description: Tarea encontrada exitosamente.
 *       404:
 *         description: Tarea no encontrada.
 */
router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'ID inválido.' });

    const [rows] = await pool.query(
      'SELECT id, titulo, descripcion, completado, creado_en FROM tareas WHERE id = ?',
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Tarea no encontrada.' });

    res.status(200).json(formatearTarea(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener la tarea.' });
  }
});

/**
 * @swagger
 * /:
 *   post:
 *     summary: Crear una nueva tarea
 *     description: Crea una tarea nueva en la base de datos MySQL.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [titulo]
 *             properties:
 *               titulo:
 *                 type: string
 *                 example: "Estudiar Express"
 *               descripcion:
 *                 type: string
 *                 example: "Repasar middlewares y rutas"
 *     responses:
 *       201:
 *         description: Tarea creada exitosamente.
 *       400:
 *         description: Error de validación.
 */
router.post('/', validar(esquemaCrear), async (req, res) => {
  try {
    const { titulo, descripcion = '' } = req.bodyValidado;
    const [result] = await pool.query(
      'INSERT INTO tareas (titulo, descripcion, completado) VALUES (?, ?, FALSE)',
      [titulo, descripcion]
    );

    const [rows] = await pool.query(
      'SELECT id, titulo, descripcion, completado, creado_en FROM tareas WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json(formatearTarea(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear la tarea.' });
  }
});

/**
 * @swagger
 * /{id}:
 *   patch:
 *     summary: Actualizar título o descripción de una tarea
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titulo:
 *                 type: string
 *               descripcion:
 *                 type: string
 *     responses:
 *       200:
 *         description: Tarea actualizada.
 *       404:
 *         description: Tarea no encontrada.
 */
router.patch('/:id', validar(esquemaActualizar), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'ID inválido.' });

    const campos = [];
    const params = [];
    if (req.bodyValidado.titulo !== undefined) {
      campos.push('titulo = ?');
      params.push(req.bodyValidado.titulo);
    }
    if (req.bodyValidado.descripcion !== undefined) {
      campos.push('descripcion = ?');
      params.push(req.bodyValidado.descripcion);
    }

    params.push(id);
    const [result] = await pool.query(`UPDATE tareas SET ${campos.join(', ')} WHERE id = ?`, params);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Tarea no encontrada.' });

    const [rows] = await pool.query(
      'SELECT id, titulo, descripcion, completado, creado_en FROM tareas WHERE id = ?',
      [id]
    );
    res.status(200).json(formatearTarea(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar la tarea.' });
  }
});

/**
 * @swagger
 * /{id}/completar:
 *   patch:
 *     summary: Alternar estado completado/pendiente
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Estado actualizado.
 *       404:
 *         description: Tarea no encontrada.
 */
router.patch('/:id/completar', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'ID inválido.' });

    const [result] = await pool.query(
      'UPDATE tareas SET completado = NOT completado WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Tarea no encontrada.' });

    const [rows] = await pool.query(
      'SELECT id, titulo, descripcion, completado, creado_en FROM tareas WHERE id = ?',
      [id]
    );
    const tarea = formatearTarea(rows[0]);

    res.status(200).json({
      mensaje: tarea.completado ? 'Tarea marcada como completada.' : 'Tarea marcada como pendiente.',
      tarea
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al cambiar el estado de la tarea.' });
  }
});

/**
 * @swagger
 * /{id}:
 *   delete:
 *     summary: Eliminar una tarea
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Tarea eliminada correctamente.
 *       404:
 *         description: Tarea no encontrada.
 */
router.delete('/:id', async (req, res) => {
  try {
    const parametro = decodeURIComponent(req.params.id).trim();
    const esId = /^\d+$/.test(parametro);

    const [rows] = await pool.query(
      esId
        ? 'SELECT id, titulo, descripcion, completado, creado_en FROM tareas WHERE id = ?'
        : 'SELECT id, titulo, descripcion, completado, creado_en FROM tareas WHERE titulo = ? LIMIT 1',
      [esId ? Number(parametro) : parametro]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Tarea no encontrada.' });

    await pool.query('DELETE FROM tareas WHERE id = ?', [rows[0].id]);
    res.status(200).json({ mensaje: 'Tarea eliminada correctamente.', tarea: formatearTarea(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar la tarea.' });
  }
});

module.exports = router;
