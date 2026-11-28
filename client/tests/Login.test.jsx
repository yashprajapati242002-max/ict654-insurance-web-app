import { describe, expect, test, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../src/auth/AuthContext';
import Login from '../src/pages/Login';

function mockFetch(handler) {
  global.fetch = vi.fn(async (url, opts) => {
    const { status, body } = handler(String(url), opts || {});
    return { ok: status < 400, status, statusText: 'x', text: async () => JSON.stringify(body) };
  });
}

function renderLogin() {
  return render(
    <MemoryRouter>
      <AuthProvider><Login /></AuthProvider>
    </MemoryRouter>,
  );
}

describe('Login page', () => {
  beforeEach(() => vi.restoreAllMocks());

  test('shows the server error for a wrong password', async () => {
    mockFetch((url) => (url.includes('/auth/me') ? { status: 401, body: { error: 'Please log in' } } : { status: 401, body: { error: 'Email or password is incorrect' } }));
    renderLogin();
    await userEvent.type(screen.getByLabelText('Email'), 'sam@test.local');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
  });

  test('the button is disabled until both fields are filled', async () => {
    mockFetch(() => ({ status: 401, body: {} }));
    renderLogin();
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.c');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  test('sends the credentials with the cookie option', async () => {
    mockFetch((url) => (url.includes('/auth/me') ? { status: 401, body: {} } : { status: 200, body: { user: { id: '1', name: 'Sam', role: 'staff' } } }));
    renderLogin();
    await userEvent.type(screen.getByLabelText('Email'), 'sam@test.local');
    await userEvent.type(screen.getByLabelText('Password'), 'Testing!2026');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
    const [, opts] = global.fetch.mock.calls[1];
    expect(opts.credentials).toBe('include');
    expect(JSON.parse(opts.body)).toEqual({ email: 'sam@test.local', password: 'Testing!2026' });
  });
});
