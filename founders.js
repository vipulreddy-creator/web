'use strict';
const founderLogin = document.querySelector('#founder-login');
const founderWorkspace = document.querySelector('#founder-workspace');
const founderMessage = document.querySelector('#founder-message');
async function founderRequest(path, options = {}) {
  const response = await fetch('/api/founder/' + path, {credentials: 'same-origin', cache: 'no-store', ...options});
  const data = await response.json();
  if (!response.ok) throw Error(data.message || 'Request failed.');
  return data;
}
function signedOut(message = '') {
  founderLogin.hidden = false;
  founderWorkspace.hidden = true;
  document.querySelector('#founder-login-error').textContent = message;
}
function signedIn(username) {
  founderLogin.hidden = true;
  founderWorkspace.hidden = false;
  document.querySelector('#founder-name').textContent = 'Signed in as ' + username;
  loadFounderRecords('vehicle');
}
async function loadFounderRecords(kind) {
  founderMessage.textContent = 'Loading…';
  const body = document.querySelector('#founder-rows');
  body.replaceChildren();
  document.querySelectorAll('[data-kind]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
  });
  try {
    const result = await founderRequest('records?kind=' + encodeURIComponent(kind));
    for (const record of result.items) {
      const row = document.createElement('tr');
      for (const value of [record.created_at, record.reference, record.full_name, record.email,
        record.mobile, record.city, record.product || record.role_interest, record.message, record.status]) {
        const cell = document.createElement('td');
        cell.textContent = value || '—';
        row.append(cell);
      }
      body.append(row);
    }
    founderMessage.textContent = result.items.length + ' records';
  } catch (error) {founderMessage.textContent = error.message;}
}
for (const button of document.querySelectorAll('[data-kind]')) {
  button.addEventListener('click', () => loadFounderRecords(button.dataset.kind));
}
document.querySelector('#founder-login-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  button.disabled = true;
  try {
    const values = Object.fromEntries(new FormData(form));
    const result = await founderRequest('login', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(values)});
    form.reset();
    signedIn(result.username);
  } catch (error) {signedOut(error.message);}
  finally {button.disabled = false;}
});
document.querySelector('#founder-logout').addEventListener('click', async () => {
  try {await founderRequest('logout', {method:'POST'});} finally {signedOut();}
});
founderRequest('session').then(result => signedIn(result.username)).catch(() => signedOut());
