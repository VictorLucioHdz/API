const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors    = require('cors');
const routerTareas = require('./Router/router');
const { inicializarBD } = require('./db');
const swaggerUi = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Tareas',
      version: '1.0.0',
      description: `API REST para gestionar tareas con MySQL, búsqueda y filtro por estado.

| Tipo de método | Ejemplo de la ruta que se usa |
| :--- | :--- |
| **GET** (todas) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/\` |
| **GET** (filtrar/buscar) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/?estado=pendientes&buscar=Node\` |
| **GET** (por ID) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/1\` |
| **POST** (crear) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/\` |
| **PATCH** (editar) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/1\` |
| **PATCH** (completar) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/1/completar\` |
| **DELETE** (eliminar) | \`https://api-production-c250f1f3.up.railway.app/api/tareas/1\` |`
    },
    servers: [
      { url: 'https://api-production-c250f1f3.up.railway.app/api/tareas', description: 'Servidor en producción (Railway)' },
      { url: 'http://localhost:3000/api/tareas', description: 'Servidor local' }
    ],
    components: {
      securitySchemes: {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'x-api-key',
          description: 'Ingresa tu API Key (ej. 1254645654)'
        }
      }
    },
    security: [{ ApiKeyAuth: [] }]
  },
  apis: [path.join(__dirname, 'Router', 'router.js')]
};

const swaggerUiOptions = {
  customSiteTitle: 'API de Tareas — Documentación',
  customJsStr: `
    window.addEventListener('DOMContentLoaded', () => {
      const header = document.createElement('div');
      header.innerHTML = \`
        <div style="max-width:1460px;margin:20px auto 0;padding:22px 26px;background:#fffde7;border-left:6px solid #f9a825;border-radius:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;box-shadow:2px 4px 12px rgba(0,0,0,0.08);font-family:'Segoe UI',system-ui,sans-serif;">
          <div>
            <span style="display:inline-block;background:#fef3c7;color:#b45309;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:8px;">ONLINE EN RAILWAY</span>
            <h1 style="margin:0;color:#1f2937;font-size:24px;font-weight:700;">API de Tareas — Documentación</h1>
            <p style="margin:6px 0 0;color:#4b5563;font-size:14px;">Base URL: <code style="background:#fef9c3;padding:2px 8px;border-radius:6px;color:#1f2937;">https://api-production-c250f1f3.up.railway.app/api/tareas</code></p>
          </div>
          <a href="/" style="text-decoration:none;background:#f9a825;color:#1f2937;padding:10px 16px;border-radius:8px;font-size:13px;font-weight:700;">Ver Vista Web</a>
        </div>
      \`;
      document.body.prepend(header);
    });
  `,
  customCss: `
    body { background: #f8fafc; color: #1f2937; font-family: 'Segoe UI', system-ui, sans-serif; }
    .swagger-ui .topbar { display: none; }
    .swagger-ui .info { margin: 24px 0; padding: 22px; background: #ffffff; border: 1px solid #e5e7eb; border-left: 5px solid #f9a825; border-radius: 12px; box-shadow: 2px 4px 12px rgba(0,0,0,0.05); }
    .swagger-ui .info .title { color: #1f2937 !important; font-weight: 700; }
    .swagger-ui .info table { width: 100%; border-collapse: collapse; margin-top: 14px; border-radius: 8px; overflow: hidden; background: #fff; border: 1px solid #e5e7eb; }
    .swagger-ui .info table th { background: #fffde7; color: #1f2937 !important; text-align: left; padding: 10px 14px; font-weight: 700; border-bottom: 2px solid #f9a825; }
    .swagger-ui .info table td { padding: 10px 14px; border-top: 1px solid #f3f4f6; color: #374151 !important; }
    .swagger-ui .info code { background: #fef9c3; color: #92400e; padding: 2px 6px; border-radius: 5px; }
    .swagger-ui .scheme-container { background: #ffffff; box-shadow: none; border-bottom: 1px solid #e5e7eb; }
    .swagger-ui .opblock { background: #ffffff; border-radius: 10px; border: 1px solid #e5e7eb; box-shadow: 0 2px 6px rgba(0,0,0,0.04); margin-bottom: 12px; }
    .swagger-ui .btn.authorize { color: #b45309; border-color: #f9a825; border-radius: 8px; font-weight: 600; }
    .swagger-ui .btn.authorize svg { fill: #b45309; }
    .swagger-ui .btn.execute { background: #f9a825; color: #1f2937; border: none; border-radius: 8px; font-weight: 700; }
  `
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs, swaggerUiOptions));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});


const validarApiKey = (req, res, next) => {
  const keyRecibida = req.headers['x-api-key'];

  if (!keyRecibida) {
    return res.status(401).json({ error: 'No autorizado. Falta el header x-api-key.' });
  }
  if (keyRecibida.trim() !== process.env.API_KEY.trim()) {
    return res.status(403).json({ error: 'API Key inválida.' });
  }
  next();
};


app.use('/api/tareas', validarApiKey, routerTareas);


app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

const PUERTO = process.env.PORT || 3000;
app.listen(PUERTO, async () => {
  console.log(`Servidor en http://localhost:${PUERTO}`);
  console.log('API Key cargada:', process.env.API_KEY ? '✔ OK' : '⚠ No definida en .env');
  try {
    await inicializarBD();
  } catch (err) {
    console.error('Error al conectar con MySQL:', err.message);
  }
});