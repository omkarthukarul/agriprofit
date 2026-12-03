/**
 * AgriProfit authentication context.
 * Purpose: manage bearer token (memory + sessionStorage), current private user,
 * role-based session state, live login/register, profile reload/update and
 * explicit non-persistent Demo Sandbox mode.
 */

import { createContext, useCallback, useEffect, useState } from 'react';
import { agpApiRequest, agpGetAuthToken, agpSetAuthToken } from '../services/agpApiRequest.js';
import {
  agpFetchMe,
  agpLogin,
  agpRegister,
  agpUpdateMyProfile,
} from '../services/agpPlatformService.js';
import { agpDemoStore } from '../mocks/agpDemoStore.js';

export const AgpAuthContext = createContext(null);

const AGP_TOKEN_KEY = 'agp_auth_token';
const AGP_DEMO_ROLE_KEY = 'agp_demo_role';

function agpSaveSessionToken(token) {
  agpSetAuthToken(token);
  try {
    if (token) {
      sessionStorage.setItem(AGP_TOKEN_KEY, token);
      sessionStorage.removeItem(AGP_DEMO_ROLE_KEY);
    } else {
      sessionStorage.removeItem(AGP_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function AgpAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isDemoSession, setIsDemoSession] = useState(false);
  const [authStatus, setAuthStatus] = useState('checking');
  const [dataSource, setDataSource] = useState('live');

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      let savedToken = null;
      let savedDemoRole = null;
      try {
        savedToken = sessionStorage.getItem(AGP_TOKEN_KEY);
        savedDemoRole = sessionStorage.getItem(AGP_DEMO_ROLE_KEY);
      } catch {
        savedToken = null;
      }

      if (savedDemoRole) {
        if (!active) return;
        const demoUser = agpDemoStore.getRoleUser(savedDemoRole);
        setUser(demoUser);
        setIsDemoSession(true);
        setDataSource('demo-mock');
        setAuthStatus('authenticated');
        return;
      }

      if (!savedToken) {
        if (!active) return;
        setAuthStatus('unauthenticated');
        return;
      }

      agpSetAuthToken(savedToken);
      try {
        const me = await agpFetchMe();
        if (!active) return;
        setUser(me);
        setIsDemoSession(false);
        setDataSource('live');
        setAuthStatus('authenticated');
      } catch {
        if (!active) return;
        agpSaveSessionToken(null);
        setUser(null);
        setAuthStatus('unauthenticated');
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const result = await agpLogin({ email, password });
    agpSaveSessionToken(result.token);
    setUser(result.user);
    setIsDemoSession(false);
    setDataSource('live');
    setAuthStatus('authenticated');
    return result.user;
  }, []);

  const register = useCallback(async (payload) => {
    const result = await agpRegister(payload);
    agpSaveSessionToken(result.token);
    setUser(result.user);
    setIsDemoSession(false);
    setDataSource('live');
    setAuthStatus('authenticated');
    return result.user;
  }, []);

  const enterDemoMode = useCallback((role) => {
    agpSaveSessionToken(null);
    const demoUser = agpDemoStore.getRoleUser(role);
    try {
      sessionStorage.setItem(AGP_DEMO_ROLE_KEY, role);
    } catch {
      // ignore storage errors
    }
    setUser(demoUser);
    setIsDemoSession(true);
    setDataSource('demo-mock');
    setAuthStatus('authenticated');
    return demoUser;
  }, []);

  const logout = useCallback(() => {
    if (agpGetAuthToken()) {
      void agpApiRequest('/auth/logout', { method: 'POST', body: {} }).catch(() => {
        // Local logout still completes if the connection is unavailable.
      });
    }
    agpSaveSessionToken(null);
    try {
      sessionStorage.removeItem(AGP_DEMO_ROLE_KEY);
    } catch {
      // ignore storage errors
    }
    setUser(null);
    setIsDemoSession(false);
    setDataSource('live');
    setAuthStatus('unauthenticated');
  }, []);

  const updateProfile = useCallback(
    async (patch) => {
      const response = await agpUpdateMyProfile(patch, {
        isDemoSession,
        userId: user?.id,
      });
      setUser(response.data);
      return response.data;
    },
    [isDemoSession, user?.id],
  );

  const refreshUser = useCallback(async () => {
    if (isDemoSession && user?.role) {
      const demoUser = agpDemoStore.getRoleUser(user.role);
      setUser(demoUser);
      return demoUser;
    }
    const me = await agpFetchMe();
    setUser(me);
    return me;
  }, [isDemoSession, user?.role]);

  return (
    <AgpAuthContext.Provider
      value={{
        user,
        authStatus,
        isDemoSession,
        dataSource,
        setDataSource,
        login,
        register,
        enterDemoMode,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AgpAuthContext.Provider>
  );
}
