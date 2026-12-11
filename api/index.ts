// Vercel emits this function as native Node ESM. Keep the .js specifier so
// Node can resolve the separately emitted server module at runtime.
import { createApiApp } from '../server/app.js';

const app = createApiApp();

export default app;
