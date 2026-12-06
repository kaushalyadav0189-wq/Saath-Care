import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { sanitizeText, validateUploadFile } from '../lib/validation';
import {
  AccountStatus,
  ActivityLog,
  ADMIN_BOOTSTRAP_EMAIL,
  CareRequest,
  CareRequestStatus,
  CareRequestType,
  CareRequestUrgency,
  CombinedUserProfile,
  Consultation,
  FIELD_LIMITS,
  NotificationCategory,
  NotificationItem,
  ParentProfile,
  ParentRelationship,
  PlanTier,
  SupportedCity,
  ThemePreference,
  UserPrivateInfo,
  UserPublicProfile,
  UserRole,
  VisitReport,
  VisitType,
} from '../types/saathcare';

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export async function logActivity(
  actorUid: string,
  actorEmail: string | undefined,
  action: string,
  targetType: string,
  targetId?: string,
  details?: string
): Promise<void> {
  const logId = makeId('log');
  const path = `activityLogs/${logId}`;
  try {
    await setDoc(doc(db, 'activityLogs', logId), {
      actorUid,
      ...(actorEmail ? { actorEmail: sanitizeText(actorEmail, FIELD_LIMITS.emailMax) } : {}),
      action: sanitizeText(action, 80),
      targetType: sanitizeText(targetType, 60),
      ...(targetId ? { targetId: sanitizeText(targetId, 128) } : {}),
      ...(details ? { details: sanitizeText(details, 300) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Do not break user flow if audit logging fails, just surface structured diagnostic
    console.warn('Activity log skipped:', err);
  }
}

export async function createNotification(
  ownerId: string,
  title: string,
  message: string,
  category: NotificationCategory
): Promise<void> {
  const id = makeId('notif');
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      ownerId,
      title: sanitizeText(title, 120),
      message: sanitizeText(message, 400),
      category,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function syncUserProfileOnLogin(
  user: User,
  extra?: { fullName?: string; nriCountry?: string }
): Promise<CombinedUserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;

  let existingPublic: UserPublicProfile | null = null;
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      existingPublic = snap.data() as UserPublicProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  let existingPrivate: UserPrivateInfo | null = null;
  try {
    const pSnap = await getDoc(privateRef);
    if (pSnap.exists()) {
      existingPrivate = pSnap.data() as UserPrivateInfo;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  const displayName = sanitizeText(
    extra?.fullName || existingPublic?.displayName || user.displayName || user.email?.split('@')[0] || 'SaathCare Member',
    FIELD_LIMITS.displayNameMax
  );
  const photoURL = user.photoURL ? sanitizeText(user.photoURL, FIELD_LIMITS.photoURLMax) : existingPublic?.photoURL;

  if (!existingPublic) {
    const newPublic = {
      uid: user.uid,
      displayName,
      ...(photoURL ? { photoURL } : {}),
      role: 'user' as UserRole,
      accountStatus: 'active' as AccountStatus,
      ...(extra?.nriCountry ? { nriCountry: sanitizeText(extra.nriCountry, FIELD_LIMITS.nriCountryMax) } : {}),
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(userRef, newPublic);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    if (!existingPrivate) {
      try {
        await setDoc(privateRef, {
          uid: user.uid,
          email: sanitizeText(user.email || 'no-email@saathcare.in', FIELD_LIMITS.emailMax),
          emailReports: true,
          whatsappReports: true,
          emergencyAlerts: true,
          themePreference: 'light' as ThemePreference,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, privatePath);
      }
    }

    await createNotification(
      user.uid,
      'Welcome to SaathCare',
      user.emailVerified
        ? 'Your NRI family care account is ready. Add a parent profile in Bengaluru or request a 20-minute care consultation.'
        : 'Account created! Verify your email address to unlock parent profile creation and care requests.',
      user.emailVerified ? 'system' : 'verification'
    );

    await logActivity(user.uid, user.email || undefined, 'account_created', 'user', user.uid, `Registered ${displayName}`);
  } else {
    try {
      await updateDoc(userRef, {
        displayName,
        ...(photoURL ? { photoURL } : {}),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }

    if (!existingPrivate) {
      try {
        await setDoc(privateRef, {
          uid: user.uid,
          email: sanitizeText(user.email || 'no-email@saathcare.in', FIELD_LIMITS.emailMax),
          emailReports: true,
          whatsappReports: true,
          emergencyAlerts: true,
          themePreference: 'light' as ThemePreference,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, privatePath);
      }
    }
  }

  // Re-fetch authoritative documents
  try {
    const [freshPub, freshPriv] = await Promise.all([getDoc(userRef), getDoc(privateRef)]);
    return {
      publicProfile: freshPub.data() as UserPublicProfile,
      privateInfo: freshPriv.exists() ? (freshPriv.data() as UserPrivateInfo) : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function checkIsAdminUser(uid: string, email?: string | null, emailVerified?: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function updateUserProfileAndPrefs(
  uid: string,
  updates: {
    displayName: string;
    nriCountry?: string;
    phone?: string;
    whatsappNumber?: string;
    cityAbroad?: string;
    emailReports: boolean;
    whatsappReports: boolean;
    emergencyAlerts: boolean;
    themePreference: ThemePreference;
    email: string;
  }
): Promise<void> {
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: sanitizeText(updates.displayName, FIELD_LIMITS.displayNameMax),
      nriCountry: sanitizeText(updates.nriCountry || '', FIELD_LIMITS.nriCountryMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
      email: sanitizeText(updates.email, FIELD_LIMITS.emailMax),
      phone: sanitizeText(updates.phone || '', FIELD_LIMITS.phoneMax),
      whatsappNumber: sanitizeText(updates.whatsappNumber || '', FIELD_LIMITS.phoneMax),
      cityAbroad: sanitizeText(updates.cityAbroad || '', FIELD_LIMITS.cityAbroadMax),
      emailReports: updates.emailReports,
      whatsappReports: updates.whatsappReports,
      emergencyAlerts: updates.emergencyAlerts,
      themePreference: updates.themePreference,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
  }
}

export async function deleteUserAccountData(uid: string): Promise<void> {
  const privatePath = `users/${uid}/private/info`;
  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'private', 'info'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, privatePath);
  }
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export function subscribeParents(
  ownerId: string,
  onData: (parents: ParentProfile[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(
    collection(db, 'parents'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ParentProfile, 'id'>) })));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'parents');
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function createParentProfile(
  ownerId: string,
  input: {
    fullName: string;
    age: number;
    relationship: ParentRelationship;
    city: SupportedCity;
    neighborhood: string;
    address: string;
    phone: string;
    primaryConditions: string[];
    preferredHospital?: string;
    planTier: PlanTier;
  },
  actorEmail?: string
): Promise<string> {
  const id = makeId('par');
  const path = `parents/${id}`;
  const cleanConditions = input.primaryConditions
    .map((c) => sanitizeText(c, FIELD_LIMITS.conditionMax))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.conditionsCountMax);

  try {
    await setDoc(doc(db, 'parents', id), {
      ownerId,
      fullName: sanitizeText(input.fullName, FIELD_LIMITS.parentNameMax),
      age: Number(input.age),
      relationship: input.relationship,
      city: input.city,
      neighborhood: sanitizeText(input.neighborhood, FIELD_LIMITS.neighborhoodMax),
      address: sanitizeText(input.address, FIELD_LIMITS.addressMax),
      phone: sanitizeText(input.phone, 25),
      primaryConditions: cleanConditions,
      ...(input.preferredHospital
        ? { preferredHospital: sanitizeText(input.preferredHospital, FIELD_LIMITS.hospitalMax) }
        : {}),
      planTier: input.planTier,
      careStatus: 'onboarding',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(ownerId, actorEmail, 'parent_profile_created', 'parent', id, `Added ${input.fullName} in ${input.city}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateParentProfile(
  parentId: string,
  updates: {
    fullName: string;
    age: number;
    relationship: ParentRelationship;
    city: SupportedCity;
    neighborhood: string;
    address: string;
    phone: string;
    primaryConditions: string[];
    preferredHospital?: string;
    planTier: PlanTier;
  }
): Promise<void> {
  const path = `parents/${parentId}`;
  const cleanConditions = updates.primaryConditions
    .map((c) => sanitizeText(c, FIELD_LIMITS.conditionMax))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.conditionsCountMax);

  try {
    await updateDoc(doc(db, 'parents', parentId), {
      fullName: sanitizeText(updates.fullName, FIELD_LIMITS.parentNameMax),
      age: Number(updates.age),
      relationship: updates.relationship,
      city: updates.city,
      neighborhood: sanitizeText(updates.neighborhood, FIELD_LIMITS.neighborhoodMax),
      address: sanitizeText(updates.address, FIELD_LIMITS.addressMax),
      phone: sanitizeText(updates.phone, 25),
      primaryConditions: cleanConditions,
      preferredHospital: sanitizeText(updates.preferredHospital || '', FIELD_LIMITS.hospitalMax),
      planTier: updates.planTier,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteParentProfile(parentId: string): Promise<void> {
  const path = `parents/${parentId}`;
  try {
    await deleteDoc(doc(db, 'parents', parentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeCareRequests(
  ownerId: string,
  onData: (items: CareRequest[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(
    collection(db, 'careRequests'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CareRequest, 'id'>) })));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'careRequests');
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function createCareRequest(
  ownerId: string,
  input: {
    parentId: string;
    parentName: string;
    type: CareRequestType;
    title: string;
    description: string;
    scheduledDate: string;
    urgency: CareRequestUrgency;
  },
  actorEmail?: string
): Promise<string> {
  const id = makeId('req');
  const path = `careRequests/${id}`;
  try {
    await setDoc(doc(db, 'careRequests', id), {
      ownerId,
      parentId: input.parentId,
      parentName: sanitizeText(input.parentName, FIELD_LIMITS.parentNameMax),
      type: input.type,
      title: sanitizeText(input.title, FIELD_LIMITS.requestTitleMax),
      description: sanitizeText(input.description, FIELD_LIMITS.requestDescMax),
      scheduledDate: sanitizeText(input.scheduledDate, 40),
      urgency: input.urgency,
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification(
      ownerId,
      `Care Request Logged: ${sanitizeText(input.title, 70)}`,
      `Your ${input.type.replace('_', ' ')} request for ${input.parentName} is queued with our Bengaluru care desk.`,
      input.type === 'emergency_coordination' ? 'emergency' : 'request_update'
    );

    await logActivity(ownerId, actorEmail, 'care_request_created', 'careRequest', id, input.title);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cancelCareRequest(requestId: string): Promise<void> {
  const path = `careRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'careRequests', requestId), {
      status: 'cancelled' as CareRequestStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeVisitReports(
  ownerId: string,
  onData: (reports: VisitReport[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(
    collection(db, 'visitReports'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VisitReport, 'id'>) })));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'visitReports');
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function rateVisitReport(
  reportId: string,
  familyRating: number,
  parentRating: number
): Promise<void> {
  const path = `visitReports/${reportId}`;
  try {
    await updateDoc(doc(db, 'visitReports', reportId), {
      familyRating: Math.min(5, Math.max(1, Math.round(familyRating))),
      parentRating: Math.min(5, Math.max(1, Math.round(parentRating))),
      status: 'reviewed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadVisitPhoto(uid: string, file: File): Promise<string> {
  const validationError = validateUploadFile(file);
  if (validationError) {
    throw new Error(validationError);
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `visit-photos/${uid}/${Date.now()}_${safeName}`);
  const snap = await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(snap.ref);
}

export function subscribeNotifications(
  ownerId: string,
  onData: (items: NotificationItem[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(
    collection(db, 'notifications'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) })));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsRead(items: NotificationItem[]): Promise<void> {
  const unread = items.filter((i) => !i.read).slice(0, 25);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.forEach((n) => {
    batch.update(doc(db, 'notifications', n.id), { read: true });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'notifications');
  }
}

export function subscribeConsultations(
  ownerId: string,
  onData: (items: Consultation[]) => void,
  onError: (err: unknown) => void
) {
  const q = query(
    collection(db, 'consultations'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc'),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Consultation, 'id'>) })));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'consultations');
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function createConsultation(
  ownerId: string,
  input: {
    nriName: string;
    email: string;
    nriCountry: string;
    parentCity: SupportedCity;
    preferredSlot: string;
    notes?: string;
  }
): Promise<string> {
  const id = makeId('con');
  const path = `consultations/${id}`;
  try {
    await setDoc(doc(db, 'consultations', id), {
      ownerId,
      nriName: sanitizeText(input.nriName, FIELD_LIMITS.displayNameMax),
      email: sanitizeText(input.email, FIELD_LIMITS.emailMax),
      nriCountry: sanitizeText(input.nriCountry, FIELD_LIMITS.nriCountryMax),
      parentCity: input.parentCity,
      preferredSlot: sanitizeText(input.preferredSlot, 80),
      ...(input.notes ? { notes: sanitizeText(input.notes, FIELD_LIMITS.consultationNotesMax) } : {}),
      status: 'scheduled',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(ownerId, input.email, 'consultation_booked', 'consultation', id, `${input.parentCity} (${input.preferredSlot})`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Explicit user-triggered starter pilot scenario (runs only when clicked by the user, <= 4 docs).
 * Allows NRI users or evaluators to explore a realistic Bengaluru parent care loop in Firestore.
 */
export async function seedStarterPilotData(ownerId: string, actorEmail?: string): Promise<void> {
  const parentId = makeId('par');
  const reportId = makeId('rep');
  const reqId = makeId('req');

  try {
    await setDoc(doc(db, 'parents', parentId), {
      ownerId,
      fullName: 'Meenakshi & Raghavan Rao',
      age: 71,
      relationship: 'Both Parents',
      city: 'Bengaluru',
      neighborhood: 'Indiranagar 100ft Road',
      address: '42, 12th Main, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
      phone: '+91 98450 11223',
      primaryConditions: ['Hypertension', 'Type 2 Diabetes'],
      preferredHospital: 'Manipal Hospital Old Airport Road',
      planTier: 'standard_3499',
      assignedPartnerName: 'Ananya Hegde (Vetted Care Partner)',
      careStatus: 'onboarding',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'visitReports', reportId), {
      ownerId,
      parentId,
      parentName: 'Meenakshi & Raghavan Rao',
      partnerName: 'Ananya Hegde',
      visitDate: '2026-12-03',
      visitType: 'monthly_checkin',
      vitalsSummary: 'BP 128/80 mmHg · Fasting glucose 112 mg/dL · Both mobile and cheerful',
      prescriptionsChecked: true,
      rxIssueCaught: 'Noticed Telma-40 strip expiring in 6 days; coordinated 30-day refill with MedPlus Indiranagar.',
      summaryNotes:
        'Completed 45-minute morning check-in. Reviewed weekly pill organizer, verified blood pressure logbook, and confirmed upcoming cardiology follow-up at Manipal Hospital.',
      photoUrl: '/src/assets/images/care_partner_visit_1796571837301.jpg',
      status: 'published',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'careRequests', reqId), {
      ownerId,
      parentId,
      parentName: 'Meenakshi & Raghavan Rao',
      type: 'doctor_escort',
      title: 'Quarterly Cardiology Follow-up Escort',
      description: 'Door-to-door cab coordination, file check-in at OPD Desk 3, and post-consultation call with family in US.',
      scheduledDate: '2026-12-14',
      urgency: 'priority',
      status: 'requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await logActivity(ownerId, actorEmail, 'pilot_data_loaded', 'parent', parentId, 'Loaded Bengaluru pilot care loop');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `parents/${parentId}`);
  }
}

// -----------------------------------------------------------------------------
// Admin Operations (Requires verified Admin role in Firestore rules)
// -----------------------------------------------------------------------------
export interface AdminOverviewData {
  users: UserPublicProfile[];
  parents: ParentProfile[];
  careRequests: CareRequest[];
  visitReports: VisitReport[];
  consultations: Consultation[];
  activityLogs: ActivityLog[];
}

export async function adminFetchOverview(): Promise<AdminOverviewData> {
  try {
    const [uSnap, pSnap, rSnap, vSnap, cSnap, aSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'parents'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'careRequests'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'visitReports'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'consultations'), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(50))),
    ]);

    return {
      users: uSnap.docs.map((d) => d.data() as UserPublicProfile),
      parents: pSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ParentProfile, 'id'>) })),
      careRequests: rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CareRequest, 'id'>) })),
      visitReports: vSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VisitReport, 'id'>) })),
      consultations: cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Consultation, 'id'>) })),
      activityLogs: aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_overview');
  }
}

export async function adminUpdateUserAccount(
  targetUid: string,
  updates: { accountStatus?: AccountStatus; role?: UserRole },
  adminEmail?: string,
  adminUid?: string
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      ...(updates.accountStatus ? { accountStatus: updates.accountStatus } : {}),
      ...(updates.role ? { role: updates.role } : {}),
      updatedAt: serverTimestamp(),
    });
    if (updates.role === 'admin') {
      await setDoc(doc(db, 'admins', targetUid), {
        uid: targetUid,
        email: adminEmail || 'admin@saathcare.in',
        grantedAt: serverTimestamp(),
      });
    } else if (updates.role === 'user') {
      await deleteDoc(doc(db, 'admins', targetUid)).catch(() => {});
    }
    if (adminUid) {
      await logActivity(
        adminUid,
        adminEmail,
        'admin_user_updated',
        'user',
        targetUid,
        JSON.stringify(updates)
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateParentAssignment(
  parentId: string,
  updates: { careStatus: 'onboarding' | 'active' | 'paused'; assignedPartnerName: string },
  adminUid: string,
  adminEmail?: string
): Promise<void> {
  const path = `parents/${parentId}`;
  try {
    await updateDoc(doc(db, 'parents', parentId), {
      careStatus: updates.careStatus,
      assignedPartnerName: sanitizeText(updates.assignedPartnerName, 100),
      updatedAt: serverTimestamp(),
    });
    await logActivity(adminUid, adminEmail, 'parent_partner_assigned', 'parent', parentId, `${updates.careStatus} · ${updates.assignedPartnerName}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateCareRequestStatus(
  request: CareRequest,
  status: CareRequestStatus,
  partnerNotes: string,
  adminUid: string,
  adminEmail?: string
): Promise<void> {
  const path = `careRequests/${request.id}`;
  try {
    await updateDoc(doc(db, 'careRequests', request.id), {
      status,
      partnerNotes: sanitizeText(partnerNotes, FIELD_LIMITS.partnerNotesMax),
      updatedAt: serverTimestamp(),
    });
    await createNotification(
      request.ownerId,
      `Request Updated: ${request.title}`,
      `Status changed to ${status.replace('_', ' ')}. ${partnerNotes ? `Partner note: ${partnerNotes}` : ''}`.trim(),
      'request_update'
    );
    await logActivity(adminUid, adminEmail, 'care_request_updated', 'careRequest', request.id, `Status -> ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminPublishVisitReport(
  input: {
    ownerId: string;
    parentId: string;
    parentName: string;
    partnerName: string;
    visitDate: string;
    visitType: VisitType;
    vitalsSummary?: string;
    prescriptionsChecked: boolean;
    rxIssueCaught?: string;
    summaryNotes: string;
    photoUrl?: string;
  },
  adminUid: string,
  adminEmail?: string
): Promise<string> {
  const id = makeId('rep');
  const path = `visitReports/${id}`;
  try {
    await setDoc(doc(db, 'visitReports', id), {
      ownerId: input.ownerId,
      parentId: input.parentId,
      parentName: sanitizeText(input.parentName, FIELD_LIMITS.parentNameMax),
      partnerName: sanitizeText(input.partnerName, 100),
      visitDate: sanitizeText(input.visitDate, 40),
      visitType: input.visitType,
      ...(input.vitalsSummary ? { vitalsSummary: sanitizeText(input.vitalsSummary, FIELD_LIMITS.vitalsSummaryMax) } : {}),
      prescriptionsChecked: input.prescriptionsChecked,
      ...(input.rxIssueCaught ? { rxIssueCaught: sanitizeText(input.rxIssueCaught, FIELD_LIMITS.rxIssueCaughtMax) } : {}),
      summaryNotes: sanitizeText(input.summaryNotes, FIELD_LIMITS.summaryNotesMax),
      ...(input.photoUrl ? { photoUrl: sanitizeText(input.photoUrl, 600) } : {}),
      status: 'published',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification(
      input.ownerId,
      `New Visit Report for ${input.parentName}`,
      `${input.partnerName} completed a ${input.visitType.replace('_', ' ')} visit on ${input.visitDate}.`,
      'visit_report'
    );
    await logActivity(adminUid, adminEmail, 'visit_report_published', 'visitReport', id, `Published for ${input.parentName}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
