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
        <div style="max-width:1460px;margin:20px auto 0;padding:24px 28px;background:linear-gradient(135deg,#1e1b4b 0%,#181b26 100%);border:1px solid rgba(124,106,247,0.35);border-radius:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;box-shadow:0 12px 32px rgba(0,0,0,0.4);font-family:'Inter','Segoe UI',system-ui,sans-serif;">
          <div>
            <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(16,185,129,0.15);color:#34d399;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:600;margin-bottom:10px;border:1px solid rgba(52,211,153,0.3);">
              <span style="width:8px;height:8px;background:#34d399;border-radius:50%;display:inline-block;"></span>
              ONLINE EN RAILWAY
            </div>
            <h1 style="margin:0;color:#fff;font-size:26px;font-weight:700;letter-spacing:-0.5px;">API de Tareas — Documentación</h1>
            <p style="margin:6px 0 0;color:#a5b4fc;font-size:14px;">Base URL: <code style="background:#0f1117;padding:3px 8px;border-radius:6px;color:#e2e8f0;">https://api-production-c250f1f3.up.railway.app/api/tareas</code></p>
          </div>
          <div style="display:flex;gap:10px;align-items:center;">
            <a href="/" style="text-decoration:none;background:rgba(255,255,255,0.08);color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:600;border:1px solid rgba(255,255,255,0.12);">Ver Vista Web</a>
          </div>
        </div>
      \`;
      document.body.prepend(header);
    });
  `,
  customCss: `
    body { background: radial-gradient(circle at top right, #1b1f36 0%, #0f1117 55%); color: #e2e8f0; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; }
    .swagger-ui .topbar { display: none; }
    .swagger-ui .topbar .download-url-wrapper .select-label select { background: #1e2230; color: #fff; border: 1px solid #7c6af7; border-radius: 8px; }
    .swagger-ui .info { margin: 30px 0; padding: 24px; background: rgba(24, 27, 38, 0.75); border: 1px solid rgba(124, 106, 247, 0.2); border-radius: 16px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35); }
    .swagger-ui .info .title { color: #fff !important; font-size: 2rem; font-weight: 700; letter-spacing: -0.5px; }
    .swagger-ui .info h1, .swagger-ui .info h2, .swagger-ui .info h3,
    .swagger-ui .opblock-tag, .swagger-ui .opblock .opblock-summary-path,
    .swagger-ui .opblock .opblock-summary-description, .swagger-ui table thead tr th,
    .swagger-ui .parameter__name, .swagger-ui .response-col_status, .swagger-ui .tab li { color: #e6e6f0 !important; }
    .swagger-ui .info p, .swagger-ui .parameter__type, .swagger-ui .response-col_description { color: #a0a8c0 !important; }
    .swagger-ui .info table { width: 100%; border-collapse: collapse; margin-top: 16px; border-radius: 10px; overflow: hidden; background: #12141e; border: 1px solid rgba(255,255,255,0.08); }
    .swagger-ui .info table th { background: rgba(124, 106, 247, 0.18); color: #fff !important; text-align: left; padding: 10px 14px; font-weight: 600; }
    .swagger-ui .info table td { padding: 10px 14px; border-top: 1px solid rgba(255,255,255,0.06); color: #cbd5e1 !important; }
    .swagger-ui .info table tr:hover td { background: rgba(124, 106, 247, 0.08); }
    .swagger-ui .info code { background: #1e2235; color: #a5b4fc; padding: 3px 7px; border-radius: 6px; font-size: 0.85em; }
    .swagger-ui .scheme-container { background: rgba(22, 25, 37, 0.8); box-shadow: none; border-bottom: 1px solid rgba(255,255,255,0.08); padding: 16px 0; }
    .swagger-ui .opblock { background: rgba(24, 27, 38, 0.85); border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); margin-bottom: 14px; transition: transform 0.15s ease, border-color 0.15s ease; }
    .swagger-ui .opblock:hover { border-color: rgba(124, 106, 247, 0.45); transform: translateY(-1px); }
    .swagger-ui .opblock .opblock-section-header { background: #1e2230; border-radius: 8px 8px 0 0; }
    .swagger-ui .btn.authorize { color: #a5b4fc; border-color: #7c6af7; border-radius: 8px; font-weight: 600; }
    .swagger-ui .btn.authorize svg { fill: #a5b4fc; }
    .swagger-ui .btn.execute { background: linear-gradient(135deg, #7c6af7, #5b46e5); border: none; border-radius: 8px; font-weight: 600; }
    .swagger-ui input, .swagger-ui textarea, .swagger-ui select { background: #12141c !important; color: #fff !important; border: 1px solid rgba(255,255,255,0.15) !important; border-radius: 6px !important; }
    .swagger-ui .modal-ux { background: #181b26; border: 1px solid rgba(124, 106, 247, 0.35); border-radius: 14px; color: #e0e0e0; }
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