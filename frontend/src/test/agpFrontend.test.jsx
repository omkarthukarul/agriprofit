import { describe, expect, test, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  agpFormatKg,
  agpFormatMoney,
  agpRoleHomePath,
} from '../utils/agpFormatters.js';
import { AgpApiError, agpApiRequest } from '../services/agpApiRequest.js';
import { agpGetDeliveryJobs } from '../services/agpPlatformService.js';
import { AgpProfileCard } from '../components/AgpProfileCard.jsx';
import { AgpRatingSummary } from '../components/AgpRatingSummary.jsx';
import { AgpProfitComparison } from '../components/AgpProfitComparison.jsx';
import { AgpSourceBadge } from '../components/AgpSourceBadge.jsx';
import { AgpAppShell } from '../layouts/AgpAppShell.jsx';
import { AgpAuthPage } from '../pages/AgpAuthPage.jsx';
import { AgpAuthProvider } from '../context/AgpAuthContext.jsx';
import { agpDemoStore } from '../mocks/agpDemoStore.js';

beforeEach(() => {
  sessionStorage.clear();
});

describe('AgriProfit formatters and role routing', () => {
  test('agpFormatMoney formats integer paise as Indian Rupees', () => {
    expect(agpFormatMoney(2550000)).toBe('₹25,500');
    expect(agpFormatMoney(2800)).toBe('₹28');
    expect(agpFormatMoney(2250)).toBe('₹22.50');
  });

  test('agpFormatKg formats integer kilograms', () => {
    expect(agpFormatKg(1000)).toBe('1,000 kg');
    expect(agpFormatKg(2500)).toBe('2,500 kg');
  });

  test('agpRoleHomePath resolves all five platform roles', () => {
    expect(agpRoleHomePath('farmer')).toBe('/app/farmer');
    expect(agpRoleHomePath('wholesaler')).toBe('/app/marketplace');
    expect(agpRoleHomePath('deliveryPartner')).toBe('/app/delivery');
    expect(agpRoleHomePath('hubManager')).toBe('/app/hub');
    expect(agpRoleHomePath('government')).toBe('/app/government');
    expect(agpRoleHomePath('admin')).toBe('/app/operations');
  });
});

describe('agpApiRequest client', () => {
  test('unwraps single-entity { data } responses', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ data: { status: 'ok', database: 'up' } }),
    });

    const data = await agpApiRequest('/health');
    expect(data).toEqual({ status: 'ok', database: 'up' });
  });

  test('preserves meta for paginated list responses', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        data: [{ id: 'lst-1' }],
        meta: { page: 1, limit: 20, total: 1 },
      }),
    });

    const result = await agpApiRequest('/listings');
    expect(result).toEqual({
      data: [{ id: 'lst-1' }],
      meta: { page: 1, limit: 20, total: 1 },
    });
  });

  test('delivery lists retain jobs from later pages', async () => {
    const response = (data, page) => ({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ data, meta: { page, limit: 50, total: 51 } }),
    });
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce(response(Array.from({ length: 50 }, (_, i) => ({ id: i + 1 })), 1))
      .mockResolvedValueOnce(response([{ id: 51 }], 2));

    const result = await agpGetDeliveryJobs({ mine: true });
    expect(result.data).toHaveLength(51);
    expect(result.data.at(-1)).toEqual({ id: 51 });
    expect(globalThis.fetch.mock.calls.map(([url]) => url)).toEqual([
      '/api/delivery-jobs?mine=true&page=1&limit=50',
      '/api/delivery-jobs?mine=true&page=2&limit=50',
    ]);
  });

  test('maps structured API errors to AgpApiError', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: { get: () => 'application/json' },
      json: async () => ({
        error: { code: 'FORBIDDEN', message: 'Privileged role denied' },
      }),
    });

    await expect(agpApiRequest('/auth/register', { method: 'POST', body: {} })).rejects.toThrow(
      AgpApiError,
    );
  });
});

describe('AgriProfit contract components', () => {
  test('AgpProfileCard never leaks private email, phone, or receivingAddress', () => {
    const userWithPrivate = {
      id: 'usr-wholesaler-1',
      email: 'secret-private@example.com',
      phone: '+91-9999999999',
      role: 'wholesaler',
      displayName: 'Meera Shah',
      district: 'Pune',
      state: 'Maharashtra',
      bio: 'Bulk buyer',
      profile: {
        organizationName: 'Shah Traders',
        businessType: 'Wholesaler',
        receivingAddress: 'Secret Private Warehouse 99',
      },
      ratingAverage: 4.8,
      ratingCount: 19,
      completedCount: 19,
    };

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AgpProfileCard profile={userWithPrivate} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Meera Shah')).toBeInTheDocument();
    expect(screen.getByText('Org: Shah Traders')).toBeInTheDocument();
    expect(screen.queryByText(/secret-private@example.com/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/9999999999/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Secret Private Warehouse 99/i)).not.toBeInTheDocument();
  });

  test('AgpRatingSummary displays Not yet rated when unrated', () => {
    render(<AgpRatingSummary ratingAverage={null} ratingCount={0} completedCount={0} />);
    expect(screen.getByText('Not yet rated')).toBeInTheDocument();
  });

  test('AgpProfitComparison matches OPTIMIZATION_ENGINE 1000kg benchmark', () => {
    const result = agpDemoStore.optimizeProfit({ listingId: 'lst-onion-402', quantityKg: 1000 });
    render(
      <AgpProfitComparison
        options={result.options}
        recommendedOptionId={result.recommendedOptionId}
      />,
    );

    expect(screen.getAllByText('₹25,500').length).toBeGreaterThan(0);
    expect(screen.getByText('+₹2,000')).toBeInTheDocument();
    expect(screen.getByText(/8\.51%/)).toBeInTheDocument();
  });

  test('AgpSourceBadge distinguishes simulated from live', () => {
    const { rerender } = render(<AgpSourceBadge source="e-NAM Ref (Demo)" isSimulated />);
    expect(screen.getByText(/Simulated/i)).toBeInTheDocument();

    rerender(<AgpSourceBadge source="live" isSimulated={false} />);
    expect(screen.getByText(/Live Verified API/i)).toBeInTheDocument();
  });

  test('AgpAppShell mobile More drawer reveals secondary links and Sign Out', () => {
    const farmer = agpDemoStore.getRoleUser('farmer');
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AgpAppShell user={farmer} pageTitle="Farmer Dashboard" onLogout={vi.fn()}>
          <div>Workspace Body</div>
        </AgpAppShell>
      </MemoryRouter>,
    );

    const moreButton = screen.getByRole('button', { name: /more/i });
    fireEvent.click(moreButton);
    expect(screen.getByRole('dialog', { name: /more navigation routes/i })).toBeInTheDocument();
    expect(screen.getAllByText('Samples').length).toBeGreaterThan(0);
  });

  test('AgpAuthPage switches between Sign In and Register tabs and locks privileged registration', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AgpAuthProvider>
          <AgpAuthPage initialMode="login" />
        </AgpAuthProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /open demo sandbox/i })).toHaveAttribute('href','/demo');
    fireEvent.click(screen.getByRole('tab', { name: /register/i }));
    expect(screen.getByText('Create AgriProfit Account')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /government buyer/i })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /hub manager/i })).toBeDisabled();
    expect(screen.queryByRole('radio', { name: /admin/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /sign in/i }));
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });
});

describe('End-to-end contract demo workflow', () => {
  test('supports full B2B order lifecycle, hub safety guard, and verified two-way ratings', () => {
    const farmer = agpDemoStore.getRoleUser('farmer');
    const buyer = agpDemoStore.getRoleUser('wholesaler');
    const partner = agpDemoStore.getRoleUser('deliveryPartner');

    const listing = agpDemoStore.createListing(farmer, {
      cropName: 'Test Soyabean',
      category: 'Pulses',
      batchCode: 'LOT-999',
      qualityGrade: 'Grade A',
      availableKg: 1000,
      pricePerKgPaise: 5000,
      district: 'Nashik',
      state: 'Maharashtra',
    });

    // Oversell rejected
    expect(() =>
      agpDemoStore.createOrder(buyer, {
        listingId: listing.id,
        quantityKg: 1500,
        destination: { label: 'Pune Yard', district: 'Pune', state: 'Maharashtra' },
      }),
    ).toThrow(/exceeds available stock/i);

    const order = agpDemoStore.createOrder(buyer, {
      listingId: listing.id,
      quantityKg: 500,
      destination: { label: 'Pune Yard', district: 'Pune', state: 'Maharashtra' },
    });
    expect(order.status).toBe('pending');
    expect(agpDemoStore.getListingById(listing.id).availableKg).toBe(500);

    const quote = agpDemoStore.getOrderRouteOptions(order.id);
    const direct = quote.options.find(option => option.routeType === 'direct' && option.feasible);
    expect(direct.grossPaise).toBe(order.totalPaise);
    expect(() => agpDemoStore.transitionOrder(order.id, 'confirm', { optionId: 'missing' })).toThrow(/no feasible route/i);
    const confirmed = agpDemoStore.transitionOrder(order.id, 'confirm', {
      optionId: direct.id,
    });
    expect(confirmed.status).toBe('confirmed');
    const job = confirmed.jobs[0];
    expect(job.status).toBe('available');

    // Accept + double-accept guard
    const accepted = agpDemoStore.acceptDeliveryJob(partner, job.id);
    expect(accepted.status).toBe('accepted');
    expect(() => agpDemoStore.acceptDeliveryJob(partner, job.id)).toThrow(/already been accepted/i);

    agpDemoStore.updateJobStatus(job.id, 'pickedUp');
    agpDemoStore.updateJobStatus(job.id, 'delivered');

    const completed = agpDemoStore.transitionOrder(order.id, 'complete');
    expect(completed.status).toBe('completed');
    expect(completed.settlementStatus).toBe('simulated');

    // Review + duplicate review guard
    agpDemoStore.createReview(buyer, {
      orderId: order.id,
      recipientId: farmer.id,
      contextKey: order.id,
      stars: 5,
      comment: 'Great lot',
    });
    expect(() =>
      agpDemoStore.createReview(buyer, {
        orderId: order.id,
        recipientId: farmer.id,
        contextKey: order.id,
        stars: 4,
      }),
    ).toThrow(/already submitted/i);

    // Rejected hub inventory cannot be dispatched
    agpDemoStore.hubReceive({
      orderId: 'ord-bad-qc',
      quantityKg: 400,
      qualityStatus: 'rejected',
    });
    expect(() => agpDemoStore.hubDispatch({ orderId: 'ord-bad-qc' })).toThrow(/blocked/i);
  });
});
