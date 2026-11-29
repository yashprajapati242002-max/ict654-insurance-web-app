import React from 'react';
import { describe, test, expect, beforeAll } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PublicLayout from '../src/components/public/PublicLayout';
import HomePage from '../src/pages/public/HomePage';
import AboutPage from '../src/pages/public/AboutPage';

beforeAll(() => {
  globalThis.IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} };
});

const renderAt = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/" element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
      </Route>
    </Routes>
  </MemoryRouter>,
);

describe('public website', () => {
  test('home page is written for Australia with Australian insurers and contact details', () => {
    const { container } = renderAt('/');
    const text = container.textContent;
    expect(text).toContain('Medibank Private');
    expect(text).not.toMatch(/India|IRDAI|₹/);
    const links = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(links.some((h) => h.startsWith('https://wa.me/61'))).toBe(true);
    expect(links.some((h) => /wa\.me\/91|tel:\+91/.test(h))).toBe(false);
  });

  test('about page introduces our team', () => {
    renderAt('/about');
    for (const name of ['Yash Natvarbhai Prajapati', 'Mohammed Ashraf Ali', 'Abdul Sami Md']) expect(screen.getByText(name)).toBeInTheDocument();
  });
});
