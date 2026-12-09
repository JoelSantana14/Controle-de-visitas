import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import {
  Lead,
  BrokerItem,
  DevelopmentItem,
  OriginItem,
  TeamItem,
  PartnerAgencyItem,
  TaskItem,
  AppUser,
  DistributionRule,
  DistributionSettings,
  DistributionLog,
  INITIAL_DISTRIBUTION_RULES,
  INITIAL_DISTRIBUTION_SETTINGS,
  INITIAL_DISTRIBUTION_LOGS,
  INITIAL_BROKER_ITEMS,
  INITIAL_DEVELOPMENT_ITEMS,
  INITIAL_ORIGIN_ITEMS,
  INITIAL_TEAM_ITEMS,
  INITIAL_PARTNER_AGENCIES,
  INITIAL_TASKS,
} from '../types';
import { INITIAL_LEADS } from '../mockData';

// Error handler conforming to FirestoreErrorInfo requirement
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

function sanitizeLeadForWrite(lead: Lead): Record<string, any> {
  const cleaned = stripUndefined({
    ...lead,
    createdAt: lead.createdAt || new Date().toISOString(),
    updatedAt: lead.updatedAt || new Date().toISOString(),
  });
  const enumOptionalKeys = ['pastaStatus', 'creditStatus', 'rejectionReason', 'distributionStatus', 'distributionMode'];
  for (const key of enumOptionalKeys) {
    if (cleaned[key] === '') {
      delete cleaned[key];
    }
  }
  return cleaned;
}

function sanitizeBrokerForWrite(broker: BrokerItem): Record<string, any> {
  const cleaned = stripUndefined({
    ...broker,
    active: broker.active ?? true,
  });
  if (cleaned.dutyShift === '') delete cleaned.dutyShift;
  if (cleaned.dutyStatus === '') delete cleaned.dutyStatus;
  return cleaned;
}

function sanitizeTaskForWrite(task: TaskItem): Record<string, any> {
  const cleaned = stripUndefined({
    ...task,
    createdAt: task.createdAt || new Date().toISOString(),
  });
  if (cleaned.priority === '') delete cleaned.priority;
  return cleaned;
}

function sanitizeUserForWrite(user: AppUser): Record<string, any> {
  const copy = { ...user } as Record<string, any>;
  delete copy.customPassword;
  return stripUndefined(copy);
}

// Seed initial demo data only once when an authenticated verified admin opens an empty CRM
export async function seedInitialDataIfNeeded(isAdmin: boolean) {
  if (!isAdmin || !auth.currentUser?.emailVerified) return;

  try {
    const leadsSnap = await getDocs(query(collection(db, 'leads'), limit(1)));
    if (leadsSnap.empty) {
      for (const lead of INITIAL_LEADS) {
        await setDoc(doc(db, 'leads', lead.id), sanitizeLeadForWrite(lead));
      }
    }
    const brokersSnap = await getDocs(query(collection(db, 'brokers'), limit(1)));
    if (brokersSnap.empty) {
      for (const b of INITIAL_BROKER_ITEMS) {
        await setDoc(doc(db, 'brokers', b.id), sanitizeBrokerForWrite(b));
      }
    }
    const devsSnap = await getDocs(query(collection(db, 'developments'), limit(1)));
    if (devsSnap.empty) {
      for (const d of INITIAL_DEVELOPMENT_ITEMS) {
        await setDoc(doc(db, 'developments', d.id), stripUndefined(d));
      }
    }
    const originsSnap = await getDocs(query(collection(db, 'origins'), limit(1)));
    if (originsSnap.empty) {
      for (const o of INITIAL_ORIGIN_ITEMS) {
        await setDoc(doc(db, 'origins', o.id), stripUndefined(o));
      }
    }
    const teamsSnap = await getDocs(query(collection(db, 'teams'), limit(1)));
    if (teamsSnap.empty) {
      for (const t of INITIAL_TEAM_ITEMS) {
        await setDoc(doc(db, 'teams', t.id), stripUndefined(t));
      }
    }
    const partnerSnap = await getDocs(query(collection(db, 'partner_agencies'), limit(1)));
    if (partnerSnap.empty) {
      for (const pa of INITIAL_PARTNER_AGENCIES) {
        await setDoc(doc(db, 'partner_agencies', pa.id), stripUndefined(pa));
      }
    }
    const tasksSnap = await getDocs(query(collection(db, 'tasks'), limit(1)));
    if (tasksSnap.empty) {
      for (const task of INITIAL_TASKS) {
        await setDoc(doc(db, 'tasks', task.id), sanitizeTaskForWrite(task));
      }
    }
    const rulesSnap = await getDocs(query(collection(db, 'distribution_rules'), limit(1)));
    if (rulesSnap.empty) {
      for (const rule of INITIAL_DISTRIBUTION_RULES) {
        await setDoc(doc(db, 'distribution_rules', rule.id), stripUndefined(rule));
      }
    }
    const settingsSnap = await getDocs(query(collection(db, 'distribution_settings'), limit(1)));
    if (settingsSnap.empty) {
      await setDoc(doc(db, 'distribution_settings', 'global_settings'), stripUndefined(INITIAL_DISTRIBUTION_SETTINGS));
    }
    const logsSnap = await getDocs(query(collection(db, 'distribution_logs'), limit(1)));
    if (logsSnap.empty) {
      for (const log of INITIAL_DISTRIBUTION_LOGS) {
        await setDoc(doc(db, 'distribution_logs', log.id), stripUndefined(log));
      }
    }
  } catch (error) {
    console.error('Error seeding initial data:', error);
  }
}

export const firestoreService = {
  // Subscriptions (Real-time onSnapshot with server-enforced query scoping and limits)
  subscribeLeads(
    isAdmin: boolean,
    brokerName: string,
    callback: (leads: Lead[]) => void,
    onError?: (err: any) => void
  ) {
    const path = 'leads';
    const q = isAdmin
      ? query(collection(db, path), limit(200))
      : query(collection(db, path), where('brokerName', '==', brokerName), limit(200));

    return onSnapshot(
      q,
      (snapshot) => {
        const items: Lead[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as Lead);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  subscribeBrokers(
    isAdmin: boolean,
    brokerName: string,
    callback: (brokers: BrokerItem[]) => void,
    onError?: (err: any) => void
  ) {
    const path = 'brokers';
    const q = isAdmin
      ? query(collection(db, path), limit(200))
      : query(collection(db, path), where('name', '==', brokerName), limit(10));

    return onSnapshot(
      q,
      (snapshot) => {
        const items: BrokerItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as BrokerItem);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  subscribeDevelopments(callback: (devs: DevelopmentItem[]) => void, onError?: (err: any) => void) {
    const path = 'developments';
    return onSnapshot(
      query(collection(db, path), limit(200)),
      (snapshot) => {
        const items: DevelopmentItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as DevelopmentItem);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  subscribeOrigins(callback: (origins: OriginItem[]) => void, onError?: (err: any) => void) {
    const path = 'origins';
    return onSnapshot(
      query(collection(db, path), limit(200)),
      (snapshot) => {
        const items: OriginItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as OriginItem);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  subscribeTeams(callback: (teams: TeamItem[]) => void, onError?: (err: any) => void) {
    const path = 'teams';
    return onSnapshot(
      query(collection(db, path), limit(200)),
      (snapshot) => {
        const items: TeamItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as TeamItem);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  subscribePartnerAgencies(callback: (agencies: PartnerAgencyItem[]) => void, onError?: (err: any) => void) {
    const path = 'partner_agencies';
    return onSnapshot(
      query(collection(db, path), limit(200)),
      (snapshot) => {
        const items: PartnerAgencyItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as PartnerAgencyItem);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  subscribeTasks(
    isAdmin: boolean,
    brokerName: string,
    callback: (tasks: TaskItem[]) => void,
    onError?: (err: any) => void
  ) {
    const path = 'tasks';
    const q = isAdmin
      ? query(collection(db, path), limit(200))
      : query(collection(db, path), where('assignedTo', '==', brokerName), limit(200));

    return onSnapshot(
      q,
      (snapshot) => {
        const items: TaskItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as TaskItem);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  // Mutations
  saveLead: async (lead: Lead) => {
    const path = `leads/${lead.id}`;
    try {
      await setDoc(doc(db, 'leads', lead.id), sanitizeLeadForWrite(lead));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deleteLead: async (leadId: string) => {
    const path = `leads/${leadId}`;
    try {
      await deleteDoc(doc(db, 'leads', leadId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  saveBroker: async (broker: BrokerItem) => {
    const path = `brokers/${broker.id}`;
    try {
      await setDoc(doc(db, 'brokers', broker.id), sanitizeBrokerForWrite(broker));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deleteBroker: async (brokerId: string) => {
    const path = `brokers/${brokerId}`;
    try {
      await deleteDoc(doc(db, 'brokers', brokerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  saveDevelopment: async (dev: DevelopmentItem) => {
    const path = `developments/${dev.id}`;
    try {
      await setDoc(doc(db, 'developments', dev.id), stripUndefined(dev));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deleteDevelopment: async (devId: string) => {
    const path = `developments/${devId}`;
    try {
      await deleteDoc(doc(db, 'developments', devId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  saveOrigin: async (origin: OriginItem) => {
    const path = `origins/${origin.id}`;
    try {
      await setDoc(doc(db, 'origins', origin.id), stripUndefined(origin));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deleteOrigin: async (originId: string) => {
    const path = `origins/${originId}`;
    try {
      await deleteDoc(doc(db, 'origins', originId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  saveTeam: async (team: TeamItem) => {
    const path = `teams/${team.id}`;
    try {
      await setDoc(doc(db, 'teams', team.id), stripUndefined(team));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deleteTeam: async (teamId: string) => {
    const path = `teams/${teamId}`;
    try {
      await deleteDoc(doc(db, 'teams', teamId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  savePartnerAgency: async (agency: PartnerAgencyItem) => {
    const path = `partner_agencies/${agency.id}`;
    try {
      await setDoc(doc(db, 'partner_agencies', agency.id), stripUndefined({
        ...agency,
        active: agency.active ?? true,
      }));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deletePartnerAgency: async (agencyId: string) => {
    const path = `partner_agencies/${agencyId}`;
    try {
      await deleteDoc(doc(db, 'partner_agencies', agencyId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  saveTask: async (task: TaskItem) => {
    const path = `tasks/${task.id}`;
    try {
      await setDoc(doc(db, 'tasks', task.id), sanitizeTaskForWrite(task));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
  deleteTask: async (taskId: string) => {
    const path = `tasks/${taskId}`;
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // Users management (Admin-only list)
  subscribeUsers(callback: (users: AppUser[]) => void, onError?: (err: any) => void) {
    const path = 'users';
    return onSnapshot(
      query(collection(db, path), limit(200)),
      (snapshot) => {
        const items: AppUser[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as AppUser);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  saveUser: async (user: AppUser) => {
    const path = `users/${user.uid}`;
    try {
      await setDoc(doc(db, 'users', user.uid), sanitizeUserForWrite(user), { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  deleteUser: async (userId: string) => {
    const path = `users/${userId}`;
    try {
      await deleteDoc(doc(db, 'users', userId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // Distribution Rules (Admin-only)
  subscribeDistributionRules(callback: (rules: DistributionRule[]) => void, onError?: (err: any) => void) {
    const path = 'distribution_rules';
    return onSnapshot(
      query(collection(db, path), limit(100)),
      (snapshot) => {
        const items: DistributionRule[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as DistributionRule);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  saveDistributionRule: async (rule: DistributionRule) => {
    const path = `distribution_rules/${rule.id}`;
    try {
      await setDoc(doc(db, 'distribution_rules', rule.id), stripUndefined(rule));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  deleteDistributionRule: async (ruleId: string) => {
    const path = `distribution_rules/${ruleId}`;
    try {
      await deleteDoc(doc(db, 'distribution_rules', ruleId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // Distribution Settings (Admin-only)
  subscribeDistributionSettings(callback: (settings: DistributionSettings) => void, onError?: (err: any) => void) {
    const path = 'distribution_settings/global_settings';
    return onSnapshot(
      doc(db, 'distribution_settings', 'global_settings'),
      (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.data() as DistributionSettings);
        } else {
          callback(INITIAL_DISTRIBUTION_SETTINGS);
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  saveDistributionSettings: async (settings: DistributionSettings) => {
    const path = 'distribution_settings/global_settings';
    try {
      await setDoc(doc(db, 'distribution_settings', 'global_settings'), stripUndefined(settings));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  // Distribution Logs (Admin-only)
  subscribeDistributionLogs(callback: (logs: DistributionLog[]) => void, onError?: (err: any) => void) {
    const path = 'distribution_logs';
    return onSnapshot(
      query(collection(db, path), limit(200)),
      (snapshot) => {
        const items: DistributionLog[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data() as DistributionLog);
        });
        callback(items);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (e) {
          if (onError) onError(e);
        }
      }
    );
  },

  saveDistributionLog: async (log: DistributionLog) => {
    const path = `distribution_logs/${log.id}`;
    try {
      await setDoc(doc(db, 'distribution_logs', log.id), stripUndefined(log));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
};
