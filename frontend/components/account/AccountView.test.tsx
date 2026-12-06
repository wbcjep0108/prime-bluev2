// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AccountView from './AccountView';
import type { AuthResult, SessionResult } from '../../lib/auth/types';

const { navigateTo, routerReplace, getCurrentUserMock, submitLogoutMock } = vi.hoisted(() => ({
  navigateTo: vi.fn(),
  routerReplace: vi.fn(),
  getCurrentUserMock: vi.fn(),
  submitLogoutMock: vi.fn(),
}));

vi.mock('next/navigation', () => {
  const router = { replace: routerReplace };
  return { useRouter: () => router };
});

vi.mock('../TransitionProvider', () => ({
  usePageTransition: () => ({ navigateTo }),
}));
// The real Navbar samples the page with browser APIs that jsdom lacks.
vi.mock('../Navbar', () => ({ default: () => null }));
// No test may reach the network.
vi.mock('../../lib/auth/api', () => ({
  getCurrentUser: getCurrentUserMock,
  submitLogout: submitLogoutMock,
}));

afterEach(cleanup);
beforeEach(() => {
  navigateTo.mockClear();
  routerReplace.mockClear();
  getCurrentUserMock.mockReset();
  submitLogoutMock.mockReset();
});

const USER = { id: 'abc123', name: 'Jo Doe', email: 'jo@example.com' };

const loggedIn: SessionResult = { ok: true, user: USER };
const notLoggedIn: SessionResult = {
  ok: false,
  code: 'UNAUTHORIZED',
  message: 'Authentication required',
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('AccountView', () => {
  describe('loading', () => {
    it('shows a loading state, with no user data and no choices, until the server answers', async () => {
      const pending = deferred<SessionResult>();
      getCurrentUserMock.mockReturnValue(pending.promise);
      render(<AccountView />);

      expect(screen.getByRole('status').textContent).toMatch(/loading your account/i);
      expect(screen.queryByRole('button', { name: /log out/i })).toBeNull();
      expect(screen.queryByText(/not logged in/i)).toBeNull();
      expect(getCurrentUserMock).toHaveBeenCalledTimes(1);

      pending.resolve(loggedIn);
      await screen.findByText('Jo Doe');
      expect(screen.queryByRole('status')).toBeNull();
    });
  });

  describe('logged in', () => {
    beforeEach(() => getCurrentUserMock.mockResolvedValue(loggedIn));

    it('shows the name and email from the server and a Log out button', async () => {
      render(<AccountView />);

      expect(await screen.findByText('Jo Doe')).toBeTruthy();
      expect(screen.getByText('jo@example.com')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Log out' })).toBeTruthy();
      expect(screen.queryByText(/not logged in/i)).toBeNull();
    });

    it('logs out and goes to /login', async () => {
      submitLogoutMock.mockResolvedValue({ ok: true } satisfies AuthResult);
      render(<AccountView />);

      fireEvent.click(await screen.findByRole('button', { name: 'Log out' }));

      await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/login'));
      expect(submitLogoutMock).toHaveBeenCalledTimes(1);
      expect(navigateTo).toHaveBeenCalledTimes(1);
    });

    it('shows a logging-out state and ignores a second click', async () => {
      const pending = deferred<AuthResult>();
      submitLogoutMock.mockReturnValue(pending.promise);
      render(<AccountView />);

      fireEvent.click(await screen.findByRole('button', { name: 'Log out' }));

      const busy = await screen.findByRole('button', { name: /logging out/i });
      expect((busy as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(busy);
      expect(submitLogoutMock).toHaveBeenCalledTimes(1);

      pending.resolve({ ok: true });
      await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/login'));
    });

    it('still goes to /login when the session had already expired (401)', async () => {
      submitLogoutMock.mockResolvedValue(notLoggedIn);
      render(<AccountView />);

      fireEvent.click(await screen.findByRole('button', { name: 'Log out' }));

      await waitFor(() => expect(navigateTo).toHaveBeenCalledWith('/login'));
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('stays on the page and shows an error if logout could not reach the server', async () => {
      submitLogoutMock.mockResolvedValue({
        ok: false,
        code: 'NETWORK',
        message: 'Could not reach the server. Check your connection and try again.',
      } satisfies AuthResult);
      render(<AccountView />);

      fireEvent.click(await screen.findByRole('button', { name: 'Log out' }));

      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toMatch(/could not reach the server/i);
      expect(navigateTo).not.toHaveBeenCalled();
      expect((screen.getByRole('button', { name: 'Log out' }) as HTMLButtonElement).disabled).toBe(false);
    });
  });

  describe('logged out', () => {
    beforeEach(() => getCurrentUserMock.mockResolvedValue(notLoggedIn));

    it('opens login directly without showing account details', async () => {
      render(<AccountView />);

      await waitFor(() => expect(routerReplace).toHaveBeenCalledWith('/login'));
      expect(screen.queryByText(USER.email)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Log out' })).toBeNull();
    });
  });

  describe('server unreachable', () => {
    it('does not claim you are logged out, and lets you try again', async () => {
      getCurrentUserMock.mockResolvedValueOnce({
        ok: false,
        code: 'NETWORK',
        message: 'Could not reach the server. Check your connection and try again.',
      } satisfies SessionResult);
      render(<AccountView />);

      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toMatch(/could not reach the server/i);
      expect(routerReplace).not.toHaveBeenCalled();
      expect(screen.getByRole('heading', { name: 'Connection unavailable' })).toBeTruthy();

      getCurrentUserMock.mockResolvedValueOnce(loggedIn);
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

      expect(await screen.findByText('Jo Doe')).toBeTruthy();
      expect(getCurrentUserMock).toHaveBeenCalledTimes(2);
    });

    it('shows an offline message without redirecting to login', async () => {
      getCurrentUserMock.mockResolvedValue({ ok: false, code: 'OFFLINE', message: 'Check your internet connection, then try again.' } satisfies SessionResult);
      render(<AccountView />);
      expect(await screen.findByRole('heading', { name: 'You’re offline' })).toBeTruthy();
      expect(routerReplace).not.toHaveBeenCalled();
    });

    it('shows a separate error when the account service responds with a server error', async () => {
      getCurrentUserMock.mockResolvedValue({
        ok: false,
        code: 'SERVER',
        message: 'Something went wrong on our side. Please try again.',
      } satisfies SessionResult);
      render(<AccountView />);

      expect(await screen.findByRole('heading', { name: 'Account service unavailable' })).toBeTruthy();
      expect(routerReplace).not.toHaveBeenCalled();
    });
  });
});
