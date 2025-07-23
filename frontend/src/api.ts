import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000', // Change this later when deployed
  withCredentials: false,
});

export default api;
