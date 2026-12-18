import { Environment } from './environment.type';

export const environment: Environment = {
  NODE_ENV: 'production',
  // Same origin: the web server that serves the app forwards /api to the API (see nginx/).
  API_URL: '/api',
};
