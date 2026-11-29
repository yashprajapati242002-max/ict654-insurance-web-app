import React from 'react';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

const login = vi.fn();
vi.mock('../src/context/AuthContext', () => ({ useAuth: () => ({ login }) }));
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

import toast from 'react-hot-toast';
import LoginPage from '../src/pages/admin/LoginPage';

const renderPage = () => render(
  <MemoryRouter initialEntries={['/admin/login']}>
    <Routes>
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/admin" element={<p>Dashboard</p>} />
    </Routes>
  </MemoryRouter>,
);

beforeEach(() => vi.clearAllMocks());

describe('LoginPage', () => {
  test('signs in and goes to the admin area', async () => {
    login.mockResolvedValue({ name: 'Yash Natvarbhai Prajapati', role: 'manager' });
    renderPage();
    await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'yash@policynest.test');
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'Staff!2026');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(login).toHaveBeenCalledWith('yash@policynest.test', 'Staff!2026');
    expect(await screen.findByText('Dashboard')).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith('Welcome back, Yash!');
  });

  test('shows the server message when sign in fails', async () => {
    login.mockRejectedValue({ response: { data: { message: 'Email or password is incorrect' } } });
    renderPage();
    await userEvent.type(screen.getByPlaceholderText('your@email.com'), 'x@policynest.test');
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(toast.error).toHaveBeenCalledWith('Email or password is incorrect');
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  test('shows the demo logins with the team names', () => {
    renderPage();
    expect(screen.getByText(/yash@policynest.test/)).toBeInTheDocument();
    expect(screen.getByText(/admin@policynest.test/)).toBeInTheDocument();
  });
});
