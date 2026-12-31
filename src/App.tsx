import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth, googleProvider, parseFriendlyError } from './firebase';
import {
  adminUpdateRedemption,
  checkIsAdmin,
  createRedemptionRequest,
  createStudentForm,
  CreateFormInput,
  createUserProfileWithRole,
  deleteStudentForm,
  fetchAllFormsAdmin,
  fetchAllRedemptionsAdmin,
  fetchMyForms,
  fetchMyRedemptions,
  fetchMyResponses,
  fetchMyTransactions,
  fetchOpenForms,
  fetchUserProfile,
  seedSampleForms,
  setUserRoleOnce,
  submitFormResponse,
  updateFormStatus,
} from './services/firestoreService';
import {
  CarrierId,
  FORM_CATEGORIES,
  FORM_REWARD_XP,
  FormAnswer,
  FormCategory,
  FormResponse,
  REDEEM_CREDIT_TND,
  REDEEM_THRESHOLD_XP,
  RedemptionRequest,
  StudentForm,
  UserProfile,
  UserRole,
  WELCOME_BONUS_XP,
  XpTransaction,
  formatDateShort,
  formatXp,
} from './types';
import { BrandWordmark } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingView } from './components/LandingView';
import { RoleSelectView } from './components/RoleSelectView';
import { FormResponderModal } from './components/FormResponderModal';
import { ResponsesViewerModal } from './components/ResponsesViewerModal';
import { SubmitFormSection } from './components/SubmitFormSection';
import { RedeemCreditSection } from './components/RedeemCreditSection';
import { AdminQueueSection } from './components/AdminQueueSection';
import { QrCodeModal } from './components/QrCodeModal';
import { Toast, ToastMessage } from './components/Toast';

type NavSection = 'overview' | 'browse' | 'submit' | 'my-forms' | 'redeem' | 'history' | 'admin';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview',
  browse: 'Browse Forms',
  submit: 'Submit Form',
  'my-forms': 'My Forms',
  redeem: 'Redeem Credit',
  history: 'XP History',
  admin: 'Admin Queue',
};

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsRoleSelection, setNeedsRoleSelection] = useState(false);
  const [preferredRole, setPreferredRole] = useState<UserRole | null>(null);
  const [roleSaving, setRoleSaving] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [openForms, setOpenForms] = useState<StudentForm[]>([]);
  const [myForms, setMyForms] = useState<StudentForm[]>([]);
  const [myResponses, setMyResponses] = useState<FormResponse[]>([]);
  const [transactions, setTransactions] = useState<XpTransaction[]>([]);
  const [redemptions, setRedemptions] = useState<RedemptionRequest[]>([]);
  const [adminRedemptions, setAdminRedemptions] = useState<RedemptionRequest[]>([]);
  const [adminForms, setAdminForms] = useState<StudentForm[]>([]);

  const [formsLoading, setFormsLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  // Browse filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FormCategory | 'All'>('All');
  const [showAnswered, setShowAnswered] = useState<'available' | 'all'>('all');

  // Modals & Toast
  const [activeFormModal, setActiveFormModal] = useState<StudentForm | null>(null);
  const [viewingResponsesForm, setViewingResponsesForm] = useState<StudentForm | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', title: string, detail?: string) => {
    setToast({ id: Date.now(), type, title, detail });
  }, []);

  const loadPublicForms = useCallback(async () => {
    setFormsLoading(true);
    try {
      const list = await fetchOpenForms();
      setOpenForms(list);
    } catch {
      setOpenForms([]);
    } finally {
      setFormsLoading(false);
    }
  }, []);

  const loadUserWorkspace = useCallback(
    async (currentUser: User, role: UserRole, adminFlag: boolean) => {
      setDataLoading(true);
      try {
        if (role === 'responder') {
          const [formsList, ownResponses, txs, reds] = await Promise.all([
            fetchOpenForms(),
            fetchMyResponses(currentUser.uid),
            fetchMyTransactions(currentUser.uid),
            fetchMyRedemptions(currentUser.uid),
          ]);
          setOpenForms(formsList);
          setMyResponses(ownResponses);
          setTransactions(txs);
          setRedemptions(reds);
        } else {
          const ownForms = await fetchMyForms(currentUser.uid);
          setMyForms(ownForms);
        }

        if (adminFlag) {
          const [allReds, allFrms] = await Promise.all([
            fetchAllRedemptionsAdmin(),
            fetchAllFormsAdmin(),
          ]);
          setAdminRedemptions(allReds);
          setAdminForms(allFrms);
        }
      } catch (err) {
        notify('error', 'Could not sync data', parseFriendlyError(err));
      } finally {
        setDataLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadPublicForms();
  }, [loadPublicForms]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setRoleError(null);
      if (!nextUser) {
        setProfile(null);
        setNeedsRoleSelection(false);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const [existingProfile, adminFlag] = await Promise.all([
          fetchUserProfile(nextUser.uid),
          checkIsAdmin(nextUser),
        ]);
        setIsAdmin(adminFlag);

        if (!existingProfile) {
          setProfile(null);
          setNeedsRoleSelection(true);
          return;
        }

        if (!existingProfile.role) {
          setProfile(existingProfile);
          setNeedsRoleSelection(true);
          return;
        }

        setProfile(existingProfile);
        setNeedsRoleSelection(false);
        setActiveNav(existingProfile.role === 'responder' ? 'browse' : 'my-forms');
        await loadUserWorkspace(nextUser, existingProfile.role, adminFlag);
      } catch (err) {
        setAuthError(parseFriendlyError(err));
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [loadUserWorkspace]);

  const handleSignIn = async (roleHint?: UserRole) => {
    if (roleHint) setPreferredRole(roleHint);
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(parseFriendlyError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleConfirmRole = async (chosenRole: UserRole) => {
    if (!user) return;
    setRoleSaving(true);
    setRoleError(null);
    try {
      let updatedProfile: UserProfile;
      if (!profile) {
        updatedProfile = await createUserProfileWithRole(user, chosenRole);
        if (chosenRole === 'responder') {
          notify(
            'success',
            `Welcome bonus awarded: +${WELCOME_BONUS_XP} XP`,
            'Answer student surveys to earn +100 XP each and unlock Tunisian mobile credit.'
          );
        } else {
          notify('success', 'Publisher workspace ready', 'Submit your student form to start collecting responses.');
        }
      } else {
        await setUserRoleOnce(user.uid, chosenRole);
        updatedProfile = { ...profile, role: chosenRole };
      }

      setProfile(updatedProfile);
      setNeedsRoleSelection(false);
      setActiveNav(chosenRole === 'responder' ? 'browse' : 'submit');
      await loadUserWorkspace(user, chosenRole, isAdmin);
    } catch (err) {
      setRoleError(parseFriendlyError(err));
    } finally {
      setRoleSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveNav('overview');
    setPreferredRole(null);
    setNeedsRoleSelection(false);
    setMobileMenuOpen(false);
    void loadPublicForms();
  };

  const answeredFormIds = useMemo(
    () => new Set(myResponses.map((r) => r.formId)),
    [myResponses]
  );

  const filteredForms = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return openForms.filter((f) => {
      if (categoryFilter !== 'All' && f.category !== categoryFilter) return false;
      if (showAnswered === 'available') {
        if (answeredFormIds.has(f.id) || (user && f.creatorId === user.uid)) return false;
      }
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.institution.toLowerCase().includes(q)
      );
    });
  }, [openForms, searchTerm, categoryFilter, showAnswered, answeredFormIds, user]);

  const role: UserRole | undefined = profile?.role;

  const handleCreateForm = async (input: CreateFormInput) => {
    if (!user || !role) return;
    const { status } = await createStudentForm(user, input, isAdmin);
    if (status === 'pending_review') {
      notify(
        'success',
        'Link submitted for review',
        'Your external survey link is in the Admin Queue and will go live once approved.'
      );
    } else {
      notify('success', 'Form published', 'Responders can now answer your survey.');
    }
    await loadUserWorkspace(user, role, isAdmin);
  };

  const handleApproveForm = async (formId: string) => {
    if (!user || !role) return;
    try {
      await updateFormStatus(formId, 'open');
      notify('success', 'External form approved and published');
      await loadUserWorkspace(user, role, isAdmin);
    } catch (err) {
      notify('error', 'Approval failed', parseFriendlyError(err));
    }
  };

  const handleRespondSubmit = async (answers: FormAnswer[], externalConfirmed: boolean) => {
    if (!user || !profile || !role || !activeFormModal) return;
    await submitFormResponse(user, profile, activeFormModal, answers, externalConfirmed);
    const updatedXp = profile.xpBalance + FORM_REWARD_XP;
    setProfile({
      ...profile,
      xpBalance: updatedXp,
      totalEarnedXp: profile.totalEarnedXp + FORM_REWARD_XP,
      formsCompleted: profile.formsCompleted + 1,
      lastEventId: activeFormModal.id,
    });
    notify('success', `+${FORM_REWARD_XP} XP earned`, `New balance: ${formatXp(updatedXp)} XP`);
    await loadUserWorkspace(user, role, isAdmin);
  };

  const handleRedeem = async (carrier: CarrierId, phoneDigits: string) => {
    if (!user || !profile || !role) return;
    await createRedemptionRequest(user, profile, carrier, phoneDigits);
    notify(
      'success',
      'Redemption request submitted',
      `${REDEEM_CREDIT_TND} TND top-up queued for review.`
    );
    const fresh = await fetchUserProfile(user.uid);
    if (fresh) setProfile(fresh);
    await loadUserWorkspace(user, role, isAdmin);
  };

  const handleToggleFormStatus = async (form: StudentForm) => {
    if (!user || !role) return;
    const next = form.status === 'open' ? 'closed' : 'open';
    try {
      await updateFormStatus(form.id, next);
      notify('success', next === 'open' ? 'Form reopened' : 'Form closed');
      await loadUserWorkspace(user, role, isAdmin);
    } catch (err) {
      notify('error', 'Update failed', parseFriendlyError(err));
    }
  };

  const handleDeleteForm = async (formId: string) => {
    if (!user || !role) return;
    try {
      await deleteStudentForm(formId);
      notify('success', 'Form removed');
      await loadUserWorkspace(user, role, isAdmin);
    } catch (err) {
      notify('error', 'Delete failed', parseFriendlyError(err));
    }
  };

  const handleAdminUpdateRedemption = async (
    redemption: RedemptionRequest,
    decision: 'fulfilled' | 'rejected',
    note: string
  ) => {
    if (!user || !role) return;
    try {
      await adminUpdateRedemption(redemption, decision, note);
      notify(
        'success',
        decision === 'fulfilled' ? 'Marked as fulfilled' : 'Request rejected & refunded'
      );
      await loadUserWorkspace(user, role, isAdmin);
    } catch (err) {
      notify('error', 'Action failed', parseFriendlyError(err));
    }
  };

  const handleSeedSamples = async () => {
    if (!user || !role) return;
    try {
      const count = await seedSampleForms(user);
      notify('success', `Added ${count} sample student surveys`);
      await loadUserWorkspace(user, role, isAdmin);
    } catch (err) {
      notify('error', 'Could not load samples', parseFriendlyError(err));
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <BrandWordmark className="text-xl" />
          <p className="text-sm text-slate-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingView
          openForms={openForms}
          formsLoading={formsLoading}
          authBusy={authBusy}
          authError={authError}
          onSignIn={handleSignIn}
          onShowQr={() => setShowQrModal(true)}
        />
        {showQrModal && <QrCodeModal onClose={() => setShowQrModal(false)} />}
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  if (needsRoleSelection || !profile || !profile.role) {
    return (
      <>
        <RoleSelectView
          userName={user.displayName || user.email?.split('@')[0] || 'Student'}
          userEmail={user.email || ''}
          initialRole={preferredRole}
          saving={roleSaving}
          error={roleError}
          onConfirmRole={handleConfirmRole}
          onSignOut={handleSignOut}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  const isResponder = profile.role === 'responder';
  const progressPct = Math.min(100, Math.round((profile.xpBalance / REDEEM_THRESHOLD_XP) * 100));
  const formsLeft = Math.max(
    0,
    Math.ceil((REDEEM_THRESHOLD_XP - profile.xpBalance) / FORM_REWARD_XP)
  );
  const availableToAnswer = openForms.filter(
    (f) => f.creatorId !== user.uid && !answeredFormIds.has(f.id)
  );
  const pendingAdminCount = adminRedemptions.filter((r) => r.status === 'pending').length;
  const pendingReviewFormsCount = adminForms.filter((f) => f.status === 'pending_review').length;
  const totalAdminTasks = pendingAdminCount + pendingReviewFormsCount;

  const totalResponsesReceived = myForms.reduce((sum, f) => sum + f.responseCount, 0);
  const totalTargetResponses = myForms.reduce((sum, f) => sum + f.targetResponses, 0);
  const openPublishedCount = myForms.filter((f) => f.status === 'open').length;

  const navItems: { id: NavSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    ...(isResponder
      ? [
          {
            id: 'browse' as NavSection,
            label: 'Browse Forms',
            icon: <Search className="w-4 h-4" />,
            badge: availableToAnswer.length > 0 ? availableToAnswer.length : undefined,
          },
          {
            id: 'redeem' as NavSection,
            label: 'Redeem Credit',
            icon: <Smartphone className="w-4 h-4" />,
          },
          {
            id: 'history' as NavSection,
            label: 'XP History',
            icon: <History className="w-4 h-4" />,
          },
        ]
      : [
          {
            id: 'submit' as NavSection,
            label: 'Submit Form',
            icon: <FilePlus2 className="w-4 h-4" />,
          },
          {
            id: 'my-forms' as NavSection,
            label: 'My Forms',
            icon: <ClipboardList className="w-4 h-4" />,
            badge: myForms.length > 0 ? myForms.length : undefined,
          },
        ]),
    ...(isAdmin
      ? [
          {
            id: 'admin' as NavSection,
            label: 'Admin Queue',
            icon: <ShieldCheck className="w-4 h-4" />,
            badge: totalAdminTasks > 0 ? totalAdminTasks : undefined,
          },
        ]
      : []),
  ];

  const selectNav = (section: NavSection) => {
    setActiveNav(section);
    setMobileMenuOpen(false);
  };

  const allowedSection = navItems.some((item) => item.id === activeNav) ? activeNav : 'overview';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Website Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-5 lg:px-6 h-16 flex items-center justify-between gap-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => selectNav('overview')}
            className="whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandWordmark />
          </button>

          {/* Desktop Center Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const active = allowedSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectNav(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    active ? 'text-slate-900 font-semibold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="font-mono text-[11px] tabular-nums text-blue-700">
                      ({item.badge})
                    </span>
                  )}
                  {active && (
                    <span className="absolute -bottom-[21px] left-0 right-0 h-0.5 bg-blue-700" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action & Account Controls */}
          <div className="flex items-center gap-3 shrink-0">
            {isResponder ? (
              <button
                type="button"
                onClick={() => selectNav('redeem')}
                className="font-mono text-sm font-semibold text-slate-900 hover:text-blue-700 tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
              >
                {formatXp(profile.xpBalance)} XP
              </button>
            ) : (
              <button
                type="button"
                onClick={() => selectNav('submit')}
                className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Submit form
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              title={`Sign out (${profile.displayName})`}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden p-2 -mr-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col z-10 ml-auto">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <BrandWordmark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-3">
              {profile.photoURL ? (
                <img
                  src={profile.photoURL}
                  alt={profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xs font-semibold shrink-0">
                  {profile.displayName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{profile.displayName}</p>
                <p className="text-xs text-slate-500 truncate">
                  {isResponder ? 'Responder' : 'Form publisher'}
                </p>
              </div>
            </div>
            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
              {navItems.map((item) => {
                const active = allowedSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectNav(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowQrModal(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg"
              >
                <QrCode className="w-3.5 h-3.5" />
                QR code
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Website Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-5 lg:px-6 py-8 lg:py-10">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              {profile.displayName} · {isResponder ? 'Responder' : 'Form publisher'}
            </p>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-900">
              {SECTION_TITLES[allowedSection]}
            </h1>
          </div>
          {isResponder && allowedSection === 'overview' && (
            <button
              type="button"
              onClick={() => selectNav('browse')}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              Answer forms
            </button>
          )}
        </div>
          {/* OVERVIEW — RESPONDER */}
          {allowedSection === 'overview' && isResponder && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
                <div className="p-5">
                  <p className="text-xs text-slate-500">Current balance</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {formatXp(profile.xpBalance)} XP
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">Forms completed</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {profile.formsCompleted}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">Total XP earned</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {formatXp(profile.totalEarnedXp)} XP
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">Forms left to redeem</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {formsLeft}
                  </p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Progress to {REDEEM_CREDIT_TND} TND Tunisian mobile credit
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {profile.xpBalance >= REDEEM_THRESHOLD_XP
                        ? 'You unlocked a top-up for Tunisie Telecom, Orange, or Ooredoo.'
                        : `${formsLeft} more ${formsLeft === 1 ? 'form' : 'forms'} to reach ${formatXp(REDEEM_THRESHOLD_XP)} XP (${progressPct}%)`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      selectNav(profile.xpBalance >= REDEEM_THRESHOLD_XP ? 'redeem' : 'browse')
                    }
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                  >
                    {profile.xpBalance >= REDEEM_THRESHOLD_XP ? 'Redeem credit' : 'Answer forms'}
                  </button>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      profile.xpBalance >= REDEEM_THRESHOLD_XP ? 'bg-emerald-600' : 'bg-blue-700'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Available surveys</h2>
                    <button
                      type="button"
                      onClick={() => selectNav('browse')}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>

                  {dataLoading && openForms.length === 0 ? (
                    <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
                  ) : availableToAnswer.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                      <p className="text-sm font-medium text-slate-900">
                        {openForms.length === 0
                          ? 'No surveys published yet'
                          : 'You are caught up on all open surveys'}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Check back soon when student researchers publish new forms.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                      {availableToAnswer.slice(0, 4).map((f) => (
                        <div
                          key={f.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 mb-0.5 truncate">
                              {f.category} · {f.institution} · {f.estimatedMinutes} min
                            </p>
                            <p className="text-sm font-medium text-slate-900 truncate">{f.title}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveFormModal(f)}
                            className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer font-mono tabular-nums"
                          >
                            +{f.rewardXp} XP
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">Recent XP activity</h2>
                    <button
                      type="button"
                      onClick={() => selectNav('history')}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                    >
                      Full ledger →
                    </button>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                    {transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm text-slate-800 truncate">{tx.description}</p>
                          <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                            {formatDateShort(tx.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                            tx.amount >= 0 ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {tx.amount >= 0 ? `+${formatXp(tx.amount)}` : formatXp(tx.amount)} XP
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* OVERVIEW — PUBLISHER */}
          {allowedSection === 'overview' && !isResponder && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 border border-slate-200 bg-white rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 overflow-hidden">
                <div className="p-5">
                  <p className="text-xs text-slate-500">Forms published</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {myForms.length}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">Open right now</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {openPublishedCount}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-slate-500">Responses collected</p>
                  <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
                    {totalResponsesReceived}
                    {totalTargetResponses > 0 ? ` / ${totalTargetResponses}` : ''}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">Your student surveys</h2>
                  <button
                    type="button"
                    onClick={() => selectNav('submit')}
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Publish new form →
                  </button>
                </div>

                {myForms.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                    <p className="text-base font-semibold text-slate-900">
                      Publish your first student form
                    </p>
                    <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                      Create a questionnaire right here or link an existing Google Form to collect
                      responses from students.
                    </p>
                    <button
                      type="button"
                      onClick={() => selectNav('submit')}
                      className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                    >
                      Submit a form
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                    {myForms.slice(0, 5).map((f) => (
                      <div
                        key={f.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 mb-0.5">
                            {f.category} · {f.institution} ·{' '}
                            <span
                              className={
                                f.status === 'open'
                                  ? 'text-emerald-700 font-medium'
                                  : f.status === 'pending_review'
                                    ? 'text-amber-700 font-medium'
                                    : 'text-slate-500'
                              }
                            >
                              {f.status === 'open'
                                ? 'Open'
                                : f.status === 'pending_review'
                                  ? 'Pending review'
                                  : 'Closed'}
                            </span>
                          </p>
                          <p className="text-sm font-medium text-slate-900 truncate">{f.title}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-xs text-slate-600 tabular-nums">
                            {f.responseCount}/{f.targetResponses}
                          </span>
                          <button
                            type="button"
                            onClick={() => setViewingResponsesForm(f)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap"
                          >
                            View responses
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* BROWSE FORMS (RESPONDER ONLY) */}
          {allowedSection === 'browse' && isResponder && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search title, topic, or university..."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div className="inline-flex p-1 bg-slate-200/70 rounded-lg gap-1 self-start md:self-auto">
                  <button
                    type="button"
                    onClick={() => setShowAnswered('all')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      showAnswered === 'all'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All open
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAnswered('available')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      showAnswered === 'available'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Earn XP
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', ...FORM_CATEGORIES] as const).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {filteredForms.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                  <p className="text-base font-semibold text-slate-900">
                    No matching surveys found
                  </p>
                  <p className="text-sm text-slate-600 mt-1">
                    Try another search term or clear your category filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setCategoryFilter('All');
                      setShowAnswered('all');
                    }}
                    className="mt-5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredForms.map((form) => {
                    const done = answeredFormIds.has(form.id);
                    return (
                      <article
                        key={form.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2.5">
                            <span>{form.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{form.institution}</span>
                          </div>
                          <h3 className="text-base font-semibold text-slate-900 leading-snug mb-2">
                            {form.title}
                          </h3>
                          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                            {form.description}
                          </p>
                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                          <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {form.estimatedMinutes} min
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3.5 h-3.5" />
                              {form.responseCount}/{form.targetResponses}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {form.formMode === 'external' && <ExternalLink className="w-3.5 h-3.5" />}
                              <span className="font-mono font-semibold text-blue-700">
                                +{form.rewardXp} XP
                              </span>
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setActiveFormModal(form)}
                            className={`w-full py-2 px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
                              done
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-blue-700 text-white hover:bg-blue-800'
                            }`}
                          >
                            {done ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Completed
                              </>
                            ) : (
                              `Respond & earn +${form.rewardXp} XP`
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUBMIT FORM (PUBLISHER ONLY) */}
          {allowedSection === 'submit' && !isResponder && (
            <SubmitFormSection
              onCreateForm={handleCreateForm}
              onPublished={() => selectNav('my-forms')}
            />
          )}

          {/* MY FORMS (PUBLISHER ONLY) */}
          {allowedSection === 'my-forms' && !isResponder && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Your submitted forms</h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Inspect responses, close completed surveys, or publish a new questionnaire.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => selectNav('submit')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  New student form
                </button>
              </div>

              {myForms.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                  <p className="text-base font-semibold text-slate-900">
                    You have not submitted any forms yet
                  </p>
                  <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                    Publish a thesis survey or campus poll so responders can complete it and give
                    you answers.
                  </p>
                  <button
                    type="button"
                    onClick={() => selectNav('submit')}
                    className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                  >
                    Submit your first form
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {myForms.map((f) => (
                    <div
                      key={f.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                          <span>{f.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{f.institution}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              f.status === 'open'
                                ? 'text-emerald-700 font-medium'
                                : f.status === 'pending_review'
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-500 font-medium'
                            }
                          >
                            {f.status === 'open'
                              ? 'Open'
                              : f.status === 'pending_review'
                                ? 'Pending review'
                                : 'Closed'}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 truncate">
                          {f.title}
                        </h3>
                        <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
                          {f.status === 'pending_review'
                            ? `Awaiting admin approval · Submitted ${formatDateShort(f.createdAt)}`
                            : `${f.responseCount} / ${f.targetResponses} responses · Published ${formatDateShort(f.createdAt)}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {f.status !== 'pending_review' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setViewingResponsesForm(f)}
                              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              View responses
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleFormStatus(f)}
                              className="px-3 py-2 text-xs font-medium text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {f.status === 'open' ? 'Close' : 'Reopen'}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteForm(f.id)}
                          aria-label={`Delete ${f.title}`}
                          className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REDEEM CREDIT (RESPONDER ONLY) */}
          {allowedSection === 'redeem' && isResponder && (
            <RedeemCreditSection
              profile={profile}
              redemptions={redemptions}
              onRedeem={handleRedeem}
              onGoToBrowse={() => selectNav('browse')}
            />
          )}

          {/* XP HISTORY (RESPONDER ONLY) */}
          {allowedSection === 'history' && isResponder && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">XP ledger</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Immutable record of every welcome bonus, form reward, and mobile credit
                  redemption.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-medium text-slate-600">
                    <tr>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4 text-right">Date</th>
                      <th className="py-3 px-4 text-right">XP change</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 px-4 text-center text-slate-500">
                          No transactions recorded yet.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 text-slate-900">{tx.description}</td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {tx.type === 'welcome_bonus'
                              ? 'Welcome bonus'
                              : tx.type === 'form_reward'
                                ? 'Form response'
                                : 'Mobile credit'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                            {formatDateShort(tx.createdAt)}
                          </td>
                          <td
                            className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                              tx.amount >= 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {tx.amount >= 0 ? `+${formatXp(tx.amount)}` : formatXp(tx.amount)} XP
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADMIN QUEUE */}
          {allowedSection === 'admin' && isAdmin && (
            <AdminQueueSection
              redemptions={adminRedemptions}
              allForms={adminForms}
              loading={dataLoading}
              onUpdateRedemption={handleAdminUpdateRedemption}
              onApproveForm={handleApproveForm}
              onToggleFormStatus={handleToggleFormStatus}
              onDeleteForm={handleDeleteForm}
              onSeedSamples={handleSeedSamples}
            />
          )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 mt-auto">
        <div className="max-w-6xl mx-auto px-5 lg:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-800">TuniForms</span>
            <span aria-hidden="true">·</span>
            <span>Built for university students across Tunisia</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {navItems.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectNav(item.id)}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="font-medium text-blue-700 hover:text-blue-800 transition-colors cursor-pointer"
            >
              QR Code
            </button>
          </div>
        </div>
      </footer>

      {/* Responder Modal */}
      {activeFormModal && isResponder && (
        <FormResponderModal
          form={activeFormModal}
          isOwnForm={activeFormModal.creatorId === user.uid}
          alreadyAnswered={answeredFormIds.has(activeFormModal.id)}
          currentXp={profile.xpBalance}
          onClose={() => setActiveFormModal(null)}
          onSubmit={handleRespondSubmit}
        />
      )}

      {/* Responses Viewer Modal */}
      {viewingResponsesForm && (
        <ResponsesViewerModal
          form={viewingResponsesForm}
          onClose={() => setViewingResponsesForm(null)}
        />
      )}

      {showQrModal && <QrCodeModal onClose={() => setShowQrModal(false)} />}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
