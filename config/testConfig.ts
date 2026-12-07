import path from 'path';

export const AUTH_STATE_PATH = path.resolve(process.cwd(), '.auth', 'standard-user.json');

export const testConfig = {
  uiBaseUrl: process.env.UI_BASE_URL ?? 'https://www.saucedemo.com',
  apiBaseUrl: process.env.API_BASE_URL ?? 'https://restful-booker.herokuapp.com',
  headless: process.argv.includes('--headed') ? false : process.env.HEADED !== 'true',
  credentials: {
    standardUser: process.env.SAUCE_STANDARD_USER ?? 'standard_user',
    lockedOutUser: process.env.SAUCE_LOCKED_OUT_USER ?? 'locked_out_user',
    problemUser: process.env.SAUCE_PROBLEM_USER ?? 'problem_user',
    performanceGlitchUser: process.env.SAUCE_PERF_USER ?? 'performance_glitch_user',
    password: process.env.SAUCE_PASSWORD ?? 'secret_sauce',
  },
  apiCredentials: {
    username: process.env.BOOKER_USERNAME ?? 'admin',
    password: process.env.BOOKER_PASSWORD ?? 'password123',
  },
};
