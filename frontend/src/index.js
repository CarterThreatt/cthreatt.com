import React from 'react';
import ReactDOM from 'react-dom/client';
import axios from 'axios';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import './theme';
import Layout from './Layout';
import Home from './pages/home/Home';
import Work from './pages/work/Work';
import Project from './pages/project/Project';
import Services from './pages/services/Services';
import Pricing from './pages/pricing/Pricing';
import Process from './pages/process/Process';
import About from './pages/about/About';
import Start from './pages/start/Start';
import Legal from './pages/legal/Legal';
import Portal from './pages/portal/Portal';
import NotFound from './pages/not-found/NotFound';
import Admin from './pages/admin/Admin';
import AdminLinkPage from './components/admin/AdminLinkPage';

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="work" element={<Work />} />
          <Route path="work/:slug" element={<Project />} />
          <Route path="services" element={<Services />} />
          <Route path="pricing" element={<Pricing />} />
          <Route path="process" element={<Process />} />
          <Route path="about" element={<About />} />
          <Route path="start" element={<Start />} />
          <Route path="legal" element={<Legal />} />
          <Route path="portal" element={<Portal />} />
          <Route path="admin" element={<Admin />} />
          <Route path="admin/welcome/:link" element={<AdminLinkPage mode="welcome" />} />
          <Route path="admin/reset/:link" element={<AdminLinkPage mode="reset" />} />

          {/* old or guessed addresses (like /contact) are sent on by the admin page's Redirects tab, not from here */}

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

// Pages built ahead of time (scripts/prerender.js) arrive with their words already in place.
// That saved copy stays on screen while the live page loads out of sight, then the live page
// takes its place once the server's lists have arrived (or after 4 seconds at most).
// Signed-in admins, and any address the copy wasn't made for, skip straight to the live page.
const saved = document.getElementById('root');
const savedFor = saved.getAttribute('data-prerendered');
const here = window.location.pathname.replace(/\/+$/, '') || '/';
const useSaved = savedFor && savedFor === here && !sessionStorage.getItem('ct-admin-token');

let container = saved;
if (useSaved) {
  container = document.createElement('div');
  container.style.cssText = 'position:absolute;top:0;left:0;width:100%;visibility:hidden;pointer-events:none;';
  saved.after(container);

  let waiting = 0;
  let seen = false;
  let lastAnswer = 0;
  const answered = () => {
    waiting--;
    lastAnswer = Date.now();
  };
  axios.interceptors.request.use((config) => {
    waiting++;
    seen = true;
    return config;
  });
  axios.interceptors.response.use((response) => {
    answered();
    return response;
  }, (error) => {
    answered();
    return Promise.reject(error);
  });

  const started = Date.now();
  const check = setInterval(() => {
    const settled = seen && waiting <= 0 && Date.now() - lastAnswer > 150;
    if (settled || Date.now() - started > 4000) {
      clearInterval(check);
      saved.remove();
      container.removeAttribute('style');
      container.id = 'root';
    }
  }, 50);
} else if (savedFor) {
  saved.removeAttribute('data-prerendered');
  saved.innerHTML = '';
}

const root = ReactDOM.createRoot(container);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
