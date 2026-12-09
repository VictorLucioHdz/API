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
  customCss: `
    body { background-color: #0f1117; color: #e0e0e0; }
    .swagger-ui .topbar { background-color: #161925; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .swagger-ui .topbar .download-url-wrapper .select-label select { background: #1e2230; color: #fff; border-color: #7c6af7; }
    .swagger-ui .info .title, .swagger-ui .info h1, .swagger-ui .info h2, .swagger-ui .info h3,
    .swagger-ui .opblock-tag, .swagger-ui .opblock .opblock-summary-path,
    .swagger-ui .opblock .opblock-summary-description, .swagger-ui table thead tr th,
    .swagger-ui .parameter__name, .swagger-ui .response-col_status, .swagger-ui .tab li { color: #e6e6f0 !important; }
    .swagger-ui .info p, .swagger-ui .parameter__type, .swagger-ui .response-col_description { color: #a0a4b8 !important; }
    .swagger-ui .scheme-container { background: #161925; box-shadow: none; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .swagger-ui .opblock { background: #181b26; border-radius: 10px; border: 1px solid rgba(255,255,255,0.08); }
    .swagger-ui .opblock .opblock-section-header { background: #1e2230; }
    .swagger-ui .btn.authorize { color: #7c6af7; border-color: #7c6af7; }
    .swagger-ui .btn.authorize svg { fill: #7c6af7; }
    .swagger-ui .btn.execute { background-color: #7c6af7; border-color: #7c6af7; }
    .swagger-ui input, .swagger-ui textarea, .swagger-ui select { background: #12141c !important; color: #fff !important; border: 1px solid rgba(255,255,255,0.15) !important; }
    .swagger-ui .modal-ux { background: #181b26; border: 1px solid rgba(255,255,255,0.12); color: #e0e0e0; }
    .swagger-ui .modal-ux-header h3 { color: #fff; }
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