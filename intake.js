'use strict';

for (const link of document.querySelectorAll('[data-product]')) {
  link.addEventListener('click', () => {
    const select = document.querySelector('.intake-form [name="product"]');
    if (select) select.value = link.dataset.product;
  });
}

for (const form of document.querySelectorAll('.intake-form')) {
  form.addEventListener('input', () => { delete form.dataset.key; });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = form.querySelector('[role="status"]');
    if (!form.reportValidity()) return;
    if (!window.wrenForms?.intake) {
      status.textContent = 'Demo mode. This request was not sent or stored.';
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    const button = form.querySelector('[type="submit"]');
    const payload = {
      kind: form.dataset.intake,
      product: values.product || '',
      full_name: values.full_name.trim(),
      email: values.email.trim(),
      mobile: values.mobile.trim(),
      city: values.city.trim(),
      role_interest: values.role_interest?.trim() || '',
      message: values.message.trim(),
      consent: values.consent === 'on',
      submission_key: form.dataset.key ||= crypto.randomUUID(),
      website: '',
    };
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const response = await fetch(window.wrenForms.intake, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) throw Error(result.message || 'Could not save this request.');
      status.textContent = 'Received. Your reference is ' + result.reference + '.';
      form.reset();
      delete form.dataset.key;
    } catch (error) {
      status.textContent = error.message || 'Receipt could not be confirmed. Your entries are still here.';
    } finally {
      button.disabled = false;
    }
  });
}

const unsubscribeForm = document.querySelector('#unsubscribe-newsletter');
if (unsubscribeForm) unsubscribeForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!unsubscribeForm.reportValidity()) return;
  const status = unsubscribeForm.querySelector('[role="status"]');
  if (!window.wrenForms?.intake) {
    status.textContent = 'Demo mode. No subscription was changed.';
    return;
  }
  const button = unsubscribeForm.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    const values = Object.fromEntries(new FormData(unsubscribeForm));
    const response = await fetch(window.wrenForms.intake + '/unsubscribe', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(values),
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.message || 'Could not process your request.');
    status.textContent = data.message;
    unsubscribeForm.reset();
  } catch (error) {status.textContent = error.message;}
  finally {button.disabled = false;}
});
