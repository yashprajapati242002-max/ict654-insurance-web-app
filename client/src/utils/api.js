import axios from 'axios';

// The login is kept in an httpOnly cookie set by the API, so no token is stored in the browser.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    // Our API sends { message }; keep it where the pages look for it
    if (data && !data.message && data.error) data.message = data.error;
    if (error.response?.status === 401) {
      localStorage.removeItem('user');
      const path = window.location.pathname;
      if (path.startsWith('/admin') && path !== '/admin/login') window.location.href = '/admin/login';
    }
    return Promise.reject(error);
  },
);

export default api;
