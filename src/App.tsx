/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import Footer from './components/Footer';
import Sidebar from './components/Sidebar';
import { formatSupabaseError, supabase } from './lib/supabase';
import AboutPage from './pages/AboutPage';
import AuthPage from './pages/AuthPage';
import BlogPage from './pages/BlogPage';
import CareersPage from './pages/CareersPage';
import ContactPage from './pages/ContactPage';
import PaymentPage from './pages/PaymentPage';
import ResultsPage from './pages/ResultsPage';
import SkillsPage from './pages/SkillsPage';
import {
  CareerField,
  CareerSkill,
  PageRoute,
  PaymentStatus,
  PaymentSubmission,
  UserProfile,
} from './types';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [sessionError, setSessionError] = useState('');
  const [activePage, setActivePage] = useState<PageRoute>('careers');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [careers, setCareers] = useState<CareerField[]>([]);
  const [dbError, setDbError] = useState('');
  const [loadingUserData, setLoadingUserData] = useState(false);

  const [profile, setProfile] = useState<UserProfile>({
    fullName: '',
    degree: '',
    semester: '',
    role: 'student',
  });
  const [selectedCareerId, setSelectedCareerId] = useState<string | null>(null);
  const [userSkills, setUserSkills] = useState<string[]>([]);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [paymentSubmissions, setPaymentSubmissions] = useState<PaymentSubmission[]>([]);

  // Subscribe to Supabase Auth session
  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setSessionError(formatSupabaseError('Auth session check failed', error));
        }
        setSession(data.session ?? null);
      })
      .catch((err) => {
        if (!mounted) return;
        setSessionError(formatSupabaseError('Auth session check failed', err));
        setSession(null);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSessionError('');
      setSession(nextSession ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchPayments = useCallback(async () => {
    if (!session?.user) return;
    const { data, error } = await supabase
      .from('payment_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setDbError((prev) => prev || formatSupabaseError('Failed to load payment_requests', error));
      return;
    }

    const mapped: PaymentSubmission[] = await Promise.all(
      (data ?? []).map(async (row) => {
        let signedUrl: string | undefined;
        if (row.screenshot_path) {
          const { data: signedData } = await supabase.storage
            .from('payment-screenshots')
            .createSignedUrl(row.screenshot_path, 3600);
          signedUrl = signedData?.signedUrl;
        }
        return {
          id: row.id,
          userId: row.user_id,
          fullName: row.full_name,
          email: row.email,
          careerTrack: row.career_track,
          paymentMethod: row.payment_method as PaymentSubmission['paymentMethod'],
          transactionId: row.transaction_id,
          amountPaid: row.amount_paid,
          notes: row.notes ?? '',
          screenshotPath: row.screenshot_path,
          screenshotName: row.screenshot_name,
          screenshotSignedUrl: signedUrl,
          submittedAt: new Date(row.created_at).toLocaleString(undefined, {
            dateStyle: 'medium',
            timeStyle: 'short',
          }),
          status: row.status as PaymentStatus,
        };
      })
    );

    setPaymentSubmissions(mapped);
  }, [session?.user]);

  const loadAllUserData = useCallback(async () => {
    if (!session?.user) return;
    const userId = session.user.id;
    setLoadingUserData(true);
    setDbError('');

    try {
      const [
        careersRes,
        careerSkillsRes,
        profileRes,
        userCareerRes,
        userSkillsRes,
        progressRes,
      ] = await Promise.all([
        supabase.from('careers').select('*').order('name'),
        supabase.from('career_skills').select('*').order('position'),
        supabase
          .from('profiles')
          .select('full_name, degree, semester, role')
          .eq('id', userId)
          .maybeSingle(),
        supabase.from('user_career').select('career_id').eq('user_id', userId).maybeSingle(),
        supabase.from('user_skills').select('skill_name').eq('user_id', userId),
        supabase
          .from('roadmap_progress')
          .select('career_id, skill_name, completed')
          .eq('user_id', userId),
      ]);

      const errors: string[] = [];
      if (careersRes.error) errors.push(formatSupabaseError('careers', careersRes.error));
      if (careerSkillsRes.error)
        errors.push(formatSupabaseError('career_skills', careerSkillsRes.error));
      if (profileRes.error) errors.push(formatSupabaseError('profiles', profileRes.error));
      if (userCareerRes.error) errors.push(formatSupabaseError('user_career', userCareerRes.error));
      if (userSkillsRes.error) errors.push(formatSupabaseError('user_skills', userSkillsRes.error));
      if (progressRes.error) errors.push(formatSupabaseError('roadmap_progress', progressRes.error));

      if (careersRes.data) {
        const skillsByCareer: Record<string, CareerSkill[]> = {};
        for (const s of careerSkillsRes.data ?? []) {
          (skillsByCareer[s.career_id] ||= []).push({
            skillName: s.skill_name,
            level: s.level,
            description: s.description,
            resourceUrl: s.resource_url,
            resourceTitle: s.resource_title,
            videoLecture: s.video_lecture,
            position: s.position,
          });
        }

        const mappedCareers: CareerField[] = careersRes.data.map((c) => ({
          id: c.id,
          name: c.name,
          category: c.category,
          isPremium: c.is_premium,
          description: c.description,
          salaryRange: c.salary_range ?? '',
          freeResources: Array.isArray(c.free_resources) ? c.free_resources : [],
          videoLectures: Array.isArray(c.video_lectures) ? c.video_lectures : [],
          skills: skillsByCareer[c.id] ?? [],
        }));
        setCareers(mappedCareers);

        if (mappedCareers.length === 0 && !careersRes.error) {
          errors.push(
            'No rows found in public.careers in Supabase. Run the seed INSERT section of supabase/schema.sql in your Supabase SQL Editor.'
          );
        }
      } else {
        setCareers([]);
      }

      if (profileRes.data) {
        setProfile({
          fullName: profileRes.data.full_name ?? '',
          degree: profileRes.data.degree ?? '',
          semester: profileRes.data.semester ?? '',
          role: profileRes.data.role === 'admin' ? 'admin' : 'student',
        });
      } else if (!profileRes.error) {
        const { data: createdProfile, error: upsertProfileError } = await supabase
          .from('profiles')
          .upsert(
            {
              id: userId,
              email: session.user.email ?? '',
              role: 'student',
            },
            { onConflict: 'id' }
          )
          .select('full_name, degree, semester, role')
          .single();

        if (upsertProfileError) {
          errors.push(formatSupabaseError('profiles auto-create', upsertProfileError));
        } else if (createdProfile) {
          setProfile({
            fullName: createdProfile.full_name ?? '',
            degree: createdProfile.degree ?? '',
            semester: createdProfile.semester ?? '',
            role: createdProfile.role === 'admin' ? 'admin' : 'student',
          });
        }
      }

      const activeCareerId = userCareerRes.data?.career_id ?? null;
      setSelectedCareerId(activeCareerId);

      if (userSkillsRes.data) {
        setUserSkills(userSkillsRes.data.map((r) => r.skill_name));
      }

      if (progressRes.data && activeCareerId) {
        setCompletedSteps(
          progressRes.data
            .filter((r) => r.career_id === activeCareerId && r.completed)
            .map((r) => r.skill_name)
        );
      } else {
        setCompletedSteps([]);
      }

      if (errors.length > 0) {
        setDbError(errors.join(' • '));
      }

      await fetchPayments();
    } catch (err) {
      setDbError(formatSupabaseError('Supabase sync failed', err));
    } finally {
      setLoadingUserData(false);
    }
  }, [fetchPayments, session?.user]);

  useEffect(() => {
    if (session?.user) {
      loadAllUserData();
    } else if (session === null) {
      setCareers([]);
      setDbError('');
      setProfile({ fullName: '', degree: '', semester: '', role: 'student' });
      setSelectedCareerId(null);
      setUserSkills([]);
      setCompletedSteps([]);
      setPaymentSubmissions([]);
    }
  }, [loadAllUserData, session]);

  const handleSaveProfile = async (nextProfile: UserProfile): Promise<string | null> => {
    if (!session?.user) return 'Please sign in first.';
    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert(
          {
            id: session.user.id,
            email: session.user.email ?? '',
            full_name: nextProfile.fullName,
            degree: nextProfile.degree,
            semester: nextProfile.semester,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('full_name, degree, semester, role')
        .single();

      if (error) {
        const msg = formatSupabaseError('Failed to save profile', error);
        setDbError(msg);
        return msg;
      }

      setDbError('');
      setProfile({
        fullName: data.full_name ?? '',
        degree: data.degree ?? '',
        semester: data.semester ?? '',
        role: data.role === 'admin' ? 'admin' : 'student',
      });
      return null;
    } catch (err) {
      const msg = formatSupabaseError('Failed to save profile', err);
      setDbError(msg);
      return msg;
    }
  };

  const handleSelectCareer = async (careerId: string): Promise<string | null> => {
    if (!session?.user) return 'Please sign in first.';
    try {
      const { data, error } = await supabase
        .from('user_career')
        .upsert(
          {
            user_id: session.user.id,
            career_id: careerId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
        .select('career_id')
        .single();

      if (error) {
        const msg = formatSupabaseError('Failed to save career selection', error);
        setDbError(msg);
        return msg;
      }

      setDbError('');
      setSelectedCareerId(data.career_id);

      const { data: progData, error: progError } = await supabase
        .from('roadmap_progress')
        .select('skill_name, completed')
        .eq('user_id', session.user.id)
        .eq('career_id', data.career_id);

      if (progError) {
        const msg = formatSupabaseError('Failed to load roadmap progress', progError);
        setDbError(msg);
        return msg;
      }

      setCompletedSteps((progData ?? []).filter((r) => r.completed).map((r) => r.skill_name));
      return null;
    } catch (err) {
      const msg = formatSupabaseError('Failed to save career selection', err);
      setDbError(msg);
      return msg;
    }
  };

  const handleAddSkill = async (skill: string): Promise<string | null> => {
    if (!session?.user) return 'Please sign in first.';
    try {
      const { data, error } = await supabase
        .from('user_skills')
        .insert({
          user_id: session.user.id,
          skill_name: skill,
        })
        .select('skill_name')
        .single();

      if (error) {
        const msg = formatSupabaseError('Failed to save skill', error);
        setDbError(msg);
        return msg;
      }

      setDbError('');
      setUserSkills((prev) =>
        prev.some((s) => s.toLowerCase() === data.skill_name.toLowerCase())
          ? prev
          : [...prev, data.skill_name]
      );
      return null;
    } catch (err) {
      const msg = formatSupabaseError('Failed to save skill', err);
      setDbError(msg);
      return msg;
    }
  };

  const handleRemoveSkill = async (skill: string): Promise<string | null> => {
    if (!session?.user) return 'Please sign in first.';
    try {
      const { error } = await supabase
        .from('user_skills')
        .delete()
        .eq('user_id', session.user.id)
        .eq('skill_name', skill);

      if (error) {
        const msg = formatSupabaseError('Failed to remove skill', error);
        setDbError(msg);
        return msg;
      }

      setDbError('');
      setUserSkills((prev) => prev.filter((s) => s !== skill));
      return null;
    } catch (err) {
      const msg = formatSupabaseError('Failed to remove skill', err);
      setDbError(msg);
      return msg;
    }
  };

  const handleToggleStep = async (skillName: string, completed: boolean): Promise<string | null> => {
    if (!session?.user || !selectedCareerId) return 'Select a career first.';
    try {
      const { error } = await supabase
        .from('roadmap_progress')
        .upsert(
          {
            user_id: session.user.id,
            career_id: selectedCareerId,
            skill_name: skillName,
            completed,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,career_id,skill_name' }
        )
        .select('skill_name, completed')
        .single();

      if (error) {
        const msg = formatSupabaseError('Failed to save roadmap progress', error);
        setDbError(msg);
        return msg;
      }

      setDbError('');
      setCompletedSteps((prev) =>
        completed ? [...new Set([...prev, skillName])] : prev.filter((s) => s !== skillName)
      );
      return null;
    } catch (err) {
      const msg = formatSupabaseError('Failed to save roadmap progress', err);
      setDbError(msg);
      return msg;
    }
  };

  const handleUpdatePaymentStatus = async (
    id: string,
    status: PaymentStatus
  ): Promise<string | null> => {
    try {
      const { error } = await supabase
        .from('payment_requests')
        .update({ status, reviewed_at: new Date().toISOString() })
        .eq('id', id)
        .select('id, status')
        .single();

      if (error) {
        const msg = formatSupabaseError('Failed to update payment status', error);
        setDbError(msg);
        return msg;
      }

      setDbError('');
      await fetchPayments();
      return null;
    } catch (err) {
      const msg = formatSupabaseError('Failed to update payment status', err);
      setDbError(msg);
      return msg;
    }
  };

  const handleSelectCareerAndNavigate = async (careerId: string, page: PageRoute) => {
    const err = await handleSelectCareer(careerId);
    if (err) {
      setDbError(err);
      return;
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setActivePage('careers');
    setMobileMenuOpen(false);
  };

  if (session === undefined) {
    return (
      <div className="grid min-h-screen place-items-center bg-white text-sm font-medium text-slate-600">
        Loading Career Compass…
      </div>
    );
  }

  if (!session) {
    return <AuthPage onSignedIn={() => setActivePage('careers')} sessionError={sessionError} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50 text-slate-900 lg:flex-row">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={handleLogout}
        userEmail={session.user.email ?? ''}
        profile={profile}
        mobileOpen={mobileMenuOpen}
        onToggleMobile={() => setMobileMenuOpen((prev) => !prev)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {dbError && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 sm:px-8">
            <span>Supabase Error: {dbError}</span>
            <button
              type="button"
              onClick={loadAllUserData}
              className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              Retry Sync
            </button>
          </div>
        )}

        <main className="flex-1">
          {loadingUserData && activePage === 'careers' && careers.length === 0 && (
            <div className="mx-auto max-w-5xl px-4 pt-6 text-xs text-slate-500 sm:px-8">
              Loading Career Compass data from Supabase…
            </div>
          )}

          {activePage === 'careers' && (
            <CareersPage
              careers={careers}
              profile={profile}
              onSaveProfile={handleSaveProfile}
              selectedCareerId={selectedCareerId}
              onSelectCareer={handleSelectCareer}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'skills' && (
            <SkillsPage
              careers={careers}
              userSkills={userSkills}
              selectedCareerId={selectedCareerId}
              onAddSkill={handleAddSkill}
              onRemoveSkill={handleRemoveSkill}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'results' && (
            <ResultsPage
              careers={careers}
              selectedCareerId={selectedCareerId}
              userSkills={userSkills}
              completedSteps={completedSteps}
              onToggleStep={handleToggleStep}
              onSelectCareer={handleSelectCareer}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'payment' && (
            <PaymentPage
              userId={session.user.id}
              userEmail={session.user.email ?? ''}
              profile={profile}
              careers={careers}
              submissions={paymentSubmissions}
              onRefreshPayments={fetchPayments}
              onUpdateStatus={profile.role === 'admin' ? handleUpdatePaymentStatus : undefined}
            />
          )}

          {activePage === 'blog' && (
            <BlogPage onSelectCareerAndNavigate={handleSelectCareerAndNavigate} />
          )}

          {activePage === 'about' && <AboutPage onNavigate={setActivePage} />}

          {activePage === 'contact' && (
            <ContactPage
              userId={session.user.id}
              userEmail={session.user.email ?? ''}
            />
          )}
        </main>

        <Footer onNavigate={setActivePage} />
      </div>
    </div>
  );
}
