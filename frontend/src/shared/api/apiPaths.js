// export const BASE_URL = "http://localhost:8000/"
// "" = same origin: the browser calls /api/... and a proxy forwards it, so the
// refresh cookie is first-party (works in Safari / with third-party cookies blocked).
export const BASE_URL = import.meta.env.VITE_BACKEND_URL ?? ''

//utils/apiPaths.js
export const API_PATHS = {
  AUTH: {
    LOGIN: '/api/v1/auth/login',
    GOOGLE: '/api/v1/auth/google',
    CLOSE_ACCOUNT: '/api/v1/auth/close-account',
    REGISTER: '/api/v1/auth/register',
    GET_USER_INFO: '/api/v1/auth/getUser',
    REFRESH: '/api/v1/auth/refresh',
    LOGOUT: '/api/v1/auth/logout',
    UPDATE_PROFILE: '/api/v1/auth/profile',
    CHANGE_PASSWORD: '/api/v1/auth/change-password',
    DEV_LOGIN: '/api/v1/auth/dev-login', // local dev only
  },
  IMPORT: '/api/v1/import',
  CATEGORY: {
    LIST: '/api/v1/category',
    CREATE: '/api/v1/category',
    UPDATE: (id) => `/api/v1/category/${id}`,
    MERGE: (id) => `/api/v1/category/${id}/merge`,
    DELETE: (id) => `/api/v1/category/${id}`,
  },
  RECURRING: {
    LIST: '/api/v1/recurring',
    CREATE: '/api/v1/recurring',
    UPDATE: (id) => `/api/v1/recurring/${id}`,
    DELETE: (id) => `/api/v1/recurring/${id}`,
  },
  BUDGET: {
    LIST: '/api/v1/budget',
    UPSERT: '/api/v1/budget',
    DELETE: (budgetID) => `/api/v1/budget/${budgetID}`,
  },
  PUSH: {
    CONFIG: '/api/v1/push/config',
    STATUS: '/api/v1/push',
    SUBSCRIBE: '/api/v1/push/subscribe',
    UPDATE: '/api/v1/push',
    UNSUBSCRIBE: '/api/v1/push/unsubscribe',
  },
  GOAL: {
    LIST: '/api/v1/goal',
    CREATE: '/api/v1/goal',
    UPDATE: (id) => `/api/v1/goal/${id}`,
    MOVE: (id) => `/api/v1/goal/${id}/move`,
    DELETE: (id) => `/api/v1/goal/${id}`,
  },
  ACCOUNT: {
    LIST: '/api/v1/account',
    HISTORY: '/api/v1/account/history',
    CREATE: '/api/v1/account',
    UPDATE: (id) => `/api/v1/account/${id}`,
    DELETE: (id) => `/api/v1/account/${id}`,
  },
  DASHBOARD: {
    GET_DATA: '/api/v1/dashboard',
    MONTH: '/api/v1/dashboard/month',
  },
  GROUP: {
    LIST: '/api/v1/group',
    CREATE: '/api/v1/group',
    GET: (id) => `/api/v1/group/${id}`,
    UPDATE: (id) => `/api/v1/group/${id}`,
    DELETE: (id) => `/api/v1/group/${id}`,
  },
  INCOME: {
    ADD_INCOME: '/api/v1/income/add',
    GET_ALL_INCOME: '/api/v1/income/get',
    DELETE_INCOME: (incomeID) => `/api/v1/income/${incomeID}`,
    UPDATE_INCOME: (incomeID) => `/api/v1/income/${incomeID}`,
    DOWNLOAD_INCOME_EXCEL: '/api/v1/income/downloadexcel',
    INCOME_OVERVIEW: '/api/v1/income/overview',
  },
  EXPENSE: {
    ADD_EXPENSE: '/api/v1/expense/add',
    GET_ALL_EXPENSE: '/api/v1/expense/get',
    DELETE_EXPENSE: (expenseID) => `/api/v1/expense/${expenseID}`,
    UPDATE_EXPENSE: (expenseID) => `/api/v1/expense/${expenseID}`,
    DOWNLOAD_EXPENSE_EXCEL: '/api/v1/expense/downloadexcel',
    EXPENSE_OVERVIEW: '/api/v1/expense/overview',
  },
  // Income and expenses together (type=all|income|expense).
  TRANSACTION: {
    LIST: '/api/v1/transaction/get',
    OVERVIEW: '/api/v1/transaction/overview',
    BULK: '/api/v1/transaction/bulk',
  },
  IMAGE: {
    UPLOAD_IMAGE: '/api/v1/auth/upload-image',
  },
}
