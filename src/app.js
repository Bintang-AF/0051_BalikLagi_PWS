const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const swaggerSpec = require('./config/swagger');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'Welcome to BalikLagi REST API',
    docs: '/api-docs',
  });
});

// OpenAPI JSON spec & Swagger UI (pakai CDN agar stabil di Vercel Serverless)
app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});

app.get('/api-docs', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>BalikLagi API Docs</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      SwaggerUIBundle({
        url: '/api-docs.json',
        dom_id: '#swagger-ui',
        persistAuthorization: true,
      });
    };
  </script>
</body>
</html>`);
});

app.use('/api', routes);

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Endpoint not found' });
});

module.exports = app;