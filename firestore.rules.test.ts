/**
 * Phase 0 TDD Security Rules Specification Tests ("Dirty Dozen")
 * Verifies that all 12 adversarial payloads are rejected with PERMISSION_DENIED
 * when executed against the Firebase Emulator Suite (`@firebase/rules-unit-testing`).
 */
import { readFileSync } from 'fs';

// Note: Designed for @firebase/rules-unit-testing in Firebase Emulator CI
export interface RulesTestCase {
  id: number;
  name: string;
  actor: { uid: string; email: string; email_verified: boolean; role?: 'admin' | 'broker'; brokerName?: string } | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const RULES_SOURCE = () => readFileSync('firestore.rules', 'utf8');

export const DIRTY_DOZEN_TESTS: RulesTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Lead Scraping',
    actor: null,
    operation: 'list',
    path: '/leads',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    actor: { uid: 'spoof-1', email: 'joelsantanaimoveis@gmail.com', email_verified: false },
    operation: 'list',
    path: '/leads',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Privilege Escalation via Self-Signup',
    actor: { uid: 'broker-1', email: 'attacker@imob.com', email_verified: true },
    operation: 'create',
    path: '/users/broker-1',
    payload: {
      uid: 'broker-1',
      email: 'attacker@imob.com',
      displayName: 'Attacker',
      role: 'admin',
      active: true,
      createdAt: '2026-12-08T10:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Privilege Escalation via Profile Update',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'update',
    path: '/users/broker-1',
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'PII Leak Across Users',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'get',
    path: '/users/broker-2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field / Plaintext Password Injection',
    actor: { uid: 'admin-1', email: 'joelsantanaimoveis@gmail.com', email_verified: true, role: 'admin' },
    operation: 'create',
    path: '/users/broker-3',
    payload: {
      uid: 'broker-3',
      email: 'ana@imob.com',
      displayName: 'Ana Souza',
      role: 'broker',
      active: true,
      createdAt: '2026-12-08T10:00:00Z',
      customPassword: 'plaintext-secret',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Unscoped Lead List Query by Broker',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'list',
    path: '/leads',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Cross-Broker Lead Hijack',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'create',
    path: '/leads/lead-hijack-1',
    payload: {
      id: 'lead-hijack-1',
      clientName: 'Cliente',
      clientPhone: '11999999999',
      brokerName: 'Ana Souza',
      development: 'Vista Verde',
      status: 'lead',
      createdAt: '2026-12-08T10:00:00Z',
      updatedAt: '2026-12-08T10:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Bypass on Closed Sale',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'update',
    path: '/leads/lead-sold-1',
    payload: { status: 'lead', updatedAt: '2026-12-08T11:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID Poisoning Attack',
    actor: { uid: 'admin-1', email: 'joelsantanaimoveis@gmail.com', email_verified: true, role: 'admin' },
    operation: 'create',
    path: `/leads/${'A'.repeat(200)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Distribution Config Tampering by Broker',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'get',
    path: '/distribution_settings/global_settings',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning on Allowed Key (Oversized String)',
    actor: { uid: 'broker-1', email: 'carlos@imob.com', email_verified: true, role: 'broker', brokerName: 'Carlos Silva' },
    operation: 'update',
    path: '/leads/lead-carlos-1',
    payload: { notes: 'x'.repeat(5000), updatedAt: '2026-12-08T11:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
