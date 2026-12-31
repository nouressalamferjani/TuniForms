import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  CarrierId,
  FORM_REWARD_XP,
  FormAnswer,
  FormCategory,
  FormMode,
  FormQuestion,
  FormResponse,
  FormStatus,
  REDEEM_CREDIT_TND,
  REDEEM_THRESHOLD_XP,
  RedemptionRequest,
  safeId,
  sanitizeStr,
  StudentForm,
  TUNISIAN_PHONE_REGEX,
  UserProfile,
  UserRole,
  WELCOME_BONUS_XP,
  XpTransaction,
} from '../types';

function sortByCreatedDesc<T extends { createdAt?: Timestamp | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? a.createdAt.toMillis() : Date.now();
    const tB = b.createdAt ? b.createdAt.toMillis() : Date.now();
    return tB - tA;
  });
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAP_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfileWithRole(
  user: User,
  role: UserRole
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const displayName = sanitizeStr(
      user.displayName || user.email?.split('@')[0] || 'Student',
      80
    );
    const email = sanitizeStr(user.email || '', 200);
    const photoURL = user.photoURL ? sanitizeStr(user.photoURL, 500) : '';

    const profilePayload: Record<string, unknown> = {
      uid: user.uid,
      email,
      displayName,
      role,
      xpBalance: WELCOME_BONUS_XP,
      totalEarnedXp: WELCOME_BONUS_XP,
      totalRedeemedXp: 0,
      formsCompleted: 0,
      welcomeBonusClaimed: true,
      lastEventId: 'welcome_bonus',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (photoURL) {
      profilePayload.photoURL = photoURL;
    }

    const txRef = doc(db, 'users', user.uid, 'transactions', 'welcome_bonus');
    const batch = writeBatch(db);
    batch.set(userRef, profilePayload);
    batch.set(txRef, {
      userId: user.uid,
      type: 'welcome_bonus',
      amount: WELCOME_BONUS_XP,
      referenceId: 'welcome_bonus',
      description: 'Welcome bonus awarded on first sign-in',
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    const createdSnap = await getDoc(userRef);
    return (
      (createdSnap.data() as UserProfile) || {
        uid: user.uid,
        email,
        displayName,
        role,
        ...(photoURL ? { photoURL } : {}),
        xpBalance: WELCOME_BONUS_XP,
        totalEarnedXp: WELCOME_BONUS_XP,
        totalRedeemedXp: 0,
        formsCompleted: 0,
        welcomeBonusClaimed: true,
        lastEventId: 'welcome_bonus',
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function setUserRoleOnce(uid: string, role: UserRole): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOpenForms(): Promise<StudentForm[]> {
  const path = 'forms';
  try {
    const q = query(collection(db, path), where('status', '==', 'open'), limit(60));
    const snap = await getDocs(q);
    const forms = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentForm, 'id'>) }));
    return sortByCreatedDesc(forms);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyForms(uid: string): Promise<StudentForm[]> {
  const path = 'forms';
  try {
    const q = query(collection(db, path), where('creatorId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const forms = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentForm, 'id'>) }));
    return sortByCreatedDesc(forms);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllFormsAdmin(): Promise<StudentForm[]> {
  const path = 'forms';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const forms = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentForm, 'id'>) }));
    return sortByCreatedDesc(forms);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyResponses(uid: string): Promise<FormResponse[]> {
  const path = 'responses';
  try {
    const q = query(collection(db, path), where('responderId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const responses = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FormResponse, 'id'>),
    }));
    return sortByCreatedDesc(responses);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchResponsesForForm(
  formId: string,
  creatorId: string
): Promise<FormResponse[]> {
  const path = 'responses';
  try {
    const q = query(
      collection(db, path),
      where('formId', '==', formId),
      where('formCreatorId', '==', creatorId),
      limit(100)
    );
    const snap = await getDocs(q);
    const responses = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<FormResponse, 'id'>),
    }));
    return sortByCreatedDesc(responses);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyTransactions(uid: string): Promise<XpTransaction[]> {
  const path = `users/${uid}/transactions`;
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<XpTransaction, 'id'>),
    }));
    return sortByCreatedDesc(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyRedemptions(uid: string): Promise<RedemptionRequest[]> {
  const path = 'redemptions';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RedemptionRequest, 'id'>),
    }));
    return sortByCreatedDesc(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRedemptionsAdmin(): Promise<RedemptionRequest[]> {
  const path = 'redemptions';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RedemptionRequest, 'id'>),
    }));
    return sortByCreatedDesc(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateFormInput {
  title: string;
  description: string;
  institution: string;
  category: FormCategory;
  formMode: FormMode;
  externalUrl: string;
  questions: FormQuestion[];
  estimatedMinutes: number;
  targetResponses: number;
}

export async function createStudentForm(
  user: User,
  input: CreateFormInput,
  isAdminFlag = false
): Promise<{ formId: string; status: FormStatus }> {
  const formId = safeId('frm');
  const path = `forms/${formId}`;
  const creatorName = sanitizeStr(user.displayName || user.email?.split('@')[0] || 'Student', 80);
  const initialStatus: FormStatus =
    input.formMode === 'external' && !isAdminFlag ? 'pending_review' : 'open';

  const sanitizedQuestions: FormQuestion[] = input.questions.slice(0, 15).map((q, idx) => ({
    id: `q${idx + 1}`,
    prompt: sanitizeStr(q.prompt, 240),
    type: q.type,
    required: Boolean(q.required),
    options:
      q.type === 'single_choice'
        ? q.options
            .map((o) => sanitizeStr(o, 120))
            .filter((o) => o.length > 0)
            .slice(0, 8)
        : [],
  }));

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'forms', formId), {
      title: sanitizeStr(input.title, 120),
      description: sanitizeStr(input.description, 600),
      institution: sanitizeStr(input.institution, 120),
      category: input.category,
      formMode: input.formMode,
      externalUrl: input.formMode === 'external' ? sanitizeStr(input.externalUrl, 400) : '',
      questions: input.formMode === 'native' ? sanitizedQuestions : [],
      estimatedMinutes: Math.max(1, Math.min(30, Math.round(input.estimatedMinutes))),
      rewardXp: FORM_REWARD_XP,
      creatorId: user.uid,
      creatorName,
      responseCount: 0,
      targetResponses: Math.max(5, Math.min(10000, Math.round(input.targetResponses))),
      status: initialStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { formId, status: initialStatus };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFormStatus(formId: string, status: FormStatus): Promise<void> {
  const path = `forms/${formId}`;
  try {
    await updateDoc(doc(db, 'forms', formId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudentForm(formId: string): Promise<void> {
  const path = `forms/${formId}`;
  try {
    await deleteDoc(doc(db, 'forms', formId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitFormResponse(
  user: User,
  profile: UserProfile,
  form: StudentForm,
  answers: FormAnswer[],
  externalConfirmed: boolean
): Promise<void> {
  const responseId = `${form.id}_${user.uid}`;
  const path = `responses/${responseId}`;
  const responderName = sanitizeStr(
    profile.displayName || user.displayName || user.email?.split('@')[0] || 'Responder',
    80
  );

  const sanitizedAnswers = answers.slice(0, 15).map((a) => ({
    questionId: sanitizeStr(a.questionId, 40),
    prompt: sanitizeStr(a.prompt, 240),
    value: sanitizeStr(a.value, 600),
  }));

  try {
    const batch = writeBatch(db);
    // 1. Create immutable response
    batch.set(doc(db, 'responses', responseId), {
      formId: form.id,
      formTitle: sanitizeStr(form.title, 120),
      formCreatorId: form.creatorId,
      responderId: user.uid,
      responderName,
      answers: sanitizedAnswers,
      externalConfirmed,
      xpAwarded: FORM_REWARD_XP,
      createdAt: serverTimestamp(),
    });

    // 2. Increment form response count by +1
    batch.update(doc(db, 'forms', form.id), {
      responseCount: form.responseCount + 1,
      updatedAt: serverTimestamp(),
    });

    // 3. Award +100 XP atomically to user profile
    batch.update(doc(db, 'users', user.uid), {
      xpBalance: profile.xpBalance + FORM_REWARD_XP,
      totalEarnedXp: profile.totalEarnedXp + FORM_REWARD_XP,
      formsCompleted: profile.formsCompleted + 1,
      lastEventId: form.id,
      updatedAt: serverTimestamp(),
    });

    // 4. Write immutable XP ledger entry
    batch.set(doc(db, 'users', user.uid, 'transactions', form.id), {
      userId: user.uid,
      type: 'form_reward',
      amount: FORM_REWARD_XP,
      referenceId: form.id,
      description: sanitizeStr(`Completed form: ${form.title}`, 180),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createRedemptionRequest(
  user: User,
  profile: UserProfile,
  carrier: CarrierId,
  rawPhone: string
): Promise<string> {
  const phoneNumber = rawPhone.replace(/\D/g, '');
  if (!TUNISIAN_PHONE_REGEX.test(phoneNumber)) {
    throw new Error('Please enter a valid 8-digit Tunisian mobile number starting with 2, 4, 5, or 9.');
  }
  if (profile.xpBalance < REDEEM_THRESHOLD_XP) {
    throw new Error(`You need at least ${REDEEM_THRESHOLD_XP.toLocaleString()} XP to redeem mobile credit.`);
  }

  const redemptionId = safeId('red');
  const path = `redemptions/${redemptionId}`;
  const carrierLabel =
    carrier === 'tunisie_telecom'
      ? 'Tunisie Telecom'
      : carrier === 'orange'
        ? 'Orange Tunisie'
        : 'Ooredoo Tunisie';

  try {
    const batch = writeBatch(db);
    // 1. Create PII-restricted redemption request
    batch.set(doc(db, 'redemptions', redemptionId), {
      userId: user.uid,
      userEmail: sanitizeStr(user.email || profile.email, 200),
      userName: sanitizeStr(profile.displayName || user.displayName || 'Student', 80),
      carrier,
      phoneNumber,
      xpSpent: REDEEM_THRESHOLD_XP,
      creditAmountTnd: REDEEM_CREDIT_TND,
      status: 'pending',
      fulfillmentNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. Atomically deduct 5,000 XP
    batch.update(doc(db, 'users', user.uid), {
      xpBalance: profile.xpBalance - REDEEM_THRESHOLD_XP,
      totalRedeemedXp: profile.totalRedeemedXp + REDEEM_THRESHOLD_XP,
      lastEventId: redemptionId,
      updatedAt: serverTimestamp(),
    });

    // 3. Immutable ledger entry
    batch.set(doc(db, 'users', user.uid, 'transactions', redemptionId), {
      userId: user.uid,
      type: 'redemption',
      amount: -REDEEM_THRESHOLD_XP,
      referenceId: redemptionId,
      description: sanitizeStr(`${REDEEM_CREDIT_TND} TND ${carrierLabel} top-up (+216 ${phoneNumber})`, 180),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return redemptionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function adminUpdateRedemption(
  redemption: RedemptionRequest,
  decision: 'fulfilled' | 'rejected',
  fulfillmentNote: string
): Promise<void> {
  const path = `redemptions/${redemption.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'redemptions', redemption.id), {
      status: decision,
      fulfillmentNote: sanitizeStr(fulfillmentNote, 240),
      updatedAt: serverTimestamp(),
    });

    if (decision === 'rejected') {
      const userSnap = await getDoc(doc(db, 'users', redemption.userId));
      if (userSnap.exists()) {
        const target = userSnap.data() as UserProfile;
        const refundTxId = safeId('ref');
        batch.update(doc(db, 'users', redemption.userId), {
          xpBalance: target.xpBalance + REDEEM_THRESHOLD_XP,
          totalRedeemedXp: Math.max(0, target.totalRedeemedXp - REDEEM_THRESHOLD_XP),
          lastEventId: refundTxId,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'users', redemption.userId, 'transactions', refundTxId), {
          userId: redemption.userId,
          type: 'redemption',
          amount: REDEEM_THRESHOLD_XP,
          referenceId: redemption.id,
          description: sanitizeStr(`Refunded rejected top-up request`, 180),
          createdAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedSampleForms(user: User): Promise<number> {
  const samples: CreateFormInput[] = [
    {
      title: 'Hybrid Learning Satisfaction in Tunisian Universities',
      description:
        'A master thesis survey exploring how engineering and business students experience recorded lectures compared to in-person seminars.',
      institution: 'INSAT Tunis',
      category: 'Academic',
      formMode: 'native',
      externalUrl: '',
      estimatedMinutes: 3,
      targetResponses: 120,
      questions: [
        {
          id: 'q1',
          prompt: 'Which study format helps you retain course material best?',
          type: 'single_choice',
          required: true,
          options: ['In-person lectures', 'Recorded video sessions', 'Hybrid mix of both', 'Small lab workshops'],
        },
        {
          id: 'q2',
          prompt: 'Rate your satisfaction with online exam scheduling this semester.',
          type: 'rating',
          required: true,
          options: [],
        },
        {
          id: 'q3',
          prompt: 'What single improvement would help your department most?',
          type: 'short_text',
          required: true,
          options: [],
        },
      ],
    },
    {
      title: 'Mobile Data & Student Telecom Habits in Tunisia',
      description:
        'Final-year marketing project analyzing prepaid mobile bundles, monthly data consumption, and campus Wi-Fi reliability.',
      institution: 'IHEC Carthage',
      category: 'Technology',
      formMode: 'native',
      externalUrl: '',
      estimatedMinutes: 2,
      targetResponses: 150,
      questions: [
        {
          id: 'q1',
          prompt: 'Which Tunisian mobile operator is your primary SIM?',
          type: 'single_choice',
          required: true,
          options: ['Tunisie Telecom', 'Orange Tunisie', 'Ooredoo Tunisie'],
        },
        {
          id: 'q2',
          prompt: 'Average monthly mobile budget in TND?',
          type: 'single_choice',
          required: true,
          options: ['Under 10 DT', '10 to 20 DT', '20 to 35 DT', 'More than 35 DT'],
        },
        {
          id: 'q3',
          prompt: 'Rate campus Wi-Fi reliability for downloading lecture PDFs.',
          type: 'rating',
          required: true,
          options: [],
        },
      ],
    },
    {
      title: 'Campus Cafeteria Affordability & Nutrition Poll',
      description:
        'Student council research gathering feedback on meal pricing, wait times between classes, and healthier lunch options.',
      institution: 'Faculté des Sciences de Tunis',
      category: 'Campus Life',
      formMode: 'native',
      externalUrl: '',
      estimatedMinutes: 2,
      targetResponses: 80,
      questions: [
        {
          id: 'q1',
          prompt: 'How often do you eat at the university restaurant or cafeteria?',
          type: 'single_choice',
          required: true,
          options: ['Daily', '3–4 times per week', 'Once a week', 'Rarely'],
        },
        {
          id: 'q2',
          prompt: 'Rate overall meal freshness and variety.',
          type: 'rating',
          required: true,
          options: [],
        },
        {
          id: 'q3',
          prompt: 'Suggest one affordable snack or meal you would like added.',
          type: 'short_text',
          required: false,
          options: [],
        },
      ],
    },
    {
      title: 'Freelancing & Remote Internships Readiness Survey',
      description:
        'Collecting student perspectives on paid remote internships, portfolio building, and international payment hurdles from Tunisia.',
      institution: 'ENIS Sfax',
      category: 'Business',
      formMode: 'native',
      externalUrl: '',
      estimatedMinutes: 3,
      targetResponses: 100,
      questions: [
        {
          id: 'q1',
          prompt: 'Have you completed a freelance task or remote internship while studying?',
          type: 'single_choice',
          required: true,
          options: ['Yes, paid work', 'Yes, unpaid experience', 'Not yet, actively looking', 'No plans right now'],
        },
        {
          id: 'q2',
          prompt: 'What is the biggest barrier for Tunisian students seeking remote work?',
          type: 'long_text',
          required: true,
          options: [],
        },
      ],
    },
    {
      title: 'Exam Season Sleep & Stress Management Study',
      description:
        'Anonymous psychology undergraduate questionnaire assessing average sleep hours and study breaks during final exams.',
      institution: 'ISSHT Tunis',
      category: 'Health',
      formMode: 'native',
      externalUrl: '',
      estimatedMinutes: 2,
      targetResponses: 100,
      questions: [
        {
          id: 'q1',
          prompt: 'How many hours do you typically sleep during exam week?',
          type: 'single_choice',
          required: true,
          options: ['Less than 5 hours', '5 to 6 hours', '6 to 7 hours', '7 or more hours'],
        },
        {
          id: 'q2',
          prompt: 'Rate your overall stress level during finals (1 low, 5 high).',
          type: 'rating',
          required: true,
          options: [],
        },
      ],
    },
  ];

  const batch = writeBatch(db);
  const creatorName = sanitizeStr(user.displayName || user.email?.split('@')[0] || 'Student', 80);

  for (const sample of samples) {
    const formId = safeId('frm');
    batch.set(doc(db, 'forms', formId), {
      title: sample.title,
      description: sample.description,
      institution: sample.institution,
      category: sample.category,
      formMode: sample.formMode,
      externalUrl: '',
      questions: sample.questions,
      estimatedMinutes: sample.estimatedMinutes,
      rewardXp: FORM_REWARD_XP,
      creatorId: user.uid,
      creatorName,
      responseCount: 0,
      targetResponses: sample.targetResponses,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return samples.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'forms');
  }
}
