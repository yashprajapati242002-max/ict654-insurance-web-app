import { describe, expect, test, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Leads from '../src/pages/Leads';

const LEADS = {
  leads: [
    {
      _id: 'l1', score: 72, rule: 'CROSS_SELL_GAP', title: 'Offer motor insurance', reasons: ['Family holds private health cover with us'], requiresConsent: true, consent: {}, status: 'new',
      customer: { _id: 'c1', fullName: 'Fatima Aboud', phones: [{ valid: true, e164: '+61755508725' }] }, family: { code: 'AIL' },
      scoreBreakdown: [{ factor: 'Lead type', points: 20, reason: 'Family has a gap in its cover' }, { factor: 'Contactable', points: 10, reason: 'Has a valid Australian phone number' }],
    },
    {
      _id: 'l2', score: 60, rule: 'RENEWAL_DUE', title: 'Hospital & Extras renewal due', reasons: ['Due in 10 days'], requiresConsent: false, consent: {}, status: 'new',
      customer: { _id: 'c2', fullName: 'Kasun Nair', phones: [] }, family: { code: 'NZ1' }, scoreBreakdown: [],
    },
  ],
  total: 2, page: 1, limit: 25,
};

function mockApi() {
  global.fetch = vi.fn(async (url) => {
    const u = String(url);
    let body = {};
    if (u.includes('/api/leads/fairness')) body = { leads: 0 };
    else if (u.includes('/api/leads')) body = LEADS;
    else if (u.includes('/api/users')) body = { users: [] };
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  });
}

describe('Leads workspace', () => {
  test('shows leads best first with consent status', async () => {
    mockApi();
    render(<MemoryRouter><Leads /></MemoryRouter>);
    const rows = await screen.findAllByRole('row');
    expect(within(rows[1]).getByText('Fatima Aboud')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Ask first')).toBeInTheDocument();
    expect(within(rows[2]).getByText('Service call')).toBeInTheDocument();
    expect(within(rows[2]).getByText(/no valid phone/)).toBeInTheDocument();
  });

  test('the score explains itself in plain words', async () => {
    mockApi();
    render(<MemoryRouter><Leads /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: /Score 72/ }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Family has a gap in its cover/)).toBeInTheDocument();
    expect(within(dialog).getByText('+10')).toBeInTheDocument();
  });

  test('working a marketing lead without consent shows the warning', async () => {
    mockApi();
    render(<MemoryRouter><Leads /></MemoryRouter>);
    const buttons = await screen.findAllByRole('button', { name: 'Work lead' });
    await userEvent.click(buttons[0]);
    expect(screen.getByText(/No marketing consent recorded/)).toBeInTheDocument();
  });
});
