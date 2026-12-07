import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WhatsappCentral from '@/pages/WhatsappCentral';
import { whatsappRequest } from '@/lib/whatsapp';

vi.mock('@/lib/whatsapp', () => ({ whatsappRequest: vi.fn() }));
vi.mock('@/hooks/useProfile', () => ({ useProfile: () => ({ isMaster: true, isAdmin: true, loading: false }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ signOut: vi.fn() }) }));
vi.mock('@/components/DashboardSidebar', () => ({ DashboardSidebar: () => null }));

const request = vi.mocked(whatsappRequest);
const snapshot = {
  checkedAt: '2026-12-07T20:00:00Z',
  instance: 'financeiro new vox',
  connection: 'close',
  webhook: { checked: true, enabled: true, targetMatches: true, messagesEventEnabled: true, route: 'direct' },
  reception: { available: true, messages24h: 0, lastMessageAt: null },
  groups: [],
  groupsAvailable: true,
};
function renderCentral() {
  const client = new QueryClient();
  return render(<QueryClientProvider client={client}><WhatsappCentral /></QueryClientProvider>);
}
describe('Reconexão do WhatsApp central', () => {
  beforeEach(() => request.mockReset());

  it('shows the pairing QR and clears it once the provider reports the official account connected', async () => {
    const qr = 'data:image/png;base64,aGVsbG8=';
    request.mockImplementation(async (_body, action) => action === 'connect' ? { connected: false, qr } : snapshot);
    renderCentral();

    fireEvent.click(await screen.findByRole('button', { name: 'Gerar QR de reconexão' }));
    expect(request).toHaveBeenCalledWith(undefined, 'connect');
    expect(await screen.findByRole('img', { name: /QR para reconectar/ })).toHaveAttribute('src', qr);

    request.mockResolvedValue({ ...snapshot, connection: 'open' });
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar diagnóstico' }));
    expect(await screen.findByText('Conectado', { exact: true })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('img', { name: /QR para reconectar/ })).not.toBeInTheDocument());
  });

  it('keeps the button available if the Evolution cannot produce a QR', async () => {
    request.mockImplementation(async (_body, action) => {
      if (action === 'connect') throw new Error('Tente novamente em instantes.');
      return snapshot;
    });
    renderCentral();

    fireEvent.click(await screen.findByRole('button', { name: 'Gerar QR de reconexão' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Tente novamente em instantes.');
    expect(screen.getByRole('button', { name: 'Gerar QR de reconexão' })).toBeEnabled();
  });
});
