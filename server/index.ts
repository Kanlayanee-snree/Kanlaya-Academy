import express from 'express';
import path from 'path';
import { createApiApp } from './app';

const app = createApiApp();
const distDir = path.resolve(import.meta.dirname, '..', 'dist');
const uploadsDir = path.resolve(import.meta.dirname, '..', 'public', 'uploads');

app.use('/uploads', express.static(uploadsDir));
app.use(express.static(distDir));

const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`Kanlaya Academy API & static server listening on http://localhost:${port}`);
});
