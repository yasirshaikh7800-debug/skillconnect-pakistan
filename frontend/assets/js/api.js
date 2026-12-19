// ---------------------------------------------------------------------------
// Shared frontend helpers: API calls, session storage and small UI utilities.
// Loaded on every page before the page-specific script.
// ---------------------------------------------------------------------------

// --- Session ---------------------------------------------------------------
// The login token is kept in localStorage. It is sent as a Bearer token to
// the protected API routes.
const Session = {
  save(token, role, name) {
    localStorage.setItem('sms_token', token);
    localStorage.setItem('sms_role', role);
    localStorage.setItem('sms_name', name || '');
  },
  clear() {
    localStorage.removeItem('sms_token');
    localStorage.removeItem('sms_role');
    localStorage.removeItem('sms_name');
  },
  get token() {
    return localStorage.getItem('sms_token');
  },
  get role() {
    return localStorage.getItem('sms_role');
  },
  get name() {
    return localStorage.getItem('sms_name');
  },
  isParent() {
    return Boolean(this.token) && this.role === 'parent';
  },
  isAdmin() {
    return Boolean(this.token) && this.role === 'admin';
  },
};

// --- API client ------------------------------------------------------------
// Small wrapper around fetch so pages do not repeat error handling.
const API = {
  async request(path, { method = 'GET', body, auth = false } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (auth && Session.token) headers.Authorization = `Bearer ${Session.token}`;

    const response = await fetch(path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    let data = null;
    try {
      data = await response.json();
    } catch (_) {
      // Non-JSON response (e.g. a proxy error) - handled below.
    }

    if (!response.ok) {
      // An expired/invalid token sends the user back to the right login page.
      if (response.status === 401 && auth) {
        const role = Session.role;
        Session.clear();
        window.location.href = role === 'admin' ? 'admin-login.html' : 'parent-login.html';
      }
      throw new Error((data && data.message) || `Request failed (${response.status})`);
    }
    return data;
  },
  get(path, auth = false) {
    return API.request(path, { auth });
  },
  post(path, body, auth = false) {
    return API.request(path, { method: 'POST', body, auth });
  },
  patch(path, body, auth = false) {
    return API.request(path, { method: 'PATCH', body, auth });
  },
};

// --- UI helpers ------------------------------------------------------------

// Show a Bootstrap alert inside a container element (by id or element).
// Uses textContent so user-provided text can never inject HTML.
function showAlert(target, type, message) {
  const box = typeof target === 'string' ? document.getElementById(target) : target;
  if (!box) return;
  box.innerHTML = '';
  const alert = document.createElement('div');
  alert.className = `alert alert-${type} py-2 px-3 mb-3`;
  alert.setAttribute('role', 'alert');
  alert.textContent = message;
  box.appendChild(alert);
}

// Format a number as rupees: 4500 -> "Rs 4,500".
function money(value) {
  return `Rs ${new Intl.NumberFormat('en-PK').format(Number(value) || 0)}`;
}

// Format an ISO date as "08 Apr 2026".
function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Build a table cell with plain text (safe against HTML injection).
function textCell(text) {
  const td = document.createElement('td');
  td.textContent = text == null ? '' : String(text);
  return td;
}

// Build a table cell containing a status pill.
function pillCell(text, tone) {
  const td = document.createElement('td');
  const span = document.createElement('span');
  span.className = `pill pill-${tone}`;
  span.textContent = text;
  td.appendChild(span);
  return td;
}
