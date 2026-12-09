import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: any) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => null,
  CircleMarker: ({ children }: any) => <div>{children}</div>,
  Polyline: () => null,
  Popup: ({ children }: any) => <div>{children}</div>,
}));
import { LandingPage } from '../pages/LandingPage';
import { AuthPage } from '../pages/AuthPage';
import { AuthProvider } from '../context/AuthContext';

describe('RescueSync AI Frontend Components', () => {
  it('renders LandingPage with 7-agent architecture and EOC CTA', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getAllByText(/RescueSync AI/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Seven-Agent Autonomous Coordination Network/i)).toBeDefined();
    expect(screen.getByText(/Launch Emergency Operations Center/i)).toBeDefined();
  });

  it('renders AuthPage with Sign In and demo accounts', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <AuthPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/EOC Command Sign In/i)).toBeDefined();
    expect(screen.getByText(/Seeded Demo Accounts/i)).toBeDefined();
  });
});
