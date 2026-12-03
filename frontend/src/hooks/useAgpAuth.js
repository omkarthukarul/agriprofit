import { useContext } from 'react';
import { AgpAuthContext } from '../context/AgpAuthContext.jsx';

export function useAgpAuth() {
  const ctx = useContext(AgpAuthContext);
  if (!ctx) {
    throw new Error('useAgpAuth must be used inside AgpAuthProvider');
  }
  return ctx;
}
