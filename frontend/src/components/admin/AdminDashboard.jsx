import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import AdminSideDrawer from './AdminSideDrawer';
import {
  ShieldAlert, Coins, RefreshCw, HeartPulse, Sliders, CheckCircle2, ArrowLeft,
  UserPlus, UserCheck, Building, Mail, Lock, Unlock, Info, DollarSign, Tv, PlusCircle,
  Calendar, Play, Pause, Square, AlertTriangle, Trophy, Star, Radio, Activity, Check,
  ChevronDown, ChevronRight, Eye, Flag, Trash2, Zap, Clock, Shield, Sparkles, Send,
  Plus, Minus, ArrowLeftRight, Bell, CheckCircle, BarChart2, Award, User, X,
  CreditCard, Gem, FileImage, UploadCloud, XCircle, Filter, Image, CheckCheck,
  Edit2, Package, ToggleLeft, ToggleRight, Layers, Tag, Gift, Users, Flame, Swords, Crown,
  Menu, ArrowRight, ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api, { adminApi, matchApi, teamApi, economyApi, battleRoyaleApi } from '../../services/api';
import EFootballGamePlan from '../team/EFootballGamePlan';
import ErrorBoundary from '../common/ErrorBoundary';
import CustomSelect from '../common/CustomSelect';
import PostMatchComparisonCard from './PostMatchComparisonCard';
import AdminTournamentHub from './AdminTournamentHub';
import AdminPacksSeasonPassHub from './AdminPacksSeasonPassHub';
import MatchLineupDetailModal from './MatchLineupDetailModal';
import PenaltyShootoutModal from './PenaltyShootoutModal';
import PesMatchStatsModal from './PesMatchStatsModal';
import { getTeamLogoUrl } from '../../utils/teamLogos';
import { PACKAGE_TAGS, CUSTOM_TAG_PALETTES, resolveItemTag } from '../../utils/storePackageTags';
import { useTranslation } from 'react-i18next';
import notificationSoundService from '../../services/notificationSound';
import AdminManagement from '../../admin/pages/AdminManagement';
import AdminNewsManager from './AdminNewsManager';
import { hasAdminPermission } from '../../utils/adminPermissions';

const DEFAULT_ADMIN_SUBNAV = [
  { id: 'overview', label: 'داشبورد ارشد' },
  { id: 'transactions', label: 'مدیریت واریزی‌ها و تراکنش‌ها' },
  { id: 'store_packages', label: 'مدیریت بسته‌های فروشگاه' },
  { id: 'mass_reward', label: '🎁 پاداش و ایردراپ همگانی' },
  { id: 'live_admin', label: 'اتاق داوری و کنترل مسابقات' },
  { id: 'tournament_hub', label: 'مدیریت لیگ و جام حذفی' },
  { id: 'packs_season_pass', label: 'مدیریت پک‌ها و سیزن پس' },
  { id: 'register_coach', label: 'مدیریت و ثبت مربیان' },
  { id: 'news_manager', label: '📰 تحریریه و مدیریت اخبار' },
  { id: 'audit_logs', label: 'گزارش تغییرات سیستم' },
];

const REFEREE_DESK_TABS = [
  { id: 'live_desk', label: 'کنترل زنده و رویدادهای بازی', icon: Radio },
  { id: 'in_game_changes', label: 'تغییرات حین بازی مربیان', icon: ArrowLeftRight },
  { id: 'team_stats', label: 'ثبت آمار تیمی مسابقه', icon: BarChart2 },
  { id: 'player_ratings', label: 'ثبت نمرات و دقایق بازیکنان', icon: Award },
];

const TACTICAL_GUIDES = {
  'بازی مالکانه': 'تمرکز بر پاسکاری‌های متعدد و تسلط کامل بر توپ جهت باز کردن لایه‌های دفاعی حریف.',
  'ضد حمله': 'انتقال فوق‌سریع توپ از خط دفاع به خط حمله در لحظه لو رفتن توپ توسط حریف.',
  'پاس کوتاه': 'حرکت دادن توپ با پاس‌های زمینی و مطمئن بین بازیکنان نزدیک.',
  'پاس بلند': 'ارسال مستقیم توپ‌های بلند به فضاهای خالی پشت مدافعان حریف.',
  'مرکز': 'تمرکز اصلی روی بازیسازی و نفوذ از میانه میدان و عمق خط دفاعی حریف.',
  'کناره': 'توسعه بازی به سمت بال‌ها و استفاده از سانترها و نفوذ وینگرها.',
  'شناور': 'بازیکنان آزادی عمل داشته و در هنگام مالکیت توپ پست خود را تعویض می‌کنند.',
  'حفظ ترکیب': 'بازیکنان نظم ساختاری تیم را حفظ کرده و در پست‌های اصلی خود باقی می‌مانند.',
  'فشار خط مقدم': 'پرس سنگین از یک‌سوم دفاعی حریف به محض از دست رفتن مالکیت توپ.',
  'همه دفاع': 'عقب‌نشینی منظم تمام تیم به زمین خودی و بستن فضاهای نفوذ.',
  'میانه': 'هدایت حریف به مرکز زمین و ایجاد تله‌های پرسینگ متراکم.',
  'کناره‌ها': 'بستن مرکز و هدایت حملات حریف به سمت خطوط طولی.',
  'کناره_دفاع': 'موقع دفاع، وقتی بازیکن صاحب توپ حریف به کناره‌ها می‌ره با تعداد نفرات بالا دفاع کنیم.',
  'تهاجمی': 'اولین مدافع وارد عمل شده و مهاجمان حریف را برای بازپس‌گیری سریع توپ می‌بندد.',
  'محافظه‌کار': 'اولین مدافع با حفظ فاصله و مهار فضا به جای درگیری مستقیم، ریسک ضدحمله را به حداقل می‌رساند.',
  'محافظه کار': 'اولین مدافع با حفظ فاصله و مهار فضا به جای درگیری مستقیم، ریسک ضدحمله را به حداقل می‌رساند.',
  'aggressive': 'اولین مدافع وارد عمل شده و مهاجمان حریف را برای بازپس‌گیری سریع توپ می‌بندد.',
  'conservative': 'اولین مدافع با حفظ فاصله و مهار فضا به جای درگیری مستقیم، ریسک ضدحمله را به حداقل می‌رساند.',
  'لنگر انداختن': 'حفظ موقعیت ثابت مهاجم نوک در مرکز بدون متمایل شدن به کناره‌ها.',
  'بال غلط': 'نفوذ وینگرها به داخل محوطه جریمه حریف به عنوان مهاجم دوم.',
  'تدافعی': 'عقب نشستن یکی از هافبک‌ها به عنوان مدافع میانی سوم در فاز دفاع.',
  'نزدیک به خط اطراف زمین': 'حفظ حداکثر عرض بازی توسط بازیکنان کناری.',
  'دفاع کنار‌های تهاجمی': 'نفوذ مدافعین کناری تا خط عرضی حریف جهت اضافه شدن به موج حمله.',
  'دوران بال‌ها': 'جابجایی مداوم موقعیت بین وینگرها و هافبک‌های کناری.',
  'تیکی تاکا': 'پاسکاری‌های سریع تک‌ضرب مثلثی با جابجایی مداوم موقعیت.',
  'شماره ۹ کاذب': 'عقب آمدن مهاجم نوک به خط هافبک برای فضا سازی برای وینگرها.',
  'اهداف مرکز': 'تغذیه هوایی و ارسال سانترهای پیاپی برای مهاجمان سرزن در باکس.',
  'فولبک‌های کاذب': 'ورود مدافعان کناری به مرکز میدان در فاز بازیسازی.',
  'بال عقب': 'عقب‌نشینی وینگرها و مدافعان کناری برای تشکیل خط دفاع ۵ نفره.',
  'خط دفاعی عمیق': 'عقب نشستن خط دفاعی برای جلوگیری از لو رفتن فضاهای پشت مدافعان.',
  'شلوغی در محوطه جریمه': 'تراکم حداکثری مدافعان داخل محوطه ۱۸ قدم در هنگام سانترها.',
  'مقابله با هدف': 'مهار مستقیم مهاجم هدف حریف با مدافع یارگیر تخصصی.',
  'فشار': 'گگن پرسینگ شدید به مدت چند ثانیه پس از لو رفتن توپ.',
  'هیچکدام': 'دستورالعمل تاکتیکی پیشرفته‌ای تعریف نشده است.',
};

/**
 * Universal Numerical Round Normalization Utility
 * Strictly extracts the round integer (1 to 30) from Persian, Arabic, or English numerals.
 */
export const extractRoundNumber = (val) => {
  if (val == null || val === '') return null;
  if (typeof val === 'number') return val;
  const str = String(val);
  const normalized = str
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const roundMatch = normalized.match(/(?:هفته|week|round|دور)\s*(\d+)/i);
  if (roundMatch) {
    return parseInt(roundMatch[1], 10);
  }
  const match = normalized.match(/\d+/);
  return match ? parseInt(match[0], 10) : null;
};

export default function AdminDashboard({
  onExitAdmin,
  liveStreamUrl,
  setLiveStreamUrl,
  onPushLiveEvent,
  currentMatchStatus,
  onMatchStatusChange,
  teamData,
  targetMatchId,
  initialMatchId,
  initialGameweek,
}) {
  const { t } = useTranslation();
  const [activeSub, setActiveSub] = useState(() => {
    try {
      return sessionStorage.getItem('vml_admin_active_sub') || 'live_admin';
    } catch {
      return 'live_admin';
    }
  });
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      sessionStorage.setItem('vml_admin_active_sub', activeSub);
    } catch (_e) {}
  }, [activeSub]);
  const [adminMessage, setAdminMessage] = useState('');
  const [adminMessageType, setAdminMessageType] = useState('success');

  const showNotification = (msg, type = 'success') => {
    setAdminMessage(msg);
    setAdminMessageType(type);
    setTimeout(() => setAdminMessage(''), 4500);
  };

  const [adminCurrentUser, setAdminCurrentUser] = useState(null);

  useEffect(() => {
    api.get('/users/me/')
      .then((res) => setAdminCurrentUser(res.data))
      .catch(() => {});
  }, []);

  const canGrantRewards = adminCurrentUser?.is_superuser || hasAdminPermission(adminCurrentUser, 'sensitive_grant_rewards');

  // -------------------------------------------------------------
  // 1. GLOBAL SYSTEM DATA (KPIs, Matches, Gameweeks, Teams)
  // -------------------------------------------------------------
  const [realStats, setRealStats] = useState(null);
  const [allMatches, setAllMatches] = useState([]);
  const [gameweeksStatus, setGameweeksStatus] = useState([]);
  const [selectedGameweek, setSelectedGameweek] = useState('هفته 1');
  const [matchFilter, setMatchFilter] = useState('ALL');
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [allTeams, setAllTeams] = useState([]);

  // Tournament & Mode Management State inside live_admin
  const [tournamentMode, setTournamentMode] = useState('league'); // 'league' | 'cup' | 'battle_royale'
  const [leagueInfo, setLeagueInfo] = useState(null);

  // Cup Tournament & Match Management State inside live_admin
  const [cupSubTab, setCupSubTab] = useState('matches'); // 'matches' | 'bracket' | 'create_draw'
  const [selectedCupStage, setSelectedCupStage] = useState('یک‌هشتم نهایی');
  const [cupMatches, setCupMatches] = useState([]);
  const [allCupTournaments, setAllCupTournaments] = useState([]);
  const [selectedCupTournamentId, setSelectedCupTournamentId] = useState(null);
  const [loadingCupMatches, setLoadingCupMatches] = useState(false);
  const [cupBracketData, setCupBracketData] = useState(null);
  const [loadingBracket, setLoadingBracket] = useState(false);

  // Battle Royale (Double Elimination) State inside live_admin
  const [allBrTournaments, setAllBrTournaments] = useState([]);
  const [selectedBrTournamentId, setSelectedBrTournamentId] = useState(null);
  const [brSubTab, setBrSubTab] = useState('winners'); // 'winners' | 'losers' | 'grand_final' | 'schedule'
  const [selectedBrWbRound, setSelectedBrWbRound] = useState('');
  const [selectedBrLbRound, setSelectedBrLbRound] = useState('');
  const [brMatches, setBrMatches] = useState([]);
  const [brBracketData, setBrBracketData] = useState(null);
  const [loadingBrMatches, setLoadingBrMatches] = useState(false);
  const [loadingBrBracket, setLoadingBrBracket] = useState(false);

  // In-Place Match Editing & Bracket Slot Assignment State
  const [editingMatchId, setEditingMatchId] = useState(null);
  const [editingMatchForm, setEditingMatchForm] = useState({
    home_team_id: '',
    away_team_id: '',
    date: '',
    time: '',
    status: 'SCHEDULED',
    home_score: 0,
    away_score: 0,
    home_penalties: '',
    away_penalties: '',
  });
  const [savingMatchEdit, setSavingMatchEdit] = useState(false);

  // Real-Time Penalty Shootout Modal State
  const [showPenaltyModal, setShowPenaltyModal] = useState(false);

  // PES 2021 Detailed Match Stats Modal State
  const [showPesStatsModal, setShowPesStatsModal] = useState(false);

  // Create Cup Tournament & Draw Studio State
  const [newCupForm, setNewCupForm] = useState({
    name: 'جام حذفی مستر لیگ',
    teamCount: 16,
    drawMode: 'random', // 'random' | 'manual'
    selectedTeamIds: [],
    manualPairs: Array.from({ length: 8 }, () => ({ home_team_id: '', away_team_id: '' })),
  });
  const [creatingCup, setCreatingCup] = useState(false);

  // Lineup Detail Modal State
  const [lineupModalMatch, setLineupModalMatch] = useState(null);
  const [lineupModalDefaultSide, setLineupModalDefaultSide] = useState('home');

  const FALLBACK_CUP_STAGES = useMemo(() => ['یک‌شانزدهم نهایی', 'یک‌هشتم نهایی', 'یک‌چهارم نهایی', 'نیمه‌نهایی', 'فینال'], []);

  // Fetch initial system data
  const loadMatchesAndWeeks = async () => {
    setLoadingMatches(true);
    try {
      const [statsRes, weeksRes, scheduleRes, teamsRes, leagueInfoRes] = await Promise.allSettled([
        adminApi.getOverviewStats(),
        matchApi.getGameweeksStatus(),
        matchApi.getLeagueSchedule({ status: 'ALL' }),
        teamApi.getTeams ? teamApi.getTeams() : Promise.resolve({ data: [] }),
        adminApi.getLeagueInfo ? adminApi.getLeagueInfo() : Promise.resolve({ data: null }),
      ]);

      if (statsRes.status === 'fulfilled') setRealStats(statsRes.value.data);
      if (weeksRes.status === 'fulfilled' && weeksRes.value.data) {
        const gws = weeksRes.value.data.gameweeks || [];
        setGameweeksStatus(gws);
        if (weeksRes.value.data.active_gameweek && !initialGameweek) {
          setSelectedGameweek(weeksRes.value.data.active_gameweek);
        }
      }
      if (scheduleRes.status === 'fulfilled' && scheduleRes.value.data) {
        const matchesData = scheduleRes.value.data.results || scheduleRes.value.data || [];
        setAllMatches(matchesData);
      }
      if (teamsRes.status === 'fulfilled' && teamsRes.value.data) {
        setAllTeams(teamsRes.value.data.results || teamsRes.value.data || []);
      }
      if (leagueInfoRes.status === 'fulfilled' && leagueInfoRes.value.data) {
        setLeagueInfo(leagueInfoRes.value.data);
        if (leagueInfoRes.value.data.is_active === false) {
          setTournamentMode((prev) => (prev === 'league' ? 'battle_royale' : prev));
        }
      }
    } catch (err) {
      console.warn('Failed to load admin matches:', err);
    } finally {
      setLoadingMatches(false);
    }
  };

  // Fetch Cup Bracket Tree Data
  const fetchCupBracket = useCallback(async (targetCupId = null) => {
    const cId = targetCupId || selectedCupTournamentId;
    if (!cId) return;
    setLoadingBracket(true);
    try {
      const res = await adminApi.getCupBracket(cId);
      setCupBracketData(res.data || null);
    } catch (err) {
      console.warn('Failed to load cup bracket:', err);
    } finally {
      setLoadingBracket(false);
    }
  }, [selectedCupTournamentId]);

  // Fetch Cup Tournaments and Matches
  const loadCupMatches = useCallback(async (targetCupId = null) => {
    setLoadingCupMatches(true);
    try {
      const cupsRes = await adminApi.getCups();
      const cupsList = cupsRes.data || [];
      setAllCupTournaments(cupsList);

      const activeCup = targetCupId
        ? cupsList.find((c) => c.id === targetCupId)
        : (cupsList.find((c) => c.is_active) || cupsList[0]);
      const currentCupId = activeCup?.id || targetCupId || null;
      if (currentCupId) {
        setSelectedCupTournamentId(currentCupId);
        fetchCupBracket(currentCupId);
      }

      const params = { is_knockout: true, tournament_type: 'CUP' };
      if (currentCupId) params.tournament_id = currentCupId;
      const res = await adminApi.getMatches(params);
      const matchesData = res.data?.results || res.data || [];
      setCupMatches(matchesData);
    } catch (err) {
      console.warn('Failed to load cup matches in dashboard:', err);
    } finally {
      setLoadingCupMatches(false);
    }
  }, [fetchCupBracket]);

  const handleCupForfeit = async (matchId, winnerSide) => {
    if (!window.confirm(`آیا از ثبت باخت فنی ۳-۰ به نفع تیم ${winnerSide === 'HOME' ? 'میزبان' : 'میهمان'} اطمینان دارید؟`)) return;
    try {
      const res = await adminApi.forfeitMatch(matchId, { forfeit_winner: winnerSide });
      showNotification(res.data?.message || 'باخت فنی ثبت و برنده صعود کرد.', 'success');
      loadCupMatches(selectedCupTournamentId);
      if (selectedCupTournamentId) fetchCupBracket(selectedCupTournamentId);
      loadMatchesAndWeeks();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در ثبت باخت فنی', 'error');
    }
  };

  // Fetch Battle Royale Bracket Tree Data
  const fetchBattleRoyaleBracket = useCallback(async (targetBrId = null) => {
    const bId = targetBrId || selectedBrTournamentId;
    if (!bId) return;
    setLoadingBrBracket(true);
    try {
      const res = await battleRoyaleApi.getBracket(bId);
      setBrBracketData(res.data || null);
    } catch (err) {
      console.warn('Failed to load battle royale bracket:', err);
    } finally {
      setLoadingBrBracket(false);
    }
  }, [selectedBrTournamentId]);

  // Fetch Battle Royale Tournaments and Matches
  const loadBattleRoyaleMatches = useCallback(async (targetBrId = null) => {
    setLoadingBrMatches(true);
    try {
      const brsRes = await adminApi.getBattleRoyaleTournaments();
      const brsList = brsRes.data || [];
      setAllBrTournaments(brsList);

      const activeBr = targetBrId
        ? brsList.find((b) => b.id === targetBrId)
        : (brsList.find((b) => b.is_active) || brsList[0]);
      const currentBrId = activeBr?.id || targetBrId || null;
      if (currentBrId) {
        setSelectedBrTournamentId(currentBrId);
        fetchBattleRoyaleBracket(currentBrId);
      }

      const params = { tournament_type: 'BATTLE_ROYALE' };
      if (currentBrId) params.tournament_id = currentBrId;
      const res = await adminApi.getMatches(params);
      const matchesData = res.data?.results || res.data || [];
      setBrMatches(matchesData);
    } catch (err) {
      console.warn('Failed to load battle royale matches in dashboard:', err);
    } finally {
      setLoadingBrMatches(false);
    }
  }, [fetchBattleRoyaleBracket]);

  const handleBattleRoyaleForfeit = async (matchId, winnerSide) => {
    if (!window.confirm(`آیا از ثبت باخت فنی ۳-۰ به نفع تیم ${winnerSide === 'HOME' ? 'میزبان' : 'میهمان'} در نبرد رویال اطمینان دارید؟`)) return;
    try {
      const res = await adminApi.forfeitMatch(matchId, { forfeit_winner: winnerSide });
      showNotification(res.data?.message || 'باخت فنی ثبت و برنده مسابقه به مرحله بعد صعود کرد.', 'success');
      loadBattleRoyaleMatches(selectedBrTournamentId);
      if (selectedBrTournamentId) fetchBattleRoyaleBracket(selectedBrTournamentId);
      try {
        window.dispatchEvent(new Event('battle_royale_bracket_updated'));
      } catch (_e) {}
      loadMatchesAndWeeks();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در ثبت باخت فنی', 'error');
    }
  };

  // In-Place Manual Match Configuration Handlers
  const handleStartEditMatch = (m) => {
    let dStr = '';
    let tStr = '18:00';
    if (m.date) {
      try {
        const dt = new Date(m.date);
        dStr = dt.toISOString().split('T')[0];
        const hh = String(dt.getHours()).padStart(2, '0');
        const mm = String(dt.getMinutes()).padStart(2, '0');
        tStr = `${hh}:${mm}`;
      } catch (_e) {}
    }
    setEditingMatchId(m.id);
    setEditingMatchForm({
      home_team_id: m.home_team_id || m.home_team || m.homeId || '',
      away_team_id: m.away_team_id || m.away_team || m.awayId || '',
      date: dStr,
      time: tStr,
      status: m.status || 'SCHEDULED',
      home_score: m.home_score ?? 0,
      away_score: m.away_score ?? 0,
      home_penalties: m.home_penalties != null ? m.home_penalties : '',
      away_penalties: m.away_penalties != null ? m.away_penalties : '',
    });
  };

  const handleSaveMatchEdit = async (matchId) => {
    setSavingMatchEdit(true);
    try {
      const payload = {
        status: editingMatchForm.status,
        home_score: parseInt(editingMatchForm.home_score, 10) || 0,
        away_score: parseInt(editingMatchForm.away_score, 10) || 0,
      };
      payload.home_team_id = editingMatchForm.home_team_id ? parseInt(editingMatchForm.home_team_id, 10) : null;
      payload.away_team_id = editingMatchForm.away_team_id ? parseInt(editingMatchForm.away_team_id, 10) : null;
      if (editingMatchForm.date) {
        const timePart = editingMatchForm.time ? `${editingMatchForm.time}:00` : '18:00:00';
        payload.date = `${editingMatchForm.date}T${timePart}`;
      }
      if (editingMatchForm.home_penalties !== '' && editingMatchForm.home_penalties != null) {
        payload.home_penalties = parseInt(editingMatchForm.home_penalties, 10);
      } else {
        payload.home_penalties = null;
      }
      if (editingMatchForm.away_penalties !== '' && editingMatchForm.away_penalties != null) {
        payload.away_penalties = parseInt(editingMatchForm.away_penalties, 10);
      } else {
        payload.away_penalties = null;
      }

      const res = await adminApi.updateMatch(matchId, payload);
      showNotification(res.data?.message || 'مسابقه و اسلات براکت با موفقیت به‌روزرسانی شد.', 'success');
      setEditingMatchId(null);
      await loadCupMatches(selectedCupTournamentId);
      if (selectedCupTournamentId) await fetchCupBracket(selectedCupTournamentId);
      if (selectedBrTournamentId) {
        await loadBattleRoyaleMatches(selectedBrTournamentId);
        await fetchBattleRoyaleBracket(selectedBrTournamentId);
        try {
          window.dispatchEvent(new Event('battle_royale_bracket_updated'));
        } catch (_e) {}
      }
      loadMatchesAndWeeks();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در ویرایش مسابقه', 'error');
    } finally {
      setSavingMatchEdit(false);
    }
  };

  const handleAdvanceWinnerInBracket = async (matchId) => {
    try {
      const res = await adminApi.advanceCupWinner(matchId);
      showNotification(`برنده مسابقه صعود کرد: ${res.data?.winner || 'تیم صعودکننده'}`, 'success');
      await loadCupMatches(selectedCupTournamentId);
      if (selectedCupTournamentId) await fetchCupBracket(selectedCupTournamentId);
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در صعود برنده', 'error');
    }
  };

  // Tournament Creation & Draw Studio Handlers
  const handleTeamCountChange = (count) => {
    const pairCount = count / 2;
    setNewCupForm((prev) => ({
      ...prev,
      teamCount: count,
      manualPairs: Array.from({ length: pairCount }, (_, i) => prev.manualPairs[i] || { home_team_id: '', away_team_id: '' }),
    }));
  };

  const handleManualPairChange = (index, side, teamId) => {
    setNewCupForm((prev) => {
      const updated = [...prev.manualPairs];
      updated[index] = {
        ...updated[index],
        [side === 'home' ? 'home_team_id' : 'away_team_id']: teamId,
      };
      return { ...prev, manualPairs: updated };
    });
  };

  const handleSelectAllLeagueTeams = () => {
    const activeTeams = (allTeams || []).filter((t) => t.is_active !== false);
    const needed = newCupForm.teamCount;
    const selected = activeTeams.slice(0, needed).map((t) => t.id);

    const pairs = [];
    for (let i = 0; i < needed; i += 2) {
      pairs.push({
        home_team_id: selected[i] || '',
        away_team_id: selected[i + 1] || '',
      });
    }

    setNewCupForm((prev) => ({
      ...prev,
      selectedTeamIds: selected,
      manualPairs: pairs,
    }));
    showNotification(`${selected.length} تیم با موفقیت انتخاب و در تقابل‌ها چیده شدند.`);
  };

  const handleToggleTeamForCup = (teamId) => {
    setNewCupForm((prev) => {
      const exists = prev.selectedTeamIds.includes(teamId);
      const updated = exists
        ? prev.selectedTeamIds.filter((id) => id !== teamId)
        : [...prev.selectedTeamIds, teamId];
      return { ...prev, selectedTeamIds: updated };
    });
  };

  const handleCreateCupSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!newCupForm.name.trim()) {
      showNotification('نام جام حذفی الزامی است.', 'error');
      return;
    }

    let finalTeamIds = [];
    if (newCupForm.drawMode === 'manual') {
      for (let i = 0; i < newCupForm.manualPairs.length; i++) {
        const pair = newCupForm.manualPairs[i];
        if (!pair.home_team_id || !pair.away_team_id) {
          showNotification(`لطفاً هر دو تیم بازی #${i + 1} را در بخش تنظیم دستی تقابل‌ها مشخص کنید.`, 'error');
          return;
        }
        if (pair.home_team_id === pair.away_team_id) {
          showNotification(`در بازی #${i + 1}، یک تیم نمی‌تواند همزمان میزبان و میهمان باشد!`, 'error');
          return;
        }
        finalTeamIds.push(Number(pair.home_team_id), Number(pair.away_team_id));
      }
      const unique = new Set(finalTeamIds);
      if (unique.size !== finalTeamIds.length) {
        showNotification('یک تیم نمی‌تواند در دو بازی مختلف ثبت شود. لطفاً تیم‌های تکراری را اصلاح نمایید.', 'error');
        return;
      }
    } else {
      finalTeamIds = newCupForm.selectedTeamIds.map(Number);
      if (finalTeamIds.length < 2) {
        showNotification('حداقل ۲ تیم برای ساخت جام حذفی انتخاب کنید.', 'error');
        return;
      }
      const isPowerOfTwo = (n) => n > 0 && (n & (n - 1)) === 0;
      if (!isPowerOfTwo(finalTeamIds.length)) {
        showNotification(`تعداد تیم‌ها (${finalTeamIds.length}) باید توانی از ۲ باشد (۴، ۸، ۱۶ یا ۳۲ تیم).`, 'error');
        return;
      }
    }

    setCreatingCup(true);
    try {
      const res = await adminApi.createCup({
        name: newCupForm.name.trim(),
        team_ids: finalTeamIds,
        shuffle_draw: newCupForm.drawMode === 'random',
      });
      showNotification(res.data?.message || 'تورنمنت و براکت جام حذفی با موفقیت ساخته و قرعه‌کشی شد.', 'success');
      const cupsRes = await adminApi.getCups();
      const cupsList = cupsRes.data || [];
      setAllCupTournaments(cupsList);
      const newCup = cupsList[0];
      if (newCup?.id) {
        setSelectedCupTournamentId(newCup.id);
        await loadCupMatches(newCup.id);
        await fetchCupBracket(newCup.id);
      }
      setCupSubTab('bracket');
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در ایجاد و قرعه‌کشی جام حذفی', 'error');
    } finally {
      setCreatingCup(false);
    }
  };

  useEffect(() => {
    loadMatchesAndWeeks();
    loadCupMatches();
    loadBattleRoyaleMatches();
    const handleSync = () => {
      loadMatchesAndWeeks();
      loadCupMatches();
      loadBattleRoyaleMatches();
    };
    window.addEventListener('vml_league_schedule_updated', handleSync);
    window.addEventListener('battle_royale_bracket_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('vml_league_schedule_updated', handleSync);
      window.removeEventListener('battle_royale_bracket_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [loadCupMatches, loadBattleRoyaleMatches]);

  // -------------------------------------------------------------
  // R1: DIRECT MATCH CONTROL NAVIGATION
  // Auto-focus match if passed via props, localStorage or URL query
  // -------------------------------------------------------------
  useEffect(() => {
    const directMatchId =
      targetMatchId ||
      initialMatchId ||
      localStorage.getItem('vml_admin_target_match_id') ||
      new URLSearchParams(window.location.search).get('match_id') ||
      new URLSearchParams(window.location.search).get('matchId');

    if (directMatchId) {
      setActiveSub('live_admin');
      const numId = parseInt(directMatchId, 10);

      // Check if match already in allMatches
      const existing = allMatches.find((m) => m.id === numId);
      if (existing) {
        setSelectedLiveMatch(existing);
        const gw = extractRoundNumber(existing.round_name);
        if (gw) setSelectedGameweek(`هفته ${gw}`);
      } else {
        // Fetch direct match detail
        matchApi
          .getMatchDetail(numId)
          .then((res) => {
            if (res.data) {
              setSelectedLiveMatch(res.data);
              const gw = extractRoundNumber(res.data.round_name);
              if (gw) setSelectedGameweek(`هفته ${gw}`);
            }
          })
          .catch(() => {});
      }

      try {
        localStorage.removeItem('vml_admin_target_match_id');
        if (typeof window !== 'undefined' && window.location) {
          const url = new URL(window.location.href);
          if (url.searchParams.has('match_id') || url.searchParams.has('matchId')) {
            url.searchParams.delete('match_id');
            url.searchParams.delete('matchId');
            window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
          }
        }
      } catch (_e) {}
    }
  }, [targetMatchId, initialMatchId, allMatches.length]);

  // -------------------------------------------------------------
  // R2: GAMEWEEK 1-30 STRICT ISOLATION FILTERING
  // Ensures Week 1 never shows matches from Weeks 10-19
  // -------------------------------------------------------------
  const gameweekMatches = useMemo(() => {
    const selectedGwNum = extractRoundNumber(selectedGameweek) || 1;
    return (allMatches || []).filter((m) => {
      const matchGwNum = extractRoundNumber(m.round_name);
      if (matchGwNum == null || matchGwNum !== selectedGwNum) {
        return false;
      }
      if (matchFilter === 'ALL') return true;
      return m.status === matchFilter;
    });
  }, [allMatches, selectedGameweek, matchFilter]);

  // Dynamic Cup Stages derived from tournament bracket structure & matches
  const dynamicCupStages = useMemo(() => {
    if (cupBracketData?.rounds && cupBracketData.rounds.length > 0) {
      return (cupBracketData.rounds || []).map((r) => {
        const rMatches = (cupMatches || []).filter((m) => {
          const mNorm = String(m?.round_name || '').replace(/\u200c/g, '').trim();
          const rNorm = String(r?.name || '').replace(/\u200c/g, '').trim();
          return mNorm === rNorm || mNorm.includes(rNorm) || rNorm.includes(mNorm);
        });
        const mList = rMatches.length > 0 ? rMatches : (r?.matches || []);
        const total = mList.length;
        const finished = mList.filter((m) => m?.status === 'FINISHED').length;
        const live = mList.filter((m) => m?.status === 'LIVE').length;
        return {
          name: r?.name || 'مرحله حذفی',
          total,
          finished,
          live,
          is_finished: total > 0 && finished === total,
          is_active: live > 0 || (finished < total && total > 0),
        };
      });
    }
    if (cupMatches && cupMatches.length > 0) {
      const stageMap = new Map();
      cupMatches.forEach((m) => {
        const rName = String(m?.round_name || 'حذفی').trim();
        if (!stageMap.has(rName)) {
          stageMap.set(rName, { total: 0, finished: 0, live: 0 });
        }
        const s = stageMap.get(rName);
        s.total += 1;
        if (m?.status === 'FINISHED') s.finished += 1;
        else if (m?.status === 'LIVE') s.live += 1;
      });
      return Array.from(stageMap.entries()).map(([name, s]) => ({
        name,
        total: s.total,
        finished: s.finished,
        live: s.live,
        is_finished: s.total > 0 && s.finished === s.total,
        is_active: s.live > 0 || (s.finished < s.total && s.total > 0),
      }));
    }
    return (FALLBACK_CUP_STAGES || []).map((name) => ({
      name,
      total: 0,
      finished: 0,
      live: 0,
      is_finished: false,
      is_active: false,
    }));
  }, [cupBracketData, cupMatches, FALLBACK_CUP_STAGES]);

  const CUP_STAGES = useMemo(() => {
    return (dynamicCupStages || []).length > 0 ? dynamicCupStages.map((s) => s.name) : FALLBACK_CUP_STAGES;
  }, [dynamicCupStages, FALLBACK_CUP_STAGES]);

  // Sync selectedCupStage to the earliest active (unplayed/live) stage
  useEffect(() => {
    if ((dynamicCupStages || []).length > 0) {
      const exists = dynamicCupStages.some((s) => s.name === selectedCupStage);
      if (!exists) {
        const activeStage = dynamicCupStages.find((s) => s.live > 0) ||
                            dynamicCupStages.find((s) => !s.is_finished && s.total > 0) ||
                            dynamicCupStages[0];
        if (activeStage?.name) {
          setSelectedCupStage(activeStage.name);
        }
      }
    }
  }, [dynamicCupStages, selectedCupStage]);

  // Cup stage filter memo (isolated per selected cup stage)
  const stageFilteredCupMatches = useMemo(() => {
    return (cupMatches || []).filter((m) => {
      if (!m) return false;
      const normStage = String(m?.round_name || '').replace(/\u200c/g, '').trim();
      const normSelected = String(selectedCupStage || '').replace(/\u200c/g, '').trim();
      if (normSelected && !normStage.includes(normSelected) && !normSelected.includes(normStage)) {
        return false;
      }
      if (matchFilter === 'ALL') return true;
      return m.status === matchFilter;
    });
  }, [cupMatches, selectedCupStage, matchFilter]);

  // Battle Royale Bracket & Round Memos
  const brWbRounds = useMemo(() => brBracketData?.winners_bracket || [], [brBracketData]);
  const brLbRounds = useMemo(() => brBracketData?.losers_bracket || [], [brBracketData]);
  const brGfMatches = useMemo(() => brBracketData?.grand_final || [], [brBracketData]);
  const brChampion = useMemo(() => brBracketData?.champion || null, [brBracketData]);
  const brStats = useMemo(() => brBracketData?.stats || { total_matches: 0, finished_matches: 0, remaining_matches: 0 }, [brBracketData]);

  // Sync active selected round to earliest active round if empty or finished
  useEffect(() => {
    if ((brWbRounds || []).length > 0) {
      const exists = brWbRounds.some((r) => (r.round_name || r.name || String(r.round_number)) === selectedBrWbRound);
      if (!exists) {
        const activeR = brWbRounds.find((r) => (r.matches || []).some((m) => m.status !== 'FINISHED')) || brWbRounds[0];
        const rKey = activeR?.round_name || activeR?.name || String(activeR?.round_number || '');
        if (rKey) setSelectedBrWbRound(rKey);
      }
    }
  }, [brWbRounds, selectedBrWbRound]);

  useEffect(() => {
    if ((brLbRounds || []).length > 0) {
      const exists = brLbRounds.some((r) => (r.round_name || r.name || String(r.round_number)) === selectedBrLbRound);
      if (!exists) {
        const activeR = brLbRounds.find((r) => (r.matches || []).some((m) => m.status !== 'FINISHED')) || brLbRounds[0];
        const rKey = activeR?.round_name || activeR?.name || String(activeR?.round_number || '');
        if (rKey) setSelectedBrLbRound(rKey);
      }
    }
  }, [brLbRounds, selectedBrLbRound]);

  const currentBrWbMatches = useMemo(() => {
    const round = brWbRounds.find((r) => (r.round_name || r.name || String(r.round_number)) === selectedBrWbRound) || brWbRounds[0];
    return round?.matches || [];
  }, [brWbRounds, selectedBrWbRound]);

  const currentBrLbMatches = useMemo(() => {
    const round = brLbRounds.find((r) => (r.round_name || r.name || String(r.round_number)) === selectedBrLbRound) || brLbRounds[0];
    return round?.matches || [];
  }, [brLbRounds, selectedBrLbRound]);

  const allBrMatchesChronological = useMemo(() => {
    if (brMatches && brMatches.length > 0) {
      return [...brMatches].sort((a, b) => (a.id || 0) - (b.id || 0));
    }
    const list = [];
    (brWbRounds || []).forEach((r) => (r.matches || []).forEach((m) => list.push(m)));
    (brLbRounds || []).forEach((r) => (r.matches || []).forEach((m) => list.push(m)));
    (brGfMatches || []).forEach((m) => list.push(m));
    return list.sort((a, b) => (a.id || 0) - (b.id || 0));
  }, [brMatches, brWbRounds, brLbRounds, brGfMatches]);

  const filteredBrScheduleMatches = useMemo(() => {
    return (allBrMatchesChronological || []).filter((m) => {
      if (!m) return false;
      if (matchFilter === 'ALL') return true;
      return m.status === matchFilter;
    });
  }, [allBrMatchesChronological, matchFilter]);

  // -------------------------------------------------------------
  // 2. REFEREE CONTROL ROOM STATE & 4-MODULAR TABS (R5)
  // -------------------------------------------------------------
  const [selectedLiveMatch, setSelectedLiveMatch] = useState(() => {
    try {
      const saved = sessionStorage.getItem('vml_admin_selected_live_match');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (selectedLiveMatch) {
        sessionStorage.setItem('vml_admin_selected_live_match', JSON.stringify(selectedLiveMatch));
      } else {
        sessionStorage.removeItem('vml_admin_selected_live_match');
      }
    } catch (_e) {}
  }, [selectedLiveMatch]);

  const [refereeDeskTab, setRefereeDeskTab] = useState(() => {
    try {
      return sessionStorage.getItem('vml_admin_referee_desk_tab') || 'live_desk';
    } catch {
      return 'live_desk';
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('vml_admin_referee_desk_tab', refereeDeskTab);
    } catch (_e) {}
  }, [refereeDeskTab]);

  const [refereeRoomOrigin, setRefereeRoomOrigin] = useState(() => {
    try {
      const saved = sessionStorage.getItem('vml_admin_referee_origin');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (refereeRoomOrigin) {
        sessionStorage.setItem('vml_admin_referee_origin', JSON.stringify(refereeRoomOrigin));
      } else {
        sessionStorage.removeItem('vml_admin_referee_origin');
      }
    } catch (_e) {}
  }, [refereeRoomOrigin]);

  const activeMatchIdRef = useRef(selectedLiveMatch?.id || null);
  useEffect(() => {
    activeMatchIdRef.current = selectedLiveMatch?.id || null;
  }, [selectedLiveMatch?.id]);

  const handleExitRefereeRoom = useCallback(() => {
    activeMatchIdRef.current = null;
    setSelectedLiveMatch(null);
    setShowPostMatchCardView(false);
    try {
      sessionStorage.removeItem('vml_admin_selected_live_match');
      localStorage.removeItem('vml_admin_target_match_id');
    } catch (_e) {}

    // Clean match_id/matchId URL query parameters without reloading
    try {
      if (typeof window !== 'undefined' && window.location) {
        const url = new URL(window.location.href);
        if (url.searchParams.has('match_id') || url.searchParams.has('matchId')) {
          url.searchParams.delete('match_id');
          url.searchParams.delete('matchId');
          window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
        }
      }
    } catch (_e) {}

    // Restore origin destination
    if (refereeRoomOrigin) {
      if (refereeRoomOrigin.sub) {
        setActiveSub(refereeRoomOrigin.sub);
      }
      if (refereeRoomOrigin.tournamentMode) {
        setTournamentMode(refereeRoomOrigin.tournamentMode);
      }
      if (refereeRoomOrigin.cupTournamentId) {
        setSelectedCupTournamentId(refereeRoomOrigin.cupTournamentId);
      }
      if (refereeRoomOrigin.brTournamentId) {
        setSelectedBrTournamentId(refereeRoomOrigin.brTournamentId);
      }
      setRefereeRoomOrigin(null);
      try {
        sessionStorage.removeItem('vml_admin_referee_origin');
      } catch (_e) {}
    } else {
      // Intelligent fallback based on match properties if origin was not set
      if (
        selectedLiveMatch?.tournament_mode === 'battle_royale' ||
        String(selectedLiveMatch?.round_name || '').includes('برنده‌ها') ||
        String(selectedLiveMatch?.round_name || '').includes('بازنده‌ها') ||
        String(selectedLiveMatch?.round_name || '').includes('نبرد رویال')
      ) {
        setTournamentMode('battle_royale');
      } else if (
        selectedLiveMatch?.is_knockout ||
        String(selectedLiveMatch?.round_name || '').includes('حذفی')
      ) {
        setTournamentMode('cup');
      }
    }
  }, [refereeRoomOrigin, selectedLiveMatch]);

  // Sync Browser History with Referee Room so back button closes it smoothly
  useEffect(() => {
    if (selectedLiveMatch?.id) {
      try {
        if (!window.history.state || window.history.state.vml_referee_match !== selectedLiveMatch.id) {
          window.history.pushState({ vml_referee_match: selectedLiveMatch.id }, '');
        }
      } catch (_e) {}

      const handlePopState = () => {
        if (activeMatchIdRef.current) {
          handleExitRefereeRoom();
        }
      };

      window.addEventListener('popstate', handlePopState);
      return () => {
        window.removeEventListener('popstate', handlePopState);
      };
    }
  }, [selectedLiveMatch?.id, handleExitRefereeRoom]);


  const [liveMatchDetails, setLiveMatchDetails] = useState(null);
  const [selectedLiveTeamSwitch, setSelectedLiveTeamSwitch] = useState('home'); // 'home' | 'away'
  const [streamInput, setStreamInput] = useState(liveStreamUrl || 'https://www.aparat.com/embed/live/VML.Emad');
  const [eventMinute, setEventMinute] = useState(1);
  const [stoppageInput, setStoppageInput] = useState(0);
  const [adminTacticTab, setAdminTacticTab] = useState('attack'); // 'attack' | 'defense' | 'advanced'
  const [showPostMatchCardView, setShowPostMatchCardView] = useState(false);
  const [isSyncingLineup, setIsSyncingLineup] = useState(false);

  // -------------------------------------------------------------
  // R4: IN-GAME CHANGES DESK (Pending Requests Queue & History)
  // -------------------------------------------------------------
  const [inGameChangesTeamTab, setInGameChangesTeamTab] = useState('all'); // 'all' | 'home' | 'away'
  const [pendingChangesQueue, setPendingChangesQueue] = useState([]);
  const [processedChangesHistory, setProcessedChangesHistory] = useState([]);
  const [submittingChangeId, setSubmittingChangeId] = useState(null);

  // Home and Away Tactical & GamePlan Data
  const [teamGameplanData, setTeamGameplanData] = useState(() => {
    try {
      const saved = sessionStorage.getItem('vml_admin_team_gameplan_data');
      return saved ? JSON.parse(saved) : {
        home: {
          gameplan: null,
          tactics: {},
          formation: '4-3-3',
          starters: [],
          subs: [],
          reserves: [],
          players: [],
        },
        away: {
          gameplan: null,
          tactics: {},
          formation: '4-3-3',
          starters: [],
          subs: [],
          reserves: [],
          players: [],
        },
      };
    } catch {
      return {
        home: {
          gameplan: null,
          tactics: {},
          formation: '4-3-3',
          starters: [],
          subs: [],
          reserves: [],
          players: [],
        },
        away: {
          gameplan: null,
          tactics: {},
          formation: '4-3-3',
          starters: [],
          subs: [],
          reserves: [],
          players: [],
        },
      };
    }
  });

  useEffect(() => {
    try {
      if (teamGameplanData?.home?.starters?.length || teamGameplanData?.away?.starters?.length) {
        sessionStorage.setItem('vml_admin_team_gameplan_data', JSON.stringify(teamGameplanData));
      }
    } catch (_e) {}
  }, [teamGameplanData]);

  // -------------------------------------------------------------
  // R5: MATCH TEAM STATS DESK (Home & Away Side-by-Side)
  // -------------------------------------------------------------
  const DEFAULT_DESK_TEAM_STATS = {
    possession_percent: 50,
    shots: 0,
    shots_on_target: 0,
    fouls: 0,
    offsides: 0,
    corners: 0,
    free_kicks: 0,
    passes: 0,
    passes_completed: 0,
    crosses: 0,
    interceptions: 0,
    tackles: 0,
    saves: 0,
  };
  const [deskTeamStats, setDeskTeamStats] = useState({
    home: { ...DEFAULT_DESK_TEAM_STATS },
    away: { ...DEFAULT_DESK_TEAM_STATS },
  });
  const [savingDeskTeamStats, setSavingDeskTeamStats] = useState(false);

  // -------------------------------------------------------------
  // R5: PLAYER RATINGS & MINUTES DESK (Home & Away Roster Tables)
  // -------------------------------------------------------------
  const [deskRatingsSide, setDeskRatingsSide] = useState('home'); // 'home' | 'away'
  const [deskRatingsHome, setDeskRatingsHome] = useState([]);
  const [deskRatingsAway, setDeskRatingsAway] = useState([]);
  const [motmPlayerId, setMotmPlayerId] = useState(null);
  const [savingDeskRatings, setSavingDeskRatings] = useState(false);

  // Helper to compute live badges for players based on match event history
  const computePlayerMatchBadges = (player, events = []) => {
    if (!player) return player;
    const pId = String(player.id || player.player_id || '');
    let in_match_goals = 0;
    let in_match_assists = 0;
    let own_goals = 0;
    let yellowCards = 0;
    let isRed = false;
    let isInjured = false;
    let subMinute = null;
    let subOutMinute = null;
    let subInMinute = null;
    let isSubOut = false;
    let isSubIn = false;

    (events || []).forEach((ev) => {
      if (ev.is_undone) return;
      const evPlayerId = String(ev.player_id || ev.player?.id || ev.player || '');
      const evAssistId = String(ev.assist_player_id || ev.assist_player?.id || ev.assist_player || '');
      const evType = ev.event_type || ev.type;

      if (evPlayerId === pId) {
        if (evType === 'GOAL' || evType === 'PENALTY_SCORED') {
          in_match_goals += 1;
        } else if (evType === 'OWN_GOAL') {
          own_goals += 1;
        } else if (evType === 'YELLOW') {
          yellowCards += 1;
          if (yellowCards >= 2) isRed = true;
        } else if (evType === 'SECOND_YELLOW' || evType === 'RED') {
          isRed = true;
          yellowCards = Math.max(yellowCards, evType === 'SECOND_YELLOW' ? 2 : 1);
        } else if (evType === 'INJURY') {
          isInjured = true;
        } else if (evType === 'SUB' || evType === 'SUB_OUT') {
          subOutMinute = ev.minute;
          subMinute = ev.minute;
          isSubOut = true;
        } else if (evType === 'SUB_IN') {
          subInMinute = ev.minute;
          isSubIn = true;
        }
      }

      if (evAssistId === pId || (evType === 'ASSIST' && evPlayerId === pId)) {
        in_match_assists += 1;
      }
    });

    return {
      ...player,
      in_match_goals,
      goals: in_match_goals,
      in_match_assists,
      assists: in_match_assists,
      own_goals,
      in_match_own_goals: own_goals,
      yellowCards,
      isRed,
      isInjured,
      subMinute: subOutMinute || subMinute || player.subMinute || player.subOutMinute,
      subOutMinute: subOutMinute || subMinute || player.subOutMinute || player.subMinute,
      isSubOut: Boolean(isSubOut || subOutMinute || subMinute || player.isSubOut),
      subInMinute: subInMinute || player.subInMinute,
      isSubIn: Boolean(isSubIn || subInMinute || player.isSubIn),
    };
  };

  // Real-time Tactical Attitude Level Alert State (Admin Referee Room)
  const [attitudeAlertBanner, setAttitudeAlertBanner] = useState(null);
  const prevAttitudeLevelsRef = useRef({ home: null, away: null, matchId: null });

  useEffect(() => {
    if (attitudeAlertBanner) {
      const timer = setTimeout(() => {
        setAttitudeAlertBanner(null);
      }, 15000);
      return () => clearTimeout(timer);
    }
  }, [attitudeAlertBanner?.timestamp]);

  // Fetch full live match state from server
  const fetchLiveMatchState = async (matchId) => {
    if (!matchId) return;
    try {
      const res = await matchApi.getMatchLiveState(matchId);
      if (activeMatchIdRef.current !== matchId) return;
      if (res.data) {
        setLiveMatchDetails(res.data);
        if (res.data.match) {
          const m = res.data.match;
          const newHomeLevel = m.home_attitude_level ?? 0;
          const newAwayLevel = m.away_attitude_level ?? 0;
          const prev = prevAttitudeLevelsRef.current;

          // Check if attitude level changed
          if (prev.matchId === matchId) {
            const homeChanged = prev.home !== null && prev.home !== newHomeLevel;
            const awayChanged = prev.away !== null && prev.away !== newAwayLevel;

            if (homeChanged || awayChanged) {
              const changedSide = homeChanged ? 'home' : 'away';
              const teamName = homeChanged
                ? (m.home_team_name || m.home || 'تیم میزبان')
                : (m.away_team_name || m.away || 'تیم میهمان');
              const level = homeChanged ? newHomeLevel : newAwayLevel;
              const LEVEL_LABELS = {
                '-1': 'دفاعی (-1) 🛡️',
                '0': 'عادی و متعادل (0) ⚖️',
                '1': 'هجومی (+1) ⚡',
                '2': 'تمام‌تهاجمی (+2) - مدافع وسط جلو ⚔️',
              };

              setAttitudeAlertBanner({
                teamName,
                side: changedSide,
                sideLabel: homeChanged ? 'میزبان' : 'میهمان',
                level,
                levelLabel: LEVEL_LABELS[String(level)] || 'متعادل',
                timestamp: Date.now(),
              });

              notificationSoundService.playMatchAlertChime(true);
            }
          }

          prevAttitudeLevelsRef.current = {
            matchId,
            home: newHomeLevel,
            away: newAwayLevel,
          };

          setSelectedLiveMatch((prev) => {
            if (!prev || activeMatchIdRef.current !== matchId) return null;
            return {
              ...prev,
              ...res.data.match,
              home: res.data.match.home_team_name || prev?.home,
              away: res.data.match.away_team_name || prev?.away,
              homeId: res.data.match.home_team,
              awayId: res.data.match.away_team,
            };
          });
          setEventMinute(res.data.match.current_minute || 1);
          setStoppageInput(res.data.match.stoppage_time || 0);

          // Populate existing team stats if returned by server
          if (res.data.match.team_stats && res.data.match.team_stats.length > 0) {
            const hStat = res.data.match.team_stats.find((s) => s.team === res.data.match.home_team || s.team_id === res.data.match.home_team);
            const aStat = res.data.match.team_stats.find((s) => s.team === res.data.match.away_team || s.team_id === res.data.match.away_team);
            setDeskTeamStats({
              home: hStat ? { ...DEFAULT_DESK_TEAM_STATS, ...hStat } : deskTeamStats.home,
              away: aStat ? { ...DEFAULT_DESK_TEAM_STATS, ...aStat } : deskTeamStats.away,
            });
          }

          // Populate in-game changes from server
          if (res.data.match.in_game_changes) {
            const hId = res.data.match.home_team || res.data.match.homeId;
            const hNum = Number(typeof hId === 'object' ? (hId.id || hId.pk) : hId);
            const pending = res.data.match.in_game_changes.filter((c) => c.status === 'PENDING').map((c) => {
              const cNum = Number(typeof c.team === 'object' ? (c.team.id || c.team.pk) : (c.team || c.team_id));
              const isHome = c.is_home !== undefined ? Boolean(c.is_home) : (c.teamSide ? c.teamSide === 'home' : (cNum === hNum));
              return {
                ...c,
                teamSide: isHome ? 'home' : 'away',
                timestamp: c.created_at ? new Date(c.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '',
              };
            });
            const processed = res.data.match.in_game_changes.filter((c) => c.status !== 'PENDING').map((c) => {
              const cNum = Number(typeof c.team === 'object' ? (c.team.id || c.team.pk) : (c.team || c.team_id));
              const isHome = c.is_home !== undefined ? Boolean(c.is_home) : (c.teamSide ? c.teamSide === 'home' : (cNum === hNum));
              return {
                ...c,
                teamSide: isHome ? 'home' : 'away',
                processedAt: c.applied_at ? new Date(c.applied_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : (c.created_at ? new Date(c.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : ''),
              };
            });
            setPendingChangesQueue(pending);
            setProcessedChangesHistory(processed);
          }
        }

        // Live badge synchronization: update home & away player cards with FotMob badges
        if (res.data.events && Array.isArray(res.data.events)) {
          const evs = res.data.events;
          const stats = res.data.match?.player_stats || [];
          const getRating = (playerId) => {
            const s = (stats || []).find((st) => String(st.player_id || st.player || st.id) === String(playerId));
            return s?.rating || s?.match_rating || null;
          };
          setTeamGameplanData((prev) => ({
            ...prev,
            home: {
              ...prev.home,
              starters: (prev.home?.starters || []).map((p) => {
                const b = computePlayerMatchBadges(p, evs);
                return { ...b, match_rating: getRating(p.id) || p.match_rating || p.rating };
              }),
              subs: (prev.home?.subs || []).map((p) => {
                const b = computePlayerMatchBadges(p, evs);
                return { ...b, match_rating: getRating(p.id) || p.match_rating || p.rating };
              }),
            },
            away: {
              ...prev.away,
              starters: (prev.away?.starters || []).map((p) => {
                const b = computePlayerMatchBadges(p, evs);
                return { ...b, match_rating: getRating(p.id) || p.match_rating || p.rating };
              }),
              subs: (prev.away?.subs || []).map((p) => {
                const b = computePlayerMatchBadges(p, evs);
                return { ...b, match_rating: getRating(p.id) || p.match_rating || p.rating };
              }),
            },
          }));
        }
      }
    } catch (_e) {}
  };

  useEffect(() => {
    if (selectedLiveMatch?.id) {
      fetchLiveMatchState(selectedLiveMatch.id);
      const interval = setInterval(() => fetchLiveMatchState(selectedLiveMatch.id), 2500);
      return () => clearInterval(interval);
    }
  }, [selectedLiveMatch?.id]);

  // Load tactical gameplans and roster players for both teams
  const reloadTeamGameplans = async () => {
    if (!selectedLiveMatch) return;
    const getTeamId = (val) => {
      if (!val) return null;
      if (typeof val === 'object') return val.id || val.pk || null;
      const num = Number(val);
      return isNaN(num) ? val : num;
    };

    const homeId = getTeamId(selectedLiveMatch.home_team) || getTeamId(selectedLiveMatch.home_team_id) || getTeamId(selectedLiveMatch.homeId) || getTeamId(selectedLiveMatch.home);
    const awayId = getTeamId(selectedLiveMatch.away_team) || getTeamId(selectedLiveMatch.away_team_id) || getTeamId(selectedLiveMatch.awayId) || getTeamId(selectedLiveMatch.away);

    const processTeamData = (data) => {
      const gp = data?.gameplan || {};
      const teamObj = data?.team || {};
      let rawPlayers = Array.isArray(teamObj.players) ? [...teamObj.players] : [];
      const gpPlayersData = Array.isArray(gp.players_data) ? gp.players_data : [];

      // If teamObj.players is empty but gp.players_data has players, reconstruct rawPlayers from gp.players_data
      if (rawPlayers.length === 0 && gpPlayersData.length > 0) {
        rawPlayers = gpPlayersData.map((p, idx) => ({
          id: p.player_id || p.id || idx + 1,
          name: p.name || `بازیکن ${idx + 1}`,
          naturalPosition: p.naturalPosition || p.position || 'CM',
          position: p.position || p.naturalPosition || 'CM',
          tacticalPosition: p.position || null,
          shirt_number: p.shirt_number || p.kit_number || idx + 1,
          is_starting: p.is_starting !== undefined ? Boolean(p.is_starting) : idx < 11,
          x_coord: p.x_coord,
          y_coord: p.y_coord,
          stamina: Number(p.virtual_stamina) || 90,
          virtual_stamina: Number(p.virtual_stamina) || 90,
          rating: p.rating || p.overall_rating || 7.0,
          overall_rating: p.overall_rating || p.rating || 75,
          photo_url: p.photo_url || null,
        }));
      }

      const gpPlayersMap = new Map();
      if (gpPlayersData.length > 0) {
        gpPlayersData.forEach((item) => {
          const pid = item.player_id || item.id;
          if (pid) gpPlayersMap.set(String(pid), item);
        });
      }

      const formattedPlayers = rawPlayers.map((p, idx) => {
        const custom = gpPlayersMap.get(String(p.id));
        return {
          ...p,
          id: String(p.id),
          name: p.name,
          naturalPosition: p.naturalPosition || p.position,
          position: custom?.position || p.tacticalPosition || p.position || p.naturalPosition,
          tacticalPosition: custom?.position || p.tacticalPosition || null,
          shirt_number: p.shirt_number || p.kit_number || idx + 1,
          is_starting: custom && custom.is_starting !== undefined ? Boolean(custom.is_starting) : Boolean(p.is_starting),
          x_coord: custom && custom.x_coord != null ? custom.x_coord : p.x_coord,
          y_coord: custom && custom.y_coord != null ? custom.y_coord : p.y_coord,
          stamina: Number(p.virtual_stamina) || 90,
          virtual_stamina: Number(p.virtual_stamina) || 90,
          rating: p.rating || 7.0,
          overall_rating: p.overall_rating || p.rating || 75,
          photo_url: p.photo_url || null,
        };
      });

      let starters = formattedPlayers.filter((p) => p.is_starting);
      let nonStarting = formattedPlayers.filter((p) => !p.is_starting);

      if (starters.length < 11 && nonStarting.length > 0) {
        const needed = Math.min(11 - starters.length, nonStarting.length);
        const promoted = nonStarting.slice(0, needed);
        starters = [...starters, ...promoted.map((p) => ({ ...p, is_starting: true }))];
        nonStarting = nonStarting.slice(needed);
      }

      const currentEvents = liveMatchDetails?.events || [];
      const badgedStarters = starters.map((p) => computePlayerMatchBadges(p, currentEvents));
      const badgedSubs = nonStarting.slice(0, 11).map((p) => computePlayerMatchBadges(p, currentEvents));
      const badgedReserves = nonStarting.slice(11).map((p) => computePlayerMatchBadges(p, currentEvents));

      return {
        gameplan: gp,
        tactics: gp,
        formation: gp.formation || teamObj.default_formation || '4-3-3',
        starters: badgedStarters,
        subs: badgedSubs,
        reserves: badgedReserves,
        players: formattedPlayers,
      };
    };

    let dataHome = null;
    let dataAway = null;

    if (homeId) {
      try {
        const resHome = await teamApi.getGameplan(homeId, selectedLiveMatch.id);
        dataHome = resHome.data;
        if (dataHome) {
          if ((!dataHome.team?.players || dataHome.team.players.length === 0) && (!dataHome.gameplan?.players_data || dataHome.gameplan.players_data.length === 0)) {
            try {
              const teamDetail = await teamApi.getTeam(homeId);
              if (teamDetail.data?.players?.length > 0) {
                dataHome = { ...dataHome, team: { ...dataHome.team, ...teamDetail.data } };
              }
            } catch (_tErr) {}
          }
          const parsed = processTeamData(dataHome);
          setTeamGameplanData((prev) => ({ ...prev, home: parsed }));
          setDeskRatingsHome(
            parsed.players.map((p) => ({
              player_id: p.id,
              name: p.name,
              position: p.position || p.naturalPosition,
              photo_url: p.photo_url,
              minutes_played: p.is_starting ? 90 : 0,
              rating: p.is_starting ? 7.0 : 6.0,
              was_starter: p.is_starting,
              goals: 0,
              assists: 0,
            }))
          );
        }
      } catch (errHome) {
        console.warn('Failed to load home gameplan', errHome);
        try {
          const teamDetail = await teamApi.getTeam(homeId);
          if (teamDetail.data) {
            const parsed = processTeamData({ team: teamDetail.data, gameplan: teamDetail.data.gameplan || {} });
            setTeamGameplanData((prev) => ({ ...prev, home: parsed }));
          }
        } catch (_fallbackErr) {}
      }
    }

    if (awayId) {
      try {
        const resAway = await teamApi.getGameplan(awayId, selectedLiveMatch.id);
        dataAway = resAway.data;
        if (dataAway) {
          if ((!dataAway.team?.players || dataAway.team.players.length === 0) && (!dataAway.gameplan?.players_data || dataAway.gameplan.players_data.length === 0)) {
            try {
              const teamDetail = await teamApi.getTeam(awayId);
              if (teamDetail.data?.players?.length > 0) {
                dataAway = { ...dataAway, team: { ...dataAway.team, ...teamDetail.data } };
              }
            } catch (_tErr) {}
          }
          const parsed = processTeamData(dataAway);
          setTeamGameplanData((prev) => ({ ...prev, away: parsed }));
          setDeskRatingsAway(
            parsed.players.map((p) => ({
              player_id: p.id,
              name: p.name,
              position: p.position || p.naturalPosition,
              photo_url: p.photo_url,
              minutes_played: p.is_starting ? 90 : 0,
              rating: p.is_starting ? 7.0 : 6.0,
              was_starter: p.is_starting,
              goals: 0,
              assists: 0,
            }))
          );
        }
      } catch (errAway) {
        console.warn('Failed to load away gameplan', errAway);
        try {
          const teamDetail = await teamApi.getTeam(awayId);
          if (teamDetail.data) {
            const parsed = processTeamData({ team: teamDetail.data, gameplan: teamDetail.data.gameplan || {} });
            setTeamGameplanData((prev) => ({ ...prev, away: parsed }));
          }
        } catch (_fallbackErr) {}
      }
    }

    if (dataHome?.gameplan || dataAway?.gameplan) {
      setSelectedLiveMatch((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          home_lineup_ready: dataHome?.gameplan?.is_submitted !== undefined ? Boolean(dataHome.gameplan.is_submitted) : prev.home_lineup_ready,
          away_lineup_ready: dataAway?.gameplan?.is_submitted !== undefined ? Boolean(dataAway.gameplan.is_submitted) : prev.away_lineup_ready,
          home_preset_name: dataHome?.gameplan?.preset_name || prev.home_preset_name,
          away_preset_name: dataAway?.gameplan?.preset_name || prev.away_preset_name,
          home_formation: dataHome?.gameplan?.formation || prev.home_formation,
          away_formation: dataAway?.gameplan?.formation || prev.away_formation,
        };
      });
    }
  };

  useEffect(() => {
    if (!selectedLiveMatch?.id) return;
    reloadTeamGameplans();
    fetchLiveMatchState(selectedLiveMatch.id);

    // WebSocket real-time synchronization for coach submissions and referee room
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? '127.0.0.1:8000'
        : window.location.host;
    const wsUrl = `${protocol}//${host}/ws/match/${selectedLiveMatch.id}/`;

    let ws = null;
    let reconnectTimer = null;
    let pingTimer = null;
    let isMounted = true;

    const connectWs = () => {
      if (!isMounted) return;
      try {
        ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          clearInterval(pingTimer);
          pingTimer = setInterval(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
              try { ws.send(JSON.stringify({ type: 'ping' })); } catch (_e) {}
            }
          }, 25000);
        };

        ws.onmessage = async (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'pong') return;

            const getMatchTeamId = (val) => {
              if (!val) return null;
              if (typeof val === 'object') return val.id || val.pk || null;
              const n = Number(val);
              return isNaN(n) ? val : n;
            };
            const currentHomeTeamId = getMatchTeamId(selectedLiveMatch.home_team) || getMatchTeamId(selectedLiveMatch.home_team_id) || getMatchTeamId(selectedLiveMatch.homeId);
            const isHomeTeam = data.is_home !== undefined ? Boolean(data.is_home) : (Number(data.team_id) === Number(currentHomeTeamId));

            if (data.type === 'coach_tactics_submitted') {
              const teamName = data.team_name || (isHomeTeam ? selectedLiveMatch.home_team_name : selectedLiveMatch.away_team_name);

              setSelectedLiveMatch((prev) => prev ? ({
                ...prev,
                home_lineup_ready: isHomeTeam ? true : prev.home_lineup_ready,
                away_lineup_ready: !isHomeTeam ? true : prev.away_lineup_ready,
              }) : prev);

              notificationSoundService.playMatchAlertChime();
              showNotification(`🔔 ترکیب و تاکتیک‌های جدید از سوی سرمربی «${teamName}» به صورت زنده دریافت شد.`, 'info');
              await reloadTeamGameplans();
              await fetchLiveMatchState(selectedLiveMatch.id);
            } else if (data.type === 'new_in_game_change') {
              if (data.changes && Array.isArray(data.changes)) {
                const formattedChanges = data.changes.map((c) => ({
                  ...c,
                  teamSide: c.is_home !== undefined ? (c.is_home ? 'home' : 'away') : (c.teamSide || (isHomeTeam ? 'home' : 'away')),
                  timestamp: c.created_at ? new Date(c.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
                }));
                setPendingChangesQueue((prev) => [
                  ...formattedChanges.filter((c) => !prev.some((p) => p.id === c.id)),
                  ...prev,
                ]);
              }
              notificationSoundService.playMatchAlertChime();
              showNotification(`🔔 تغییرات حین بازی جدید از سوی سرمربی «${data.team_name}» دریافت شد.`, 'info');
              await reloadTeamGameplans();
              await fetchLiveMatchState(selectedLiveMatch.id);
            } else if (data.type === 'sub_request') {
              const newSub = {
                id: data.request_id || Date.now(),
                type: 'SUBSTITUTION',
                teamSide: isHomeTeam ? 'home' : 'away',
                team_id: data.team_id,
                team_name: data.team_name || (isHomeTeam ? selectedLiveMatch.home_team_name : selectedLiveMatch.away_team_name),
                player_out_name: data.player_out_name || 'بازیکن خروجی',
                player_in_name: data.player_in_name || 'بازیکن تعویضی',
                player_out_id: data.player_out_id,
                player_in_id: data.player_in_id,
                minute: data.minute || eventMinute,
                timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                status: 'PENDING',
              };

              setPendingChangesQueue((prev) => [newSub, ...prev]);
              notificationSoundService.playMatchAlertChime();
              showNotification(`🔄 درخواست تعویض زنده از سوی «${newSub.team_name}» ثبت شد.`, 'info');
              await reloadTeamGameplans();
              await fetchLiveMatchState(selectedLiveMatch.id);
            } else if (
              data.type === 'match_status' ||
              data.type === 'half_time' ||
              data.type === 'second_half_started' ||
              data.type === 'match_finished' ||
              data.type === 'new_event' ||
              data.type === 'event_deleted' ||
              data.type === 'substitution' ||
              data.type === 'coach_tactics_submitted' ||
              data.type === 'coach_tactics_updated' ||
              data.type === 'coach_tactics_applied' ||
              data.type === 'gameplan_submitted' ||
              data.type === 'live_tactics_updated' ||
              data.type === 'in_game_change_applied'
            ) {
              fetchLiveMatchState(selectedLiveMatch.id);
              reloadTeamGameplans();
            }
          } catch (_e) {}
        };

        ws.onclose = () => {
          clearInterval(pingTimer);
          if (isMounted) {
            reconnectTimer = setTimeout(connectWs, 3000);
          }
        };

        ws.onerror = () => {
          try { ws.close(); } catch (_e) {}
        };
      } catch (_e) {
        if (isMounted) {
          reconnectTimer = setTimeout(connectWs, 3500);
        }
      }
    };

    connectWs();

    return () => {
      isMounted = false;
      clearInterval(pingTimer);
      clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, [selectedLiveMatch?.id]);

  // -------------------------------------------------------------
  // AUTHORITATIVE REFEREE MASTER ACTIONS
  // -------------------------------------------------------------
  const handleRefereeControlAction = async (action, extraData = {}) => {
    if (!selectedLiveMatch?.id) return;
    try {
      const res = await matchApi.controlMatch(selectedLiveMatch.id, {
        action,
        ...extraData,
      });

      if (res.data) {
        showNotification(`عملیات داوری (${action}) با موفقیت در سرور اعمال و همگام‌سازی شد.`);
        fetchLiveMatchState(selectedLiveMatch.id);
        loadMatchesAndWeeks();
        if (selectedCupTournamentId) {
          loadCupMatches(selectedCupTournamentId);
          fetchCupBracket(selectedCupTournamentId);
        }
        if (selectedBrTournamentId) {
          loadBattleRoyaleMatches(selectedBrTournamentId);
          fetchBattleRoyaleBracket(selectedBrTournamentId);
        }
      }
    } catch (err) {
      showNotification(`خطا در ثبت دستور داور: ${err.response?.data?.error || 'خطای اتصال به سرور'}`, 'error');
    }
  };

  // Score Adjustment (+ / -)
  const handleScoreAdjust = async (teamSide, delta) => {
    if (!selectedLiveMatch?.id) return;
    const currentHome = selectedLiveMatch.home_score || 0;
    const currentAway = selectedLiveMatch.away_score || 0;
    const newHome = teamSide === 'home' ? Math.max(0, currentHome + delta) : currentHome;
    const newAway = teamSide === 'away' ? Math.max(0, currentAway + delta) : currentAway;

    try {
      await matchApi.updateStatus(selectedLiveMatch.id, {
        home_score: newHome,
        away_score: newAway,
      });
      setSelectedLiveMatch((prev) => ({ ...prev, home_score: newHome, away_score: newAway }));
      showNotification(`نتیجه بازی به ${newHome} - ${newAway} تغییر یافت.`);
    } catch (err) {
      showNotification('خطا در به‌روزرسانی گل', 'error');
    }
  };

  // Stoppage Time Update
  const handleSetStoppageTime = async (minutes) => {
    if (!selectedLiveMatch?.id) return;
    try {
      await matchApi.syncMatchClock(selectedLiveMatch.id, eventMinute, minutes, true);
      setStoppageInput(minutes);
      showNotification(`زمان تلف‌شده به +${minutes} دقیقه تنظیم شد.`);
    } catch (err) {
      showNotification('خطا در تنظیم وقت تلف‌شده', 'error');
    }
  };

  // -------------------------------------------------------------
  // R4: IN-GAME CHANGES APPROVAL & REJECTION ACTIONS
  // -------------------------------------------------------------
  const handleApproveInGameChange = async (request) => {
    if (!request || !selectedLiveMatch?.id) return;
    setSubmittingChangeId(request.id);

    // 1. Optimistically remove from pending queue and add to processed history
    setPendingChangesQueue((prev) => prev.filter((p) => String(p.id) !== String(request.id)));
    setProcessedChangesHistory((prev) => [
      {
        ...request,
        status: 'APPLIED',
        processedAt: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.filter((p) => String(p.id) !== String(request.id)),
    ]);

    // 2. Directly apply changes to teamGameplanData on the pitch
    const side = request.teamSide || (Number(request.team_id) === Number(selectedLiveMatch.home_team) ? 'home' : 'away');
    const category = request.change_category || (request.type === 'SUBSTITUTION' ? 'SUBSTITUTION' : 'TACTIC');
    const minute = request.minute || eventMinute || 45;

    setTeamGameplanData((prev) => {
      const currentSideData = prev[side];
      if (!currentSideData) return prev;

      let newStarters = [...(currentSideData.starters || [])];
      let newSubs = [...(currentSideData.subs || [])];
      let newReserves = [...(currentSideData.reserves || [])];
      let newFormation = currentSideData.formation;

      if (category === 'SUBSTITUTION') {
        const outId = String(request.diff_data?.player_out_id || request.player_out_id || '');
        const inId = String(request.diff_data?.player_in_id || request.player_in_id || '');

        const outIdx = newStarters.findIndex((p) => String(p.id) === outId);
        let inPlayer = newSubs.find((p) => String(p.id) === inId) ||
                       newReserves.find((p) => String(p.id) === inId) ||
                       (currentSideData.players || []).find((p) => String(p.id) === inId);

        if (outIdx !== -1 && inPlayer) {
          const outPlayer = newStarters[outIdx];

          // Substitute goes to starters at outPlayer's position & coords with GREEN arrow
          const promotedIn = {
            ...inPlayer,
            position: outPlayer.position,
            x_coord: outPlayer.x_coord,
            y_coord: outPlayer.y_coord,
            is_starting: true,
            isSubIn: true,
            subInMinute: minute,
          };

          // Outgoing player goes to bench, retaining all their stats & RED sub-out arrow
          const demotedOut = {
            ...outPlayer,
            is_starting: false,
            isSubOut: true,
            subOutMinute: minute,
            subMinute: minute,
          };

          newStarters[outIdx] = promotedIn;
          newSubs = [demotedOut, ...newSubs.filter((p) => String(p.id) !== inId && String(p.id) !== outId)];
          newReserves = newReserves.filter((p) => String(p.id) !== inId);
        }
      } else if (category === 'FORMATION') {
        newFormation = request.diff_data?.newFormation || request.formation || newFormation;
      } else if (category === 'POSITION') {
        if (request.diff_data?.swap) {
          const aId = String(request.diff_data.player_a_id);
          const bId = String(request.diff_data.player_b_id);
          const idxA = newStarters.findIndex((p) => String(p.id) === aId);
          const idxB = newStarters.findIndex((p) => String(p.id) === bId);
          if (idxA !== -1 && idxB !== -1) {
            const pA = newStarters[idxA];
            const pB = newStarters[idxB];
            newStarters[idxA] = {
              ...pA,
              position: request.diff_data.player_a_new_pos || pB.position,
              x_coord: pB.x_coord,
              y_coord: pB.y_coord,
            };
            newStarters[idxB] = {
              ...pB,
              position: request.diff_data.player_b_new_pos || pA.position,
              x_coord: pA.x_coord,
              y_coord: pA.y_coord,
            };
          }
        } else if (request.diff_data?.player_id) {
          const pId = String(request.diff_data.player_id);
          newStarters = newStarters.map((p) => {
            if (String(p.id) === pId) {
              return {
                ...p,
                position: request.diff_data.new_pos || p.position,
                x_coord: request.diff_data.x_coord != null ? request.diff_data.x_coord : p.x_coord,
                y_coord: request.diff_data.y_coord != null ? request.diff_data.y_coord : p.y_coord,
              };
            }
            return p;
          });
        }
      }

      return {
        ...prev,
        [side]: {
          ...currentSideData,
          formation: newFormation,
          starters: newStarters,
          subs: newSubs,
          reserves: newReserves,
        },
      };
    });

    try {
      if (request.id) {
        await matchApi.applyInGameChange(selectedLiveMatch.id, request.id);
      }

      showNotification(`درخواست تغییرات «${request.title || request.team_name}» تایید و در زمین مسابقه اعمال شد ✅`);
      await reloadTeamGameplans();
      fetchLiveMatchState(selectedLiveMatch.id);
    } catch (err) {
      showNotification(`خطا در تایید تغییرات: ${err.response?.data?.error || 'مشکل ارتباط با سرور'}`, 'error');
    } finally {
      setSubmittingChangeId(null);
    }
  };

  const handleRejectInGameChange = async (request) => {
    if (!request || !selectedLiveMatch?.id) return;
    setSubmittingChangeId(request.id);

    // Optimistically remove from pending queue and add to processed history
    setPendingChangesQueue((prev) => prev.filter((p) => String(p.id) !== String(request.id)));
    setProcessedChangesHistory((prev) => [
      {
        ...request,
        status: 'REJECTED',
        processedAt: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.filter((p) => String(p.id) !== String(request.id)),
    ]);

    try {
      if (request.id) {
        await matchApi.rejectInGameChange(selectedLiveMatch.id, request.id);
      }

      showNotification(`درخواست تغییرات «${request.title || request.team_name}» رد شد.`, 'info');
      fetchLiveMatchState(selectedLiveMatch.id);
    } catch (err) {
      showNotification(`خطا در رد درخواست: ${err.response?.data?.error || 'مشکل ارتباط با سرور'}`, 'error');
    } finally {
      setSubmittingChangeId(null);
    }
  };

  const handleBatchApproveAll = async (teamFilter = 'all') => {
    const targets = pendingChangesQueue.filter((r) => {
      if (teamFilter === 'all') return true;
      return r.teamSide === teamFilter;
    });

    for (const req of targets) {
      await handleApproveInGameChange(req);
    }
  };

  // -------------------------------------------------------------
  // ADMIN DIRECT PITCH EVENTS & LIVE SUBSTITUTION SYNC
  // -------------------------------------------------------------
  const handleAdminPitchLineupChange = (lineupData) => {
    if (!lineupData) return;
    setTeamGameplanData((prev) => ({
      ...prev,
      [selectedLiveTeamSwitch]: {
        ...prev[selectedLiveTeamSwitch],
        formation: lineupData.formation || prev[selectedLiveTeamSwitch]?.formation,
        starters: lineupData.startingXi || prev[selectedLiveTeamSwitch]?.starters,
        subs: lineupData.substitutes || prev[selectedLiveTeamSwitch]?.subs,
        reserves: lineupData.reserves || prev[selectedLiveTeamSwitch]?.reserves,
      },
    }));
  };

  // -------------------------------------------------------------
  // R5: MATCH TEAM STATS SUBMISSION (DESK TAB 3 - PES 2021)
  // -------------------------------------------------------------
  const handleDeskTeamStatsChange = (teamSide, metricKey, value) => {
    if (value === '') {
      setDeskTeamStats((prev) => ({
        ...prev,
        [teamSide]: { ...prev[teamSide], [metricKey]: '' },
      }));
      return;
    }
    const val = Math.max(0, parseInt(value, 10) || 0);
    setDeskTeamStats((prev) => {
      const updated = { ...prev, [teamSide]: { ...prev[teamSide], [metricKey]: val } };
      if (metricKey === 'possession_percent') {
        const otherSide = teamSide === 'home' ? 'away' : 'home';
        updated[otherSide].possession_percent = Math.min(100, Math.max(0, 100 - val));
      }
      return updated;
    });
  };

  const handleDeskTeamStatsIncrement = (teamSide, metricKey, delta) => {
    setDeskTeamStats((prev) => {
      const cur = Number(prev[teamSide]?.[metricKey] || 0);
      const nextVal = Math.max(0, cur + delta);
      const updated = { ...prev, [teamSide]: { ...prev[teamSide], [metricKey]: nextVal } };
      if (metricKey === 'possession_percent') {
        const otherSide = teamSide === 'home' ? 'away' : 'home';
        updated[otherSide].possession_percent = Math.min(100, Math.max(0, 100 - nextVal));
      }
      return updated;
    });
  };

  const handleSaveDeskTeamStats = async () => {
    if (!selectedLiveMatch?.id) return;
    setSavingDeskTeamStats(true);
    try {
      const homeTeamId = selectedLiveMatch.home_team || selectedLiveMatch.homeId;
      const awayTeamId = selectedLiveMatch.away_team || selectedLiveMatch.awayId;

      const sanitize = (s) => ({
        possession_percent: Math.min(100, Math.max(0, Number(s?.possession_percent) || 50)),
        shots: Math.max(0, Number(s?.shots) || 0),
        shots_on_target: Math.max(0, Number(s?.shots_on_target) || 0),
        fouls: Math.max(0, Number(s?.fouls) || 0),
        offsides: Math.max(0, Number(s?.offsides) || 0),
        corners: Math.max(0, Number(s?.corners) || 0),
        free_kicks: Math.max(0, Number(s?.free_kicks) || 0),
        passes: Math.max(0, Number(s?.passes) || 0),
        passes_completed: Math.max(0, Number(s?.passes_completed) || 0),
        crosses: Math.max(0, Number(s?.crosses) || 0),
        interceptions: Math.max(0, Number(s?.interceptions) || 0),
        tackles: Math.max(0, Number(s?.tackles) || 0),
        saves: Math.max(0, Number(s?.saves) || 0),
      });

      const cleanHome = sanitize(deskTeamStats.home);
      const cleanAway = sanitize(deskTeamStats.away);

      // Submit stats for Home and Away teams
      await Promise.all([
        matchApi.submitTeamStats(selectedLiveMatch.id, {
          team_id: homeTeamId,
          ...cleanHome,
        }),
        matchApi.submitTeamStats(selectedLiveMatch.id, {
          team_id: awayTeamId,
          ...cleanAway,
        }),
      ]);

      showNotification(`آمار ۱۰ گانه مسابقه #${selectedLiveMatch.id} (PES 2021) با موفقیت ثبت و ذخیره شد.`);
      fetchLiveMatchState(selectedLiveMatch.id);
    } catch (err) {
      showNotification(`خطا در ثبت آمار تیمی: ${err.response?.data?.error || 'مشکل ارتباط با سرور'}`, 'error');
    } finally {
      setSavingDeskTeamStats(false);
    }
  };

  // -------------------------------------------------------------
  // R5: PLAYER RATINGS & MINUTES SUBMISSION (DESK TAB 4)
  // -------------------------------------------------------------
  const handleUpdateDeskRating = (teamSide, playerId, field, val) => {
    if (teamSide === 'home') {
      setDeskRatingsHome((prev) =>
        prev.map((p) => (p.player_id === playerId ? { ...p, [field]: val } : p))
      );
    } else {
      setDeskRatingsAway((prev) =>
        prev.map((p) => (p.player_id === playerId ? { ...p, [field]: val } : p))
      );
    }
  };

  const handleSaveDeskPlayerRatings = async () => {
    if (!selectedLiveMatch?.id) return;
    setSavingDeskRatings(true);
    try {
      const combinedRoster = [...deskRatingsHome, ...deskRatingsAway];
      const payload = combinedRoster.map((p) => ({
        player_id: parseInt(p.player_id, 10) || p.player_id,
        minutes_played: parseInt(p.minutes_played, 10) || 0,
        rating: parseFloat(p.rating) || 6.0,
        was_starter: Boolean(p.was_starter),
        goals: parseInt(p.goals, 10) || 0,
        assists: parseInt(p.assists, 10) || 0,
        detailed_stats: p.detailed_stats || {},
      }));

      await matchApi.submitPlayerRatings(selectedLiveMatch.id, { players: payload });
      showNotification(`نمرات رسمی ${payload.length} بازیکن برای مسابقه #${selectedLiveMatch.id} ثبت گردید.`);
      fetchLiveMatchState(selectedLiveMatch.id);
    } catch (err) {
      showNotification(`خطا در ثبت نمرات: ${err.response?.data?.error || 'مشکل ارتباط با سرور'}`, 'error');
    } finally {
      setSavingDeskRatings(false);
    }
  };

  // -------------------------------------------------------------
  // MANUAL GAMEPLAN SYNC WITH SERVER
  // -------------------------------------------------------------
  const handleManualSyncLineup = async () => {
    if (!selectedLiveMatch?.id) return;
    setIsSyncingLineup(true);
    try {
      await reloadTeamGameplans();
      await fetchLiveMatchState(selectedLiveMatch.id);
      showNotification('ترکیب و تاکتیک‌های هر دو تیم با سرور همگام‌سازی شد 🔄');
    } catch {
      showNotification('خطا در همگام‌سازی ترکیب با سرور', 'error');
    } finally {
      setIsSyncingLineup(false);
    }
  };

  // -------------------------------------------------------------
  // ON-PITCH DIRECT EVENT REGISTRATION CALLBACK (FotMob Style)
  // -------------------------------------------------------------
  const handleOnPushPitchEvent = async (eventObj) => {
    if (!selectedLiveMatch?.id || !eventObj) return;
    try {
      const activeTeamId =
        selectedLiveTeamSwitch === 'home'
          ? (selectedLiveMatch.home_team?.id || selectedLiveMatch.home_team_id || (typeof selectedLiveMatch.home_team === 'object' ? selectedLiveMatch.home_team?.id : selectedLiveMatch.home_team) || selectedLiveMatch.homeId)
          : (selectedLiveMatch.away_team?.id || selectedLiveMatch.away_team_id || (typeof selectedLiveMatch.away_team === 'object' ? selectedLiveMatch.away_team?.id : selectedLiveMatch.away_team) || selectedLiveMatch.awayId);

      const rawEventType = eventObj.type || eventObj.event_type || 'INFO';

      // Revert / Undo event support
      if (rawEventType === 'UNDO' || rawEventType === 'UNDO_EVENT' || rawEventType === 'UNDO_GOAL') {
        const pId = eventObj.player_id || eventObj.player;
        const allEvs = liveMatchDetails?.events || selectedLiveMatch?.events || [];
        const targetEv = allEvs.slice().reverse().find((e) => !e.is_undone && String(e.player_id || e.player?.id || e.player || '') === String(pId));
        if (targetEv?.id) {
          await handleDeleteEvent(targetEv.id);
          showNotification(`آخرین رویداد «${targetEv.detail || targetEv.event_type}» با موفقیت لغو شد ↩️`);
          return;
        } else {
          showNotification(`رویدادی برای لغو در این بازیکن یافت نشد`, 'info');
          return;
        }
      }

      if (rawEventType === 'SUB') {
        const pOutId = parseInt(eventObj.player_out_id, 10);
        const pInId = parseInt(eventObj.player_in_id, 10);
        const curMin = parseInt(eventObj.minute || eventMinute || 45, 10);

        if (!pOutId || !pInId) return;

        // Authoritative backend control room substitution action
        await matchApi.controlMatch(selectedLiveMatch.id, {
          action: 'RECORD_SUBSTITUTION',
          team_id: activeTeamId,
          player_out_id: pOutId,
          player_in_id: pInId,
          minute: curMin,
        });

        showNotification(`تعویض زنده داوری با موفقیت ثبت، ذخیره و مخابره شد 🔄✅`);
        await reloadTeamGameplans();
        await fetchLiveMatchState(selectedLiveMatch.id);
        return;
      }

      const eventType = rawEventType === 'RATING' ? 'INFO' : rawEventType;
      const playerId = eventObj.player_id || eventObj.player || eventObj.player_obj?.id;
      const assistPlayerId = eventObj.assist_player_id || eventObj.assist_player || null;

      // Optimistic Score Bump
      const isHomeTeam = activeTeamId === (selectedLiveMatch.home_team || selectedLiveMatch.homeId);
      if (eventType === 'GOAL' || eventType === 'PENALTY_SCORED') {
        const curHome = Number(selectedLiveMatch.home_score) || 0;
        const curAway = Number(selectedLiveMatch.away_score) || 0;
        const nextHome = isHomeTeam ? curHome + 1 : curHome;
        const nextAway = !isHomeTeam ? curAway + 1 : curAway;
        setSelectedLiveMatch((prev) => ({ ...prev, home_score: nextHome, away_score: nextAway }));
      } else if (eventType === 'OWN_GOAL') {
        const curHome = Number(selectedLiveMatch.home_score) || 0;
        const curAway = Number(selectedLiveMatch.away_score) || 0;
        const nextHome = !isHomeTeam ? curHome + 1 : curHome;
        const nextAway = isHomeTeam ? curAway + 1 : curAway;
        setSelectedLiveMatch((prev) => ({ ...prev, home_score: nextHome, away_score: nextAway }));
      }

      const res = await matchApi.recordEvent(selectedLiveMatch.id, {
        event_type: eventType,
        minute: eventObj.minute || eventMinute || 45,
        team_id: activeTeamId,
        player_id: playerId,
        player: playerId,
        assist_player_id: assistPlayerId,
        detail: eventObj.text || eventObj.detail || 'رویداد زمین مسابقه',
      });

      const updatedHomeScore = res.data?.home_score ?? res.data?.match?.home_score;
      const updatedAwayScore = res.data?.away_score ?? res.data?.match?.away_score;

      if (updatedHomeScore !== undefined && updatedAwayScore !== undefined) {
        setSelectedLiveMatch((prev) => ({
          ...prev,
          home_score: updatedHomeScore,
          away_score: updatedAwayScore,
        }));
        setAllMatches((prevList) =>
          prevList.map((m) =>
            m.id === selectedLiveMatch.id
              ? { ...m, home_score: updatedHomeScore, away_score: updatedAwayScore }
              : m
          )
        );
      }

      showNotification(`رویداد «${eventObj.text || eventObj.type}» با موفقیت ثبت و نتیجه بروزرسانی شد ✅`);
      fetchLiveMatchState(selectedLiveMatch.id);
    } catch (err) {
      console.warn('Failed to record on-pitch event:', err);
      showNotification('خطا در ثبت رویداد مسابقه', 'error');
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!selectedLiveMatch?.id || !eventId) return;
    try {
      const res = await matchApi.deleteEvent(selectedLiveMatch.id, eventId);
      const updatedHomeScore = res.data?.home_score ?? res.data?.match?.home_score;
      const updatedAwayScore = res.data?.away_score ?? res.data?.match?.away_score;

      if (updatedHomeScore !== undefined && updatedAwayScore !== undefined) {
        setSelectedLiveMatch((prev) => ({
          ...prev,
          home_score: updatedHomeScore,
          away_score: updatedAwayScore,
        }));
        setAllMatches((prevList) =>
          prevList.map((m) =>
            m.id === selectedLiveMatch.id
              ? { ...m, home_score: updatedHomeScore, away_score: updatedAwayScore }
              : m
          )
        );
      }

      showNotification('رویداد با موفقیت لغو و نتیجه مسابقه اصلاح شد.');
      fetchLiveMatchState(selectedLiveMatch.id);
    } catch (err) {
      showNotification('خطا در لغو رویداد', 'error');
    }
  };

  // Match State calculations
  const matchStatus = selectedLiveMatch?.status || 'SCHEDULED';
  const halfStatus = selectedLiveMatch?.half_status || 'NOT_STARTED';

  const isMatchLive = matchStatus === 'LIVE';
  const isMatchFinished = matchStatus === 'FINISHED' || halfStatus === 'FINISHED';

  const is1stHalfStarted =
    isMatchLive || isMatchFinished || halfStatus === '1ST_HALF' || halfStatus === 'HALF_TIME' || halfStatus === '2ND_HALF';
  const isHalfTimeReached = halfStatus === 'HALF_TIME' || halfStatus === '2ND_HALF' || isMatchFinished;
  const is2ndHalfStarted = halfStatus === '2ND_HALF' || isMatchFinished;
  const isMatchConcluded = isMatchFinished;

  // Smart Real-time Auto-detection for Penalty Shootout in Knockout Matches
  useEffect(() => {
    const isKnockout = selectedLiveMatch?.is_knockout || tournamentMode === 'cup';
    if (isKnockout && (halfStatus === 'EXTRA_TIME' || halfStatus === 'PENALTIES')) {
      setShowPenaltyModal(true);
    }
  }, [halfStatus, selectedLiveMatch?.id, selectedLiveMatch?.is_knockout, tournamentMode]);

  const activeSideData = selectedLiveTeamSwitch === 'home' ? teamGameplanData.home : teamGameplanData.away;
  const activeTeamName =
    selectedLiveTeamSwitch === 'home'
      ? selectedLiveMatch?.home_team_name || selectedLiveMatch?.home || 'میزبان'
      : selectedLiveMatch?.away_team_name || selectedLiveMatch?.away || 'میهمان';
  const activeTactics = activeSideData.tactics || {};

  // Pending count badges for R4
  const homePendingCount = pendingChangesQueue.filter((r) => r.teamSide === 'home').length;
  const awayPendingCount = pendingChangesQueue.filter((r) => r.teamSide === 'away').length;
  const totalPendingChanges = pendingChangesQueue.length;

  // -------------------------------------------------------------
  // REGISTER COACH & TEAM STATE (SUBTAB 5)
  // -------------------------------------------------------------
  const [newCoach, setNewCoach] = useState({
    coachName: '',
    clubName: '',
    email: '',
    password: '',
    phoneNumber: '',
    budget: 850000000,
    wageCap: 10000,
  });

  const handleRegisterCoachSubmit = async (e) => {
    e.preventDefault();
    if (!newCoach.coachName.trim() || !newCoach.clubName) {
      showNotification('لطفاً نام مربی و نام باشگاه را وارد کنید.', 'error');
      return;
    }

    try {
      await adminApi.registerCoach({
        club_name: newCoach.clubName,
        budget: parseFloat(newCoach.budget) || 850000000,
        wage_cap: parseFloat(newCoach.wageCap) || 10000,
        username: newCoach.coachName.trim(),
        password: newCoach.password,
      });
      showNotification(`مربی «${newCoach.coachName}» برای باشگاه «${newCoach.clubName}» با موفقیت ثبت شد!`);
      loadMatchesAndWeeks();
      setNewCoach({
        coachName: '',
        clubName: '',
        email: '',
        password: '',
        phoneNumber: '',
        budget: 850000000,
        wageCap: 10000,
      });
    } catch (err) {
      showNotification(`خطا: ${err.response?.data?.error || 'مشکل ثبت مربی در سرور'}`, 'error');
    }
  };

  // -------------------------------------------------------------
  // PAYMENT REQUESTS STATE (TRANSACTIONS MANAGEMENT)
  // -------------------------------------------------------------
  const [adminPayments, setAdminPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [reviewingPayment, setReviewingPayment] = useState(null); // { payment, action: 'approve' | 'reject' }
  const [adminReviewNote, setAdminReviewNote] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [adminViewReceipt, setAdminViewReceipt] = useState(null);

  const fetchAdminPayments = useCallback(async () => {
    setLoadingPayments(true);
    try {
      const params = paymentStatusFilter !== 'ALL' ? { status: paymentStatusFilter } : {};
      const res = await economyApi.adminGetPaymentRequests(params);
      setAdminPayments(res.data || []);
    } catch (err) {
      console.warn('Failed to load admin payment requests', err);
      showNotification('خطا در دریافت لیست تراکنش‌ها', 'error');
    } finally {
      setLoadingPayments(false);
    }
  }, [paymentStatusFilter]);

  useEffect(() => {
    fetchAdminPayments();
  }, [fetchAdminPayments]);

  const handleAdminReviewSubmit = async () => {
    if (!reviewingPayment) return;
    const { payment, action } = reviewingPayment;
    if (action === 'reject' && !adminReviewNote.trim()) {
      showNotification('لطفاً دلیل رد درخواست را در بخش یادداشت وارد کنید.', 'error');
      return;
    }

    setIsSubmittingReview(true);
    try {
      await economyApi.adminReviewPayment(payment.id, {
        action,
        admin_note: adminReviewNote.trim(),
      });
      showNotification(
        action === 'approve'
          ? `واریز با موفقیت تایید شد و به حساب تیم ${payment.team_name || ''} اعمال گردید!`
          : `درخواست واریز تیم ${payment.team_name || ''} با موفقیت رد شد.`
      );
      setReviewingPayment(null);
      setAdminReviewNote('');
      fetchAdminPayments();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در ثبت بررسی ادمین', 'error');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const pendingPaymentsCount = useMemo(() => {
    return (adminPayments || []).filter((p) => p && p.status === 'PENDING_REVIEW').length;
  }, [adminPayments]);

  // -------------------------------------------------------------
  // STORE PACKAGES STATE (DIAMONDS & DOLLARS MANAGEMENT)
  // -------------------------------------------------------------
  const [adminPackages, setAdminPackages] = useState([]);
  const [loadingAdminPackages, setLoadingAdminPackages] = useState(false);
  const [packageFilter, setPackageFilter] = useState('ALL'); // 'ALL' | 'GEMS' | 'BUDGET' | 'ACTIVE' | 'INACTIVE'
  const [editingPackage, setEditingPackage] = useState(null); // form object or null
  const [isSavingPackage, setIsSavingPackage] = useState(false);
  const [isTogglingPackageId, setIsTogglingPackageId] = useState(null);
  const [deletingPackage, setDeletingPackage] = useState(null);

  const fetchAdminPackages = useCallback(async () => {
    setLoadingAdminPackages(true);
    try {
      const res = await economyApi.adminGetAllPackages();
      setAdminPackages(res.data || []);
    } catch (err) {
      console.warn('Failed to load admin store packages', err);
      showNotification('خطا در دریافت لیست بسته‌های فروشگاه', 'error');
    } finally {
      setLoadingAdminPackages(false);
    }
  }, []);

  useEffect(() => {
    fetchAdminPackages();
  }, [fetchAdminPackages]);

  const handleTogglePackage = async (pkg) => {
    if (!pkg?.id) return;
    setIsTogglingPackageId(pkg.id);
    try {
      const res = await economyApi.adminTogglePackage(pkg.id);
      showNotification(res.data?.message || 'وضعیت بسته تغییر یافت.');
      fetchAdminPackages();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در تغییر وضعیت بسته', 'error');
    } finally {
      setIsTogglingPackageId(null);
    }
  };

  const handleSavePackage = async (e) => {
    if (e) e.preventDefault();
    if (!editingPackage) return;
    if (!editingPackage.name?.trim()) {
      showNotification('لطفاً نام بسته را وارد کنید.', 'error');
      return;
    }
    if (!editingPackage.reward_amount || Number(editingPackage.reward_amount) <= 0) {
      showNotification('لطفاً مقدار ارز اعطایی معتبر وارد کنید.', 'error');
      return;
    }
    if (!editingPackage.price_irr || Number(editingPackage.price_irr) <= 0) {
      showNotification('لطفاً قیمت به تومان معتبر وارد کنید.', 'error');
      return;
    }

    setIsSavingPackage(true);
    try {
      const hasDiscount = Boolean(editingPackage.has_discount);
      const isCustomTag = editingPackage.tag_mode === 'custom';

      const payload = {
        name: editingPackage.name.trim(),
        currency_type: editingPackage.currency_type || 'GEMS',
        reward_amount: Number(editingPackage.reward_amount),
        bonus_amount: Number(editingPackage.bonus_amount || 0),
        badge_tag: isCustomTag ? '' : (editingPackage.badge_tag || ''),
        custom_tag_text: isCustomTag ? (editingPackage.custom_tag_text?.trim() || '') : '',
        custom_tag_color: isCustomTag ? (editingPackage.custom_tag_color || 'ROSE_FIRE') : '',
        discount_price_irr: hasDiscount && editingPackage.discount_price_irr ? Number(editingPackage.discount_price_irr) : null,
        discount_until: hasDiscount && editingPackage.discount_until ? editingPackage.discount_until : null,
        price_irr: Number(editingPackage.price_irr),
        description: editingPackage.description?.trim() || '',
        icon_code: editingPackage.icon_code?.trim() || '',
        sort_order: Number(editingPackage.sort_order || 0),
        is_active: editingPackage.is_active !== false,
      };

      if (editingPackage.id) {
        await economyApi.adminUpdatePackage(editingPackage.id, payload);
        showNotification(`بسته «${payload.name}» با موفقیت ویرایش شد.`);
      } else {
        await economyApi.adminCreatePackage(payload);
        showNotification(`بسته جدید «${payload.name}» با موفقیت ساخته شد.`);
      }

      setEditingPackage(null);
      fetchAdminPackages();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در ذخیره بسته', 'error');
    } finally {
      setIsSavingPackage(false);
    }
  };

  const handleDeletePackageConfirm = async () => {
    if (!deletingPackage?.id) return;
    setIsSavingPackage(true);
    try {
      const res = await economyApi.adminDeletePackage(deletingPackage.id);
      showNotification(res.data?.message || 'بسته غیرفعال شد.');
      setDeletingPackage(null);
      fetchAdminPackages();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در غیرفعال‌سازی بسته', 'error');
    } finally {
      setIsSavingPackage(false);
    }
  };

  // -------------------------------------------------------------
  // MASS REWARD & UNIVERSAL AIRDROP STATE
  // -------------------------------------------------------------
  const [massRewards, setMassRewards] = useState([]);
  const [loadingMassRewards, setLoadingMassRewards] = useState(false);
  const [rewardTitle, setRewardTitle] = useState('🎁 پاداش و عیدی ویژه مدیریت لیگ');
  const [rewardMessage, setRewardMessage] = useState('با آرزوی موفقیت برای کلیه تیم‌ها، این پاداش جهت تقویت باشگاه و ارتقای کادر فنی اعطا گردید.');
  const [rewardGems, setRewardGems] = useState(100);
  const [rewardBudget, setRewardBudget] = useState(1000000);
  const [rewardTargetType, setRewardTargetType] = useState('ALL'); // 'ALL' | 'SELECTED'
  const [selectedRewardTeamIds, setSelectedRewardTeamIds] = useState([]);
  const [rewardTeamSearch, setRewardTeamSearch] = useState('');
  const [isSubmittingMassReward, setIsSubmittingMassReward] = useState(false);
  const [showMassRewardConfirmModal, setShowMassRewardConfirmModal] = useState(false);

  const fetchMassRewards = useCallback(async () => {
    setLoadingMassRewards(true);
    try {
      const res = await economyApi.getMassRewards();
      setMassRewards(res.data?.grants || []);
    } catch (err) {
      console.warn('Failed to load mass rewards history', err);
    } finally {
      setLoadingMassRewards(false);
    }
  }, []);

  useEffect(() => {
    if (activeSub === 'mass_reward') {
      fetchMassRewards();
    }
  }, [activeSub, fetchMassRewards]);

  // Sync selected teams default when allTeams loads
  useEffect(() => {
    if (allTeams.length > 0 && selectedRewardTeamIds.length === 0) {
      setSelectedRewardTeamIds(allTeams.map((t) => t.id));
    }
  }, [allTeams, selectedRewardTeamIds.length]);

  const OCCASION_PRESETS = [
    {
      title: '🎉 عیدی نوروز و سال نو',
      message: 'فرارسیدن سال نو مبارک! پاداش ویژه نوروزی به همراه آرزوی قهرمانی برای باشگاه شما.',
      gems: 150,
      budget: 2000000,
      badge: 'نوروز 🔥',
    },
    {
      title: '🏆 پاداش پایان فصل و رتبه‌بندی',
      message: 'پاداش رسمی هیئت مدیره لیگ به پاس رقابت جوانمردانه و تلاش‌های خستگی‌ناپذیر در طول فصل.',
      gems: 250,
      budget: 5000000,
      badge: 'پایان فصل ⭐',
    },
    {
      title: '⚡ هدیه آغاز نیم‌فصل مسابقات',
      message: 'شروع نیم‌فصل جدید و تقویت ترکیب؛ پاداش نقدی و الماس جهت آمادگی برای رقابت‌های حساس.',
      gems: 100,
      budget: 1500000,
      badge: 'نیم‌فصل 🚀',
    },
    {
      title: '💎 پاداش اختلال موقت سرور و پایداری',
      message: 'ضمن پوزش از مربیان گرامی بابت اختلال اخیر، پاداش جبرانی به موجودی کلیه تیم‌ها واریز شد.',
      gems: 100,
      budget: 1000000,
      badge: 'جبران اختلال 🛡️',
    },
    {
      title: '🌟 بسته حمایتی آخر هفته لیگ',
      message: 'پاداش ویژه آخرهفته جهت شارژ ریکاوری، خرید در فروشگاه و تمرینات فشرده تیم.',
      gems: 50,
      budget: 500000,
      badge: 'حمایتی 🎁',
    },
  ];

  const handleExecuteMassReward = async () => {
    if (!canGrantRewards) {
      showNotification('شما مجوز اعطای پاداش و تزریق جم یا بودجه به باشگاه‌ها را ندارید.', 'error');
      return;
    }

    const numGems = Math.max(0, parseInt(rewardGems, 10) || 0);
    const numBudget = Math.max(0, parseFloat(rewardBudget) || 0);

    if (numGems === 0 && numBudget === 0) {
      showNotification('حداقل یکی از مقادیر جم یا بودجه باید بیشتر از صفر باشد.', 'error');
      return;
    }

    if (rewardTargetType === 'SELECTED' && selectedRewardTeamIds.length === 0) {
      showNotification('لطفاً حداقل یک تیم را برای دریافت پاداش انتخاب کنید.', 'error');
      return;
    }

    setIsSubmittingMassReward(true);
    try {
      const payload = {
        title: rewardTitle.trim() || '🎁 پاداش و ایردراپ همگانی',
        message: rewardMessage.trim(),
        gems_amount: numGems,
        budget_amount: numBudget,
        target_type: rewardTargetType,
        team_ids: rewardTargetType === 'SELECTED' ? selectedRewardTeamIds : undefined,
      };

      const res = await economyApi.sendMassReward(payload);
      showNotification(res.data?.message || 'پاداش با موفقیت به تیم‌ها اعطا شد.');
      setShowMassRewardConfirmModal(false);
      fetchMassRewards();
    } catch (err) {
      showNotification(err.response?.data?.error || 'خطا در واریز پاداش همگانی', 'error');
    } finally {
      setIsSubmittingMassReward(false);
    }
  };

  const adminSubnavItems = useMemo(() => {
    const rawItems = [
      { id: 'overview', label: 'داشبورد جامع لیگ', desc: 'آمار کلی مسابقات، باشگاه‌ها و رده‌بندی', perm: 'panel_dashboard_overview' },
      { id: 'transactions', label: 'مدیریت واریزی‌ها و تراکنش‌ها', desc: 'تایید فیش‌های واریزی و شارژ کیف پول', badge: pendingPaymentsCount > 0 ? pendingPaymentsCount : null, perm: 'panel_dashboard_transactions' },
      { id: 'store_packages', label: 'مدیریت بسته‌های فروشگاه', desc: 'تنظیم قیمت بسته‌های جم و سکه', perm: 'panel_dashboard_store_packages' },
      { id: 'mass_reward', label: '🎁 پاداش و ایردراپ همگانی', desc: 'اهدای جم و پاداش گروهی به تیم‌ها', perm: 'panel_dashboard_airdrop' },
      { id: 'live_admin', label: 'اتاق داوری و کنترل مسابقات', desc: 'مدیریت زنده بازی‌ها، کارت‌ها، تعویض‌ها و نمرات', perm: 'panel_dashboard_live_referee' },
      { id: 'tournament_hub', label: 'مدیریت لیگ و جام حذفی', desc: 'جدول لیگ، براکت حذفی، نبرد رویال و تعلیق', perm: 'panel_dashboard_tournaments' },
      { id: 'packs_season_pass', label: 'مدیریت پک‌ها و سیزن پس', desc: 'پک‌های شانس، آیتم‌ها و بلیت فصل', perm: 'panel_dashboard_packs' },
      { id: 'register_coach', label: 'مدیریت و ثبت مربیان', desc: 'احراز هویت و صدور مجوز مربیان جدید', perm: 'panel_dashboard_coach_registration' },
      { id: 'news_manager', label: '📰 تحریریه و مدیریت اخبار', desc: 'تولید خودکار و نگارش اخبار، احکام و نقل‌وانتقالات', perm: 'panel_admin_newsroom' },
      { id: 'audit_logs', label: 'گزارش تغییرات سیستم', desc: 'تاریخچه لاگ‌ها و فعالیت‌های مدیریتی', perm: 'panel_dashboard_audit_logs' },
    ];

    if (adminCurrentUser?.is_superuser || hasAdminPermission(adminCurrentUser, 'sensitive_admin_rbac_manage') || hasAdminPermission(adminCurrentUser, 'panel_dashboard_admin_management')) {
      rawItems.push({ id: 'admin_management', label: '👑 مدیریت ادمین‌ها و دسترسی‌ها', desc: 'سطوح دسترسی RBAC و نقش‌های مدیران', perm: 'panel_dashboard_admin_management' });
    }

    if (!adminCurrentUser) return rawItems;

    return rawItems.filter(item => {
      if (item.id === 'overview' || item.id === 'news_manager') return true;
      return hasAdminPermission(adminCurrentUser, item.perm);
    });
  }, [pendingPaymentsCount, adminCurrentUser]);

  const allowedItemsSet = useMemo(() => new Set(adminSubnavItems.map(i => i.id)), [adminSubnavItems]);
  const currentActiveItem = useMemo(() => adminSubnavItems.find(i => i.id === activeSub) || adminSubnavItems[0], [adminSubnavItems, activeSub]);

  useEffect(() => {
    if (adminSubnavItems && adminSubnavItems.length > 0) {
      const exists = adminSubnavItems.some(it => it.id === activeSub);
      if (!exists) {
        setActiveSub(adminSubnavItems[0].id);
      }
    }
  }, [adminSubnavItems, activeSub]);

  // -------------------------------------------------------------
  // AUDIT LOGS STATE (SUBTAB 6)
  // -------------------------------------------------------------
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditFilterTeam, setAuditFilterTeam] = useState('');
  const [auditFilterAction, setAuditFilterAction] = useState('');

  useEffect(() => {
    if (activeSub === 'audit_logs') {
      let url = '/api/audit/logs/';
      const params = new URLSearchParams();
      if (auditFilterTeam) params.append('target_team', auditFilterTeam);
      if (auditFilterAction) params.append('action_type', auditFilterAction);
      if (params.toString()) url += `?${params.toString()}`;

      api
        .get(url)
        .then((res) => {
          setAuditLogs(res.data || []);
        })
        .catch((err) => {
          console.warn('Failed to fetch audit logs', err);
        });
    }
  }, [activeSub, auditFilterTeam, auditFilterAction]);

  return (
    <div className="space-y-4 pb-20 font-sans dir-rtl text-slate-200">
      {/* Sleek Glassmorphic Admin Header Bar with Dedicated Hamburger Button & Switcher */}
      <header className="glass-panel p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-cyan-500/30 backdrop-blur-xl shadow-xl flex items-center justify-between gap-2.5 sm:gap-4 sticky top-2 z-20 bg-slate-950/90">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          {/* Dedicated Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setAdminDrawerOpen(true)}
            className="relative p-2.5 rounded-2xl bg-gradient-to-tr from-cyan-950/90 to-slate-900 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 hover:text-white transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2 group shrink-0"
            title="باز کردن منوی همبرگری ابزارهای ادمین"
          >
            <Menu size={18} className="group-hover:scale-110 transition-transform text-cyan-400" />
            <span className="hidden sm:inline font-bold text-xs">منوی ابزارها</span>
            {pendingPaymentsCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center animate-pulse shadow-md shadow-rose-500/60">
                {pendingPaymentsCount}
              </span>
            )}
          </button>

          {/* Current Active Section Badge & Title */}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-cyan-400/90 font-sport uppercase tracking-wider hidden xs:inline">
                داشبورد عملیاتی
              </span>
              <span className="text-slate-600 hidden xs:inline">•</span>
              <span className="text-xs sm:text-sm font-black text-white truncate flex items-center gap-1.5">
                <span>{currentActiveItem?.label || 'پنل مدیریت'}</span>
              </span>
            </div>
            <p className="text-[10.5px] text-slate-400 truncate hidden sm:block">
              {currentActiveItem?.desc || 'مدیریت و پایش زنده اجزای پلتفرم'}
            </p>
          </div>
        </div>

        {/* Right Actions: Senior Portal Switcher + Exit to Coach */}
        <div className="flex items-center gap-2 shrink-0">
          {/* TWO-WAY SWITCH: Switch to Senior Admin Portal (/admin) */}
          <Link
            to="/admin"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/50 hover:border-cyan-400 text-purple-200 hover:text-white text-xs font-bold transition-all shadow-md active:scale-95 group cursor-pointer"
            title="سوییچ به پورتال ارشد ادمین (/admin)"
          >
            <ExternalLink size={14} className="text-purple-400 group-hover:text-cyan-300 transition-colors" />
            <span className="hidden md:inline">پورتال ارشد ادمین</span>
            <span className="text-[10px] font-sport text-purple-300 md:hidden">/admin</span>
          </Link>

          {/* Exit to Coach Dashboard */}
          {onExitAdmin && (
            <button
              type="button"
              onClick={onExitAdmin}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="خروج از پنل ادمین و بازگشت به محیط مربیان"
            >
              <ArrowRight size={14} className="text-slate-400" />
              <span className="hidden sm:inline">محیط مربی</span>
            </button>
          )}
        </div>
      </header>

      {/* Dedicated Admin Hamburger Drawer (Portal to document.body) */}
      <AdminSideDrawer
        isOpen={adminDrawerOpen}
        onClose={() => setAdminDrawerOpen(false)}
        activeSub={activeSub}
        onSelectSub={setActiveSub}
        pendingPaymentsCount={pendingPaymentsCount}
        adminCurrentUser={adminCurrentUser}
        onExitAdmin={onExitAdmin}
        allowedItemsSet={allowedItemsSet}
      />

      {/* Global Admin Toast Notification */}
      <AnimatePresence>
        {adminMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`text-xs font-bold p-3.5 rounded-2xl border text-center shadow-2xl flex items-center justify-center gap-2 ${
              adminMessageType === 'error'
                ? 'bg-rose-950/95 border-rose-500/60 text-rose-200 shadow-rose-950/50'
                : adminMessageType === 'info'
                ? 'bg-cyan-950/95 border-cyan-500/60 text-cyan-200 shadow-cyan-950/50'
                : 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200 shadow-emerald-950/50'
            }`}
          >
            {adminMessageType === 'error' ? (
              <AlertTriangle size={18} />
            ) : adminMessageType === 'info' ? (
              <Bell size={18} />
            ) : (
              <CheckCircle2 size={18} />
            )}
            <span>{adminMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* SUBTAB 1: OVERVIEW & SYSTEM KPIS                                          */}
      {/* ========================================================================= */}
      {activeSub === 'overview' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="glass-panel p-4 rounded-3xl border border-purple-500/30 text-center shadow-lg">
              <span className="text-2xl font-black text-purple-400 block font-sport">{allTeams.length || 16}</span>
              <span className="text-[11px] text-slate-400 mt-1 block">باشگاه‌های فعال لیگ</span>
            </div>
            <div className="glass-panel p-4 rounded-3xl border border-cyan-500/30 text-center shadow-lg">
              <span className="text-2xl font-black text-cyan-400 block font-sport">{allMatches.length || 240}</span>
              <span className="text-[11px] text-slate-400 mt-1 block">کل مسابقات فصل</span>
            </div>
            <div className="glass-panel p-4 rounded-3xl border border-emerald-500/30 text-center shadow-lg">
              <span className="text-2xl font-black text-emerald-400 block font-sport">{gameweeksStatus.length || 30}</span>
              <span className="text-[11px] text-slate-400 mt-1 block">هفته‌های مسابقاتی</span>
            </div>
            <div className="glass-panel p-4 rounded-3xl border border-amber-500/30 text-center shadow-lg">
              <span className="text-2xl font-black text-amber-300 block font-sport">
                {(allMatches || []).filter((m) => m.status === 'LIVE').length > 0 ? '🔴 زنده' : '⚪ عادی'}
              </span>
              <span className="text-[11px] text-slate-400 mt-1 block">وضعیت پخش لیگ</span>
            </div>
          </div>

          {/* Quick System Actions */}
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3">
            <h3 className="font-black text-white text-sm flex items-center gap-2">
              <Zap size={18} className="text-amber-400" />
              <span>عملیات سریع سیستمی و سلامت مسابقات</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <button
                onClick={() => showNotification('استقامت تمام بازیکنان لیگ به ۱۰۰٪ بازنشانی شد و مصدومیت‌ها درمان شدند.')}
                className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 rounded-2xl text-xs font-bold text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <HeartPulse size={16} className="text-rose-400" />
                <span>ریکاوری ۱۰۰٪ استقامت لیگ</span>
              </button>
              <button
                onClick={() => showNotification('درآمد هفتگی اسپانسر و بلیت‌فروشی استادیوم به حساب باشگاه‌ها واریز شد.')}
                className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-emerald-500/50 rounded-2xl text-xs font-bold text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <DollarSign size={16} className="text-emerald-400" />
                <span>واریز درآمد هفته و اسپانسر</span>
              </button>
              <button
                onClick={loadMatchesAndWeeks}
                className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-purple-500/50 rounded-2xl text-xs font-bold text-slate-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw size={16} className="text-purple-400" />
                <span>همگام‌سازی کامل با سرور</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: TRANSACTIONS & CARD-TO-CARD PAYMENT REQUESTS                      */}
      {/* ========================================================================= */}
      {activeSub === 'transactions' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
          {/* Header & KPI Summary Cards */}
          <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/40 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.4)] shrink-0">
                  <CreditCard size={24} className="text-white" />
                </div>
                <div>
                  <h3 className="font-black text-white text-base flex items-center gap-2">
                    <span>مدیریت واریزی‌ها و درخواست‌های خرید</span>
                    {pendingPaymentsCount > 0 && (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-sport font-bold animate-pulse">
                        {pendingPaymentsCount} در انتظار بررسی
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    بررسی فیش‌های کارت‌به‌کارت واریزی کاربران، تایید شارژ جم یا بودجه دلاری و رد درخواست‌های نامعتبر
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={fetchAdminPayments}
                  disabled={loadingPayments}
                  className="px-3 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-cyan-500/50 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-md active:scale-95"
                >
                  <RefreshCw size={14} className={`text-cyan-400 ${loadingPayments ? 'animate-spin' : ''}`} />
                  <span>بروزرسانی لیست</span>
                </button>
              </div>
            </div>

            {/* Quick KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80">
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 block">کل درخواست‌ها:</span>
                <span className="text-xl font-black text-white font-sport">
                  {(adminPayments || []).length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-amber-950/40 border border-amber-500/40 space-y-1 shadow-[0_0_15px_rgba(245,158,11,0.15)]">
                <span className="text-[11px] text-amber-300 block">در انتظار بررسی:</span>
                <span className="text-xl font-black text-amber-400 font-sport">
                  {pendingPaymentsCount}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 space-y-1">
                <span className="text-[11px] text-emerald-300 block">تایید شده:</span>
                <span className="text-xl font-black text-emerald-400 font-sport">
                  {(adminPayments || []).filter((p) => p && p.status === 'APPROVED').length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-500/40 space-y-1">
                <span className="text-[11px] text-rose-300 block">رد شده:</span>
                <span className="text-xl font-black text-rose-400 font-sport">
                  {(adminPayments || []).filter((p) => p && p.status === 'REJECTED').length}
                </span>
              </div>
            </div>
          </div>

          {/* Filter Status Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'ALL', label: 'همه تراکنش‌ها' },
              { id: 'PENDING_REVIEW', label: `منتظر بررسی ادمین (${pendingPaymentsCount})` },
              { id: 'AWAITING_RECEIPT', label: 'در انتظار ارسال فیش' },
              { id: 'APPROVED', label: 'تایید شده' },
              { id: 'REJECTED', label: 'رد شده' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setPaymentStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  paymentStatusFilter === tab.id
                    ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Payment Requests List */}
          {loadingPayments ? (
            <div className="p-12 text-center text-slate-400 glass-panel rounded-3xl border border-slate-800 space-y-2">
              <RefreshCw size={24} className="mx-auto text-cyan-400 animate-spin" />
              <p className="text-xs font-bold">در حال دریافت لیست درخواست‌های واریز...</p>
            </div>
          ) : (adminPayments || []).length === 0 ? (
            <div className="p-12 text-center text-slate-400 glass-panel rounded-3xl border border-slate-800 space-y-2">
              <CreditCard size={32} className="mx-auto text-slate-600" />
              <p className="font-bold text-slate-300">هیچ درخواست پرداختی در این وضعیت یافت نشد.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {(adminPayments || []).map((req) => {
                if (!req) return null;
                const isPending = req.status === 'PENDING_REVIEW';
                const isApproved = req.status === 'APPROVED';
                const isRejected = req.status === 'REJECTED';
                const isAwaiting = req.status === 'AWAITING_RECEIPT';
                const rewardAmt = req.reward_amount || req.usd_amount || 0;
                const isGem = req.currency_type === 'GEMS';

                return (
                  <div
                    key={req.id}
                    className={`glass-panel p-4 rounded-3xl border transition-all space-y-3 relative overflow-hidden ${
                      isPending
                        ? 'border-amber-500/60 bg-gradient-to-b from-amber-950/30 via-slate-900 to-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.15)]'
                        : isApproved
                        ? 'border-emerald-500/40 bg-gradient-to-b from-emerald-950/20 via-slate-900 to-slate-950'
                        : isRejected
                        ? 'border-rose-500/40 bg-gradient-to-b from-rose-950/20 via-slate-900 to-slate-950'
                        : 'border-slate-800 bg-slate-900/70'
                    }`}
                  >
                    {/* Top Row: Team & Status */}
                    <div className="flex justify-between items-start border-b border-slate-800/80 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                          {getTeamLogoUrl(req.team_name) ? (
                            <img
                              src={getTeamLogoUrl(req.team_name)}
                              alt={String(req.team_name || '')}
                              className="w-8 h-8 object-contain"
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            />
                          ) : (
                            <Building size={20} className="text-cyan-400" />
                          )}
                        </div>
                        <div>
                          <strong className="text-white font-bold text-sm block">
                            {String(req.team_name || 'تیم ناشناس')}
                          </strong>
                          <span className="text-[10px] text-slate-400 font-sport">
                            شناسه: #{req.id} • {req.created_at ? new Date(req.created_at).toLocaleDateString('fa-IR') + ' ' + new Date(req.created_at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '—'}
                          </span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div>
                        {isPending && (
                          <span className="text-amber-300 font-bold flex items-center gap-1 bg-amber-500/20 px-2.5 py-1 rounded-xl border border-amber-500/40 text-[10px] animate-pulse">
                            <Clock size={12} /> در انتظار تایید
                          </span>
                        )}
                        {isApproved && (
                          <span className="text-emerald-300 font-bold flex items-center gap-1 bg-emerald-500/20 px-2.5 py-1 rounded-xl border border-emerald-500/40 text-[10px]">
                            <CheckCircle size={12} /> تایید شده
                          </span>
                        )}
                        {isRejected && (
                          <span className="text-rose-300 font-bold flex items-center gap-1 bg-rose-500/20 px-2.5 py-1 rounded-xl border border-rose-500/40 text-[10px]">
                            <XCircle size={12} /> رد شده
                          </span>
                        )}
                        {isAwaiting && (
                          <span className="text-cyan-300 font-bold flex items-center gap-1 bg-cyan-500/20 px-2.5 py-1 rounded-xl border border-cyan-500/40 text-[10px]">
                            <UploadCloud size={12} /> منتظر ارسال فیش
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Middle Row: Package Info & Amount */}
                    <div className="grid grid-cols-2 gap-2 bg-slate-950/70 p-2.5 rounded-2xl border border-slate-800/80">
                      <div>
                        <span className="text-slate-400 text-[10px] block">بسته درخواستی:</span>
                        <span className="font-bold text-white text-xs block">{String(req.package_name || 'بسته شارژ')}</span>
                        <span className={`text-[11px] font-black font-sport dir-ltr inline-block mt-0.5 ${isGem ? 'text-cyan-400' : 'text-amber-400'}`}>
                          {isGem ? `+${Number(rewardAmt).toLocaleString('fa-IR')} 💎 الماس` : `+$${Number(rewardAmt).toLocaleString('fa-IR')} USD`}
                        </span>
                      </div>
                      <div className="text-left">
                        <span className="text-slate-400 text-[10px] block">مبلغ واریزی:</span>
                        <strong className="text-amber-400 font-black text-sm dir-ltr font-sport block">
                          {(req.amount_irr || 0).toLocaleString('fa-IR')} تومان
                        </strong>
                      </div>
                    </div>

                    {/* Admin Note if already reviewed */}
                    {req.admin_note && (
                      <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-[10.5px] text-slate-300">
                        <span className="text-slate-500 block text-[9.5px]">یادداشت بررسی ادمین:</span>
                        <span>{req.admin_note}</span>
                      </div>
                    )}

                    {/* Bottom Actions Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {/* Receipt Image Button */}
                      {req.receipt_image ? (
                        <button
                          onClick={() => setAdminViewReceipt(req.receipt_image)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-[11px] font-bold flex items-center gap-1.5 border border-slate-700 hover:border-cyan-500/40 transition-all cursor-pointer"
                        >
                          <Eye size={14} />
                          <span>مشاهده فیش واریز</span>
                        </button>
                      ) : (
                        <span className="text-slate-500 text-[10px] italic">فیش ارسال نشده</span>
                      )}

                      {/* Review Action Buttons */}
                      {(isPending || isAwaiting) && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setReviewingPayment({ payment: req, action: 'reject' });
                              setAdminReviewNote('');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-500/40 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                          >
                            <XCircle size={13} />
                            <span>رد</span>
                          </button>
                          <button
                            onClick={() => {
                              setReviewingPayment({ payment: req, action: 'approve' });
                              setAdminReviewNote('');
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-[11px] font-black flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95"
                          >
                            <CheckCircle2 size={14} />
                            <span>تایید و شارژ حساب</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: STORE PACKAGES MANAGEMENT (GEMS & DOLLARS)                        */}
      {/* ========================================================================= */}
      {activeSub === 'store_packages' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
          {/* Header & KPI Summary Cards */}
          <div className="glass-panel p-5 rounded-3xl border border-indigo-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/40 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center text-slate-950 shadow-[0_0_20px_rgba(99,102,241,0.4)] shrink-0">
                  <Package size={24} className="text-white" />
                </div>
                <div>
                  <h3 className="font-black text-white text-base flex items-center gap-2">
                    <span>مدیریت بسته‌های فروشگاه (الماس 💎 و دلار 💵)</span>
                    <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-full font-sport font-bold">
                      {(adminPackages || []).length} بسته
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    تعریف بسته‌های شارژ جدید، تغییر نرخ قیمت‌ها، مدیریت بونوس‌های هدیه و فعال‌سازی/غیرفعال‌سازی سریع
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() =>
                    setEditingPackage({
                      id: null,
                      name: '',
                      currency_type: 'GEMS',
                      reward_amount: 100,
                      bonus_amount: 0,
                      badge_tag: '',
                      tag_mode: 'preset',
                      custom_tag_text: '',
                      custom_tag_color: 'ROSE_FIRE',
                      has_discount: false,
                      discount_price_irr: '',
                      discount_until: '',
                      price_irr: 49000,
                      is_active: true,
                      description: '',
                      icon_code: '',
                      sort_order: (adminPackages || []).length + 1,
                    })
                  }
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.35)] transition-all active:scale-95"
                >
                  <Plus size={16} />
                  <span>افزودن بسته جدید</span>
                </button>
                <button
                  onClick={fetchAdminPackages}
                  disabled={loadingAdminPackages}
                  className="px-3 py-2 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-indigo-500/50 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-md active:scale-95"
                >
                  <RefreshCw size={14} className={`text-indigo-400 ${loadingAdminPackages ? 'animate-spin' : ''}`} />
                  <span>بروزرسانی</span>
                </button>
              </div>
            </div>

            {/* Quick KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80">
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400 block">کل بسته‌های ثبت‌شده:</span>
                <span className="text-xl font-black text-white font-sport">
                  {(adminPackages || []).length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-cyan-950/40 border border-cyan-500/40 space-y-1 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                <span className="text-[11px] text-cyan-300 block">بسته‌های الماس (💎):</span>
                <span className="text-xl font-black text-cyan-400 font-sport">
                  {(adminPackages || []).filter((p) => p && p.currency_type === 'GEMS').length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 space-y-1">
                <span className="text-[11px] text-emerald-300 block">بسته‌های دلاری (💵):</span>
                <span className="text-xl font-black text-emerald-400 font-sport">
                  {(adminPackages || []).filter((p) => p && p.currency_type === 'BUDGET').length}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-indigo-950/40 border border-indigo-500/40 space-y-1">
                <span className="text-[11px] text-indigo-300 block">بسته‌های فعال در فروشگاه:</span>
                <span className="text-xl font-black text-indigo-400 font-sport">
                  {(adminPackages || []).filter((p) => p && p.is_active).length}
                </span>
              </div>
            </div>
          </div>

          {/* Filter Status Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { id: 'ALL', label: `همه بسته‌ها (${(adminPackages || []).length})` },
              { id: 'GEMS', label: `الماس 💎 (${(adminPackages || []).filter((p) => p && p.currency_type === 'GEMS').length})` },
              { id: 'BUDGET', label: `بودجه دلاری 💵 (${(adminPackages || []).filter((p) => p && p.currency_type === 'BUDGET').length})` },
              { id: 'ACTIVE', label: `فقط فعال‌ها 🟢 (${(adminPackages || []).filter((p) => p && p.is_active).length})` },
              { id: 'INACTIVE', label: `فقط غیرفعال‌ها 🔴 (${(adminPackages || []).filter((p) => p && !p.is_active).length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setPackageFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  packageFilter === tab.id
                    ? 'bg-indigo-600 text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Packages Table / Grid */}
          {loadingAdminPackages ? (
            <div className="p-12 text-center text-slate-400 glass-panel rounded-3xl border border-slate-800 space-y-2">
              <RefreshCw size={24} className="mx-auto text-indigo-400 animate-spin" />
              <p className="text-xs font-bold">در حال دریافت لیست بسته‌های فروشگاه...</p>
            </div>
          ) : (adminPackages || []).length === 0 ? (
            <div className="p-12 text-center text-slate-400 glass-panel rounded-3xl border border-slate-800 space-y-2">
              <Package size={32} className="mx-auto text-slate-600" />
              <p className="font-bold text-slate-300">هیچ بسته‌ای در دیتابیس ثبت نشده است.</p>
              <button
                onClick={() =>
                  setEditingPackage({
                    id: null,
                    name: '',
                    currency_type: 'GEMS',
                    reward_amount: 100,
                    bonus_amount: 0,
                    badge_tag: '',
                    tag_mode: 'preset',
                    custom_tag_text: '',
                    custom_tag_color: 'ROSE_FIRE',
                    has_discount: false,
                    discount_price_irr: '',
                    discount_until: '',
                    price_irr: 49000,
                    is_active: true,
                    description: '',
                    icon_code: '',
                    sort_order: 1,
                  })
                }
                className="mt-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
              >
                <Plus size={14} /> ساخت اولین بسته
              </button>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 font-bold text-[11px]">
                      <th className="p-3.5 w-14 text-center">ترتیب</th>
                      <th className="p-3.5">عنوان و توضیحات بسته</th>
                      <th className="p-3.5">نوع ارز</th>
                      <th className="p-3.5">ارز اصلی</th>
                      <th className="p-3.5">بونوس هدیه</th>
                      <th className="p-3.5">قیمت (تومان)</th>
                      <th className="p-3.5 text-center">وضعیت</th>
                      <th className="p-3.5 text-center">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {(adminPackages || [])
                      .filter((p) => {
                        if (!p) return false;
                        if (packageFilter === 'GEMS') return p.currency_type === 'GEMS';
                        if (packageFilter === 'BUDGET') return p.currency_type === 'BUDGET';
                        if (packageFilter === 'ACTIVE') return p.is_active;
                        if (packageFilter === 'INACTIVE') return !p.is_active;
                        return true;
                      })
                      .map((pkg) => {
                        const isGem = pkg.currency_type === 'GEMS';
                        const isToggling = isTogglingPackageId === pkg.id;

                        return (
                          <tr
                            key={pkg.id}
                            className={`transition-colors ${
                              pkg.is_active
                                ? 'hover:bg-slate-900/60'
                                : 'bg-slate-950/40 opacity-60 hover:opacity-90'
                            }`}
                          >
                            {/* Sort Order */}
                            <td className="p-3.5 text-center">
                              <span className="font-mono text-xs font-bold text-slate-500 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800">
                                #{pkg.sort_order || 0}
                              </span>
                            </td>

                            {/* Name & Description */}
                            <td className="p-3.5">
                              <div className="flex items-center gap-2.5">
                                <div
                                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                                    isGem
                                      ? 'bg-cyan-950/80 border-cyan-500/40 text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                                      : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                                  }`}
                                >
                                  {isGem ? <Gem size={18} /> : <DollarSign size={18} />}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <strong className="text-white font-bold text-xs block">
                                      {String(pkg.name || 'بدون عنوان')}
                                    </strong>
                                    {(() => {
                                      const tagObj = resolveItemTag(pkg);
                                      if (!tagObj) return null;
                                      return (
                                        <span className={`text-[9.5px] px-2 py-0.5 rounded-full font-black ${tagObj.badgeClass}`}>
                                          {tagObj.label}
                                        </span>
                                      );
                                    })()}
                                  </div>
                                  {pkg.description ? (
                                    <span className="text-[10px] text-slate-400 line-clamp-1 block">
                                      {pkg.description}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-600 block">بدون توضیحات</span>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Currency Type */}
                            <td className="p-3.5">
                              {isGem ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                                  <Gem size={11} /> الماس (جم)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                  <DollarSign size={11} /> بودجه دلار
                                </span>
                              )}
                            </td>

                            {/* Main Reward */}
                            <td className="p-3.5">
                              <span className="font-bold text-white font-sport text-xs dir-ltr inline-block">
                                {isGem
                                  ? `+${Number(pkg.reward_amount || pkg.usd_amount || 0).toLocaleString('fa-IR')} 💎`
                                  : `+$${Number(pkg.reward_amount || pkg.usd_amount || 0).toLocaleString('fa-IR')}`}
                              </span>
                            </td>

                            {/* Bonus Amount */}
                            <td className="p-3.5">
                              {Number(pkg.bonus_amount || 0) > 0 ? (
                                <span className="font-sport font-bold text-amber-300 bg-amber-500/20 border border-amber-500/40 px-2 py-0.5 rounded-lg text-[10.5px] dir-ltr inline-block animate-pulse">
                                  +{Number(pkg.bonus_amount).toLocaleString('fa-IR')} هدیه
                                </span>
                              ) : (
                                <span className="text-slate-600 text-[11px]">—</span>
                              )}
                            </td>

                            {/* Price (Toman) with Discount support */}
                            <td className="p-3.5">
                              {pkg.is_discount_active && pkg.discount_price_irr ? (
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <strong className="text-emerald-400 font-bold text-xs font-sport dir-ltr inline-block">
                                      {Number(pkg.discount_price_irr).toLocaleString('fa-IR')} تومان
                                    </strong>
                                    <span className="text-[9.5px] font-black bg-rose-500/20 text-rose-300 border border-rose-500/40 px-1.5 py-0.2 rounded font-sport dir-ltr">
                                      %{pkg.discount_pct || Math.round((1 - (pkg.discount_price_irr / pkg.price_irr)) * 100)}
                                    </span>
                                  </div>
                                  <span className="text-slate-500 line-through text-[10px] font-sport dir-ltr block">
                                    {Number(pkg.price_irr || 0).toLocaleString('fa-IR')} تومان
                                  </span>
                                  {pkg.discount_until && (
                                    <span className="text-[9.5px] text-amber-400 flex items-center gap-1 font-sport dir-ltr">
                                      <Clock size={10} /> {new Date(pkg.discount_until).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <strong className="text-amber-400 font-bold text-xs font-sport dir-ltr inline-block">
                                  {Number(pkg.price_irr || 0).toLocaleString('fa-IR')} تومان
                                </strong>
                              )}
                            </td>

                            {/* Is Active Toggle */}
                            <td className="p-3.5 text-center">
                              <button
                                onClick={() => handleTogglePackage(pkg)}
                                disabled={isToggling}
                                className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors cursor-pointer focus:outline-none ${
                                  pkg.is_active ? 'bg-emerald-500' : 'bg-slate-700'
                                }`}
                                title={pkg.is_active ? 'کلیک برای غیرفعال‌سازی' : 'کلیک برای فعال‌سازی'}
                              >
                                <span
                                  className={`inline-block w-4 h-4 transform bg-slate-950 rounded-full transition-transform ${
                                    pkg.is_active ? 'translate-x-6' : 'translate-x-1'
                                  }`}
                                />
                              </button>
                            </td>

                            {/* Actions */}
                            <td className="p-3.5 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  onClick={() => {
                                    const hasDiscount = Boolean(pkg.discount_until && new Date(pkg.discount_until) > new Date());
                                    const isCustom = Boolean(pkg.custom_tag_text);
                                    setEditingPackage({
                                      ...pkg,
                                      tag_mode: isCustom ? 'custom' : 'preset',
                                      custom_tag_text: pkg.custom_tag_text || '',
                                      custom_tag_color: pkg.custom_tag_color || 'ROSE_FIRE',
                                      has_discount: hasDiscount,
                                      discount_price_irr: pkg.discount_price_irr || '',
                                      discount_until: pkg.discount_until ? pkg.discount_until.slice(0, 16) : '',
                                      discount_duration_hours: '',
                                    });
                                  }}
                                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 hover:border-cyan-500/40 transition-all cursor-pointer"
                                  title="ویرایش بسته"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  onClick={() => setDeletingPackage(pkg)}
                                  className="p-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-500/30 transition-all cursor-pointer"
                                  title="غیرفعال‌سازی و حذف نرم"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: UNIVERSAL MASS REWARD & AIRDROP (GEMS & BUDGET)                   */}
      {/* ========================================================================= */}
      {activeSub === 'mass_reward' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          {/* Header Banner & Global Metrics */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-slate-950 to-amber-950/40 border border-amber-500/30 p-6 shadow-2xl">
            <div className="absolute -top-16 -left-16 w-56 h-56 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-56 h-56 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-3 bg-gradient-to-tr from-amber-600 to-yellow-400 rounded-2xl text-slate-950 shadow-lg shadow-amber-500/30">
                    <Gift size={26} className="stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
                      پاداش و ایردراپ همگانی (Mass Reward & Airdrop)
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400">
                      اعطای سریع الماس (جم 💎) و بودجه ($) به تیم‌ها با ثبت تراکنش، اعلان در اینباکس و نمایش پنجره جشن به مربی
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">تعداد تیم‌های فعال</span>
                  <span className="text-sm font-black text-white">{Number(allTeams.length || 16).toLocaleString('fa-IR')} تیم</span>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
                  <span className="text-[10px] text-slate-400 block font-bold">کل دفعات اعطا</span>
                  <span className="text-sm font-black text-amber-400">{Number(massRewards.length || 0).toLocaleString('fa-IR')} بار</span>
                </div>
                <button
                  type="button"
                  onClick={fetchMassRewards}
                  disabled={loadingMassRewards}
                  className="p-2.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-all cursor-pointer"
                  title="بروزرسانی تاریخچه"
                >
                  <RefreshCw size={18} className={loadingMassRewards ? 'animate-spin text-amber-400' : ''} />
                </button>
              </div>
            </div>

            {/* Occasion Presets Selector */}
            <div className="mt-5 pt-4 border-t border-slate-800/80">
              <div className="flex items-center gap-2 mb-2 text-xs font-bold text-amber-400">
                <Sparkles size={14} />
                <span>قالب‌های آماده مناسبت‌ها (جهت پر کردن سریع فرم):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {(OCCASION_PRESETS || []).map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRewardTitle(preset.title);
                      setRewardMessage(preset.message);
                      setRewardGems(preset.gems);
                      setRewardBudget(preset.budget);
                      showNotification(`قالب «${preset.title}» اعمال گردید.`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900/90 hover:bg-amber-950/50 border border-slate-800 hover:border-amber-500/50 text-xs font-bold text-slate-300 hover:text-white transition-all flex items-center gap-2 cursor-pointer group"
                  >
                    <span>{preset.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-300 group-hover:bg-amber-500/20">
                      {preset.gems > 0 ? `+${preset.gems}💎` : ''} {preset.budget > 0 ? `+$${(preset.budget / 1000000).toFixed(1)}M` : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Form & Preview Two-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Form Column (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-slate-950/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5">
                <h3 className="text-base font-black text-white flex items-center gap-2 border-b border-slate-800/80 pb-3">
                  <Sliders size={18} className="text-amber-400" />
                  <span>مشخصات پاداش و مقادیر اهدایی</span>
                </h3>

                {/* Title Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    عنوان پاداش / مناسبت <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={rewardTitle}
                    onChange={(e) => setRewardTitle(e.target.value)}
                    placeholder="مثال: 🎉 عیدی نوروز و سال نو"
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm font-bold text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                {/* Message Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    متن اعلان به مربی (نمایش در پیام‌ها و پنجره پاپ‌آپ جشن)
                  </label>
                  <textarea
                    rows={3}
                    value={rewardMessage}
                    onChange={(e) => setRewardMessage(e.target.value)}
                    placeholder="پیام دلخواه خود را جهت قدردانی و تبریک به مربیان بنویسید..."
                    className="w-full px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs sm:text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors leading-relaxed"
                  />
                </div>

                {/* Gems Input & Quick Pills */}
                <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                      <Gem size={15} />
                      <span>مقدار الماس (جم 💎) به هر تیم:</span>
                    </label>
                    <span className="text-xs text-cyan-400 font-mono font-bold">
                      {Number(rewardGems || 0).toLocaleString('fa-IR')} 💎
                    </span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={rewardGems}
                    onChange={(e) => setRewardGems(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-4 py-2 bg-slate-900 border border-cyan-500/30 rounded-xl text-sm font-black text-white focus:outline-none focus:border-cyan-400 font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 py-1 pl-1">افزودن سریع:</span>
                    {[50, 100, 250, 500, 1000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setRewardGems((prev) => (Number(prev) || 0) + amt)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-500/30 text-[11px] font-bold text-cyan-200 hover:text-white transition-all cursor-pointer"
                      >
                        +{amt} 💎
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setRewardGems(0)}
                      className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                    >
                      صفر
                    </button>
                  </div>
                </div>

                {/* Budget Input & Quick Pills */}
                <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                      <DollarSign size={15} />
                      <span>مقدار بودجه مجازی ($) به هر تیم:</span>
                    </label>
                    <span className="text-xs text-emerald-400 font-mono font-bold">
                      ${Number(rewardBudget || 0).toLocaleString('en-US')}
                    </span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="50000"
                    value={rewardBudget}
                    onChange={(e) => setRewardBudget(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-4 py-2 bg-slate-900 border border-emerald-500/30 rounded-xl text-sm font-black text-white focus:outline-none focus:border-emerald-400 font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 py-1 pl-1">افزودن سریع:</span>
                    {[
                      { label: '+$500k', val: 500000 },
                      { label: '+$1M', val: 1000000 },
                      { label: '+$2.5M', val: 2500000 },
                      { label: '+$5M', val: 5000000 },
                    ].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setRewardBudget((prev) => (Number(prev) || 0) + item.val)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/30 text-[11px] font-bold text-emerald-200 hover:text-white transition-all cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setRewardBudget(0)}
                      className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                    >
                      صفر
                    </button>
                  </div>
                </div>

                {/* Target Teams Selection Mode */}
                <div className="space-y-3 pt-2">
                  <label className="block text-xs font-bold text-slate-300">
                    جامعه هدف پاداش:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRewardTargetType('ALL')}
                      className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between cursor-pointer ${
                        rewardTargetType === 'ALL'
                          ? 'bg-amber-500/10 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-black block">همه تیم‌های لیگ</span>
                        <span className="text-[11px] text-slate-400">
                          واریز همگانی به کلیه {Number(allTeams.length || 16).toLocaleString('fa-IR')} تیم فعال
                        </span>
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        rewardTargetType === 'ALL' ? 'border-amber-400 bg-amber-500 text-slate-950' : 'border-slate-600'
                      }`}>
                        {rewardTargetType === 'ALL' && <Check size={12} className="stroke-[3]" />}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRewardTargetType('SELECTED')}
                      className={`p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between cursor-pointer ${
                        rewardTargetType === 'SELECTED'
                          ? 'bg-amber-500/10 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-black block">انتخاب دستی تیم‌ها</span>
                        <span className="text-[11px] text-slate-400">
                          {selectedRewardTeamIds.length} تیم انتخاب شده
                        </span>
                      </div>
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        rewardTargetType === 'SELECTED' ? 'border-amber-400 bg-amber-500 text-slate-950' : 'border-slate-600'
                      }`}>
                        {rewardTargetType === 'SELECTED' && <Check size={12} className="stroke-[3]" />}
                      </div>
                    </button>
                  </div>

                  {/* Selective Teams Checkbox Grid */}
                  {rewardTargetType === 'SELECTED' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                        <input
                          type="text"
                          value={rewardTeamSearch}
                          onChange={(e) => setRewardTeamSearch(e.target.value)}
                          placeholder="جستجوی تیم در لیست..."
                          className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedRewardTeamIds(allTeams.map((t) => t.id))}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 hover:text-white cursor-pointer"
                          >
                            انتخاب همه
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedRewardTeamIds([])}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            لغو همه
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto custom-scrollbar p-1">
                        {(allTeams || [])
                          .filter((t) => !rewardTeamSearch || String(t.name || '').toLowerCase().includes(rewardTeamSearch.toLowerCase()))
                          .map((team) => {
                            const isSelected = selectedRewardTeamIds.includes(team.id);
                            return (
                              <button
                                key={team.id}
                                type="button"
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedRewardTeamIds((prev) => prev.filter((id) => id !== team.id));
                                  } else {
                                    setSelectedRewardTeamIds((prev) => [...prev, team.id]);
                                  }
                                }}
                                className={`p-2 rounded-xl border text-right transition-all flex items-center gap-2 cursor-pointer ${
                                  isSelected
                                    ? 'bg-amber-500/15 border-amber-500/60 text-white'
                                    : 'bg-slate-950/60 border-slate-800/80 text-slate-400 hover:border-slate-700'
                                }`}
                              >
                                <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                  isSelected ? 'border-amber-400 bg-amber-500 text-slate-950' : 'border-slate-600'
                                }`}>
                                  {isSelected && <Check size={10} className="stroke-[3]" />}
                                </div>
                                <img
                                  src={getTeamLogoUrl(team.name)}
                                  alt={team.name}
                                  className="w-5 h-5 object-contain shrink-0"
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                />
                                <span className="text-xs font-bold truncate">{team.name}</span>
                              </button>
                            );
                          })}
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Submit Trigger Button */}
                <button
                  type="button"
                  onClick={() => {
                    const numG = Number(rewardGems) || 0;
                    const numB = Number(rewardBudget) || 0;
                    if (numG <= 0 && numB <= 0) {
                      showNotification('لطفاً حداقل یکی از مقادیر جم یا بودجه را مشخص کنید.', 'error');
                      return;
                    }
                    if (rewardTargetType === 'SELECTED' && selectedRewardTeamIds.length === 0) {
                      showNotification('لطفاً حداقل یک تیم را انتخاب کنید.', 'error');
                      return;
                    }
                    setShowMassRewardConfirmModal(true);
                  }}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:brightness-110 active:scale-[0.99] text-slate-950 font-black text-sm sm:text-base shadow-xl shadow-amber-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Send size={18} className="stroke-[2.5]" />
                  <span>بررسی نهایی و واریز پاداش</span>
                </button>
              </div>
            </div>

            {/* Live Preview & Summary Column (5 cols) */}
            <div className="lg:col-span-5 space-y-5">
              {/* Financial Disbursal Breakdown Card */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
                <h3 className="text-sm font-black text-white flex items-center gap-2 border-b border-slate-800/80 pb-3">
                  <BarChart2 size={16} className="text-amber-400" />
                  <span>محاسبه کل مبلغ واریزی لیگ</span>
                </h3>

                {(() => {
                  const targetCount = rewardTargetType === 'ALL' ? (allTeams.length || 16) : selectedRewardTeamIds.length;
                  const totalGems = targetCount * (Number(rewardGems) || 0);
                  const totalBudget = targetCount * (Number(rewardBudget) || 0);

                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                        <span className="text-slate-400 font-medium">تعداد تیم‌های دریافت‌کننده:</span>
                        <span className="text-white font-black">{Number(targetCount).toLocaleString('fa-IR')} تیم</span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-cyan-950/25 border border-cyan-500/25 text-xs">
                        <span className="text-cyan-300 font-medium">جمع کل جم‌های واریزی:</span>
                        <span className="text-cyan-200 font-black font-mono">
                          {Number(totalGems).toLocaleString('fa-IR')} 💎
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/25 text-xs">
                        <span className="text-emerald-300 font-medium">جمع کل دلارهای واریزی:</span>
                        <span className="text-emerald-200 font-black font-mono">
                          ${Number(totalBudget).toLocaleString('en-US')}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Live Preview of Coach Experience */}
              <div className="bg-slate-950/90 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h3 className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                    <Eye size={14} className="text-amber-400" />
                    <span>پیش‌نمایش زنده پنجره اعلان مربی</span>
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                    نمای زنده
                  </span>
                </div>

                {/* Mockup Celebration Card */}
                <div className="relative rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-amber-500/30 p-4 text-center shadow-inner overflow-hidden">
                  <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-gradient-to-tr from-amber-600 to-yellow-400 flex items-center justify-center text-slate-950 shadow-md">
                    <Gift size={22} />
                  </div>
                  <h4 className="text-sm font-black text-white mb-1">
                    {String(rewardTitle || 'عنوان پاداش')}
                  </h4>
                  <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed mb-3">
                    {String(rewardMessage || 'متن پیام اعلان به مربی در این قسمت قرار می‌گیرد...')}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-right">
                    {Number(rewardGems) > 0 && (
                      <div className="p-2 rounded-lg bg-cyan-950/40 border border-cyan-500/30">
                        <span className="text-[10px] text-cyan-300/80 block">الماس</span>
                        <span className="text-xs font-black text-white font-mono">
                          +{Number(rewardGems).toLocaleString('fa-IR')} 💎
                        </span>
                      </div>
                    )}
                    {Number(rewardBudget) > 0 && (
                      <div className={`p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 ${
                        Number(rewardGems) <= 0 ? 'col-span-2' : ''
                      }`}>
                        <span className="text-[10px] text-emerald-300/80 block">بودجه باشگاه</span>
                        <span className="text-xs font-black text-emerald-300 font-mono">
                          +${Number(rewardBudget).toLocaleString('en-US')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Past Mass Rewards History Table */}
          <div className="bg-slate-950/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Clock size={18} className="text-amber-400" />
                <span>سوابق ایردراپ‌ها و پاداش‌های واریز شده</span>
              </h3>
              <span className="text-xs text-slate-400 font-bold">
                مجموع: {Number(massRewards.length || 0).toLocaleString('fa-IR')} مورد
              </span>
            </div>

            {loadingMassRewards ? (
              <div className="py-12 text-center text-slate-400">
                <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-amber-400" />
                <span className="text-xs">در حال بارگذاری سوابق...</span>
              </div>
            ) : massRewards.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <Gift size={32} className="mx-auto text-slate-600 opacity-50" />
                <p className="text-xs">هنوز هیچ پاداش همگانی در سیستم ثبت نشده است.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold">
                      <th className="py-3 px-3">ردیف</th>
                      <th className="py-3 px-3">عنوان و متن پاداش</th>
                      <th className="py-3 px-3">پاداش هر تیم</th>
                      <th className="py-3 px-3">جامعه هدف</th>
                      <th className="py-3 px-3">کل ارز توزیع شده</th>
                      <th className="py-3 px-3">ادمین</th>
                      <th className="py-3 px-3">تاریخ اعطا</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-medium">
                    {(massRewards || []).map((grant, idx) => {
                      const totalGems = (grant.teams_count || 0) * (grant.gems_amount || 0);
                      const totalBudget = (grant.teams_count || 0) * (Number(grant.budget_amount) || 0);

                      return (
                        <tr key={grant.id || idx} className="hover:bg-slate-900/60 transition-colors">
                          <td className="py-3.5 px-3 text-slate-400 font-mono">
                            {Number(idx + 1).toLocaleString('fa-IR')}
                          </td>
                          <td className="py-3.5 px-3">
                            <div className="font-bold text-white mb-0.5">{grant.title}</div>
                            {grant.message && (
                              <div className="text-[11px] text-slate-400 line-clamp-1">
                                {grant.message}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              {grant.gems_amount > 0 && (
                                <span className="text-cyan-300 font-bold font-mono">
                                  +{Number(grant.gems_amount).toLocaleString('fa-IR')} 💎
                                </span>
                              )}
                              {Number(grant.budget_amount) > 0 && (
                                <span className="text-emerald-300 font-bold font-mono">
                                  +${Number(grant.budget_amount).toLocaleString('en-US')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-white font-bold text-[11px]">
                              {Number(grant.teams_count || 0).toLocaleString('fa-IR')} تیم ({grant.target_type === 'ALL' ? 'همه' : 'منتخب'})
                            </span>
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              {totalGems > 0 && (
                                <span className="text-cyan-400 font-mono text-[11px]">
                                  جمع: {Number(totalGems).toLocaleString('fa-IR')} 💎
                                </span>
                              )}
                              {totalBudget > 0 && (
                                <span className="text-emerald-400 font-mono text-[11px]">
                                  جمع: ${Number(totalBudget).toLocaleString('en-US')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-slate-300 whitespace-nowrap">
                            {grant.admin_username || 'سیستم'}
                          </td>
                          <td className="py-3.5 px-3 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                            {grant.created_at ? new Date(grant.created_at).toLocaleDateString('fa-IR', {
                              year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                            }) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Two-step Safety Confirmation Modal (Portal per project rule) */}
          {typeof document !== 'undefined' && createPortal(
            <AnimatePresence>
              {showMassRewardConfirmModal && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
                  <div className="fixed inset-0" onClick={() => !isSubmittingMassReward && setShowMassRewardConfirmModal(false)} />
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="relative z-10 bg-slate-950 border border-amber-500/40 rounded-3xl w-full max-w-lg my-auto p-6 shadow-2xl space-y-5 text-right"
                    onClick={(e) => e.stopPropagation()}
                    dir="rtl"
                  >
                    <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                      <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        <AlertTriangle size={22} />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-white">
                          تأیید نهایی واریز پاداش همگانی
                        </h3>
                        <p className="text-xs text-slate-400">
                          لطفاً اطلاعات زیر را قبل از واریز بررسی فرمایید
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-400">عنوان پاداش:</span>
                        <span className="text-white font-bold">{rewardTitle}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">جامعه هدف:</span>
                        <span className="text-amber-400 font-bold">
                          {Number(rewardTargetType === 'ALL' ? (allTeams.length || 16) : selectedRewardTeamIds.length).toLocaleString('fa-IR')} تیم
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">پاداش هر تیم:</span>
                        <span className="text-cyan-300 font-bold">
                          {Number(rewardGems) > 0 ? `+${Number(rewardGems).toLocaleString('fa-IR')} 💎 ` : ''}
                          {Number(rewardBudget) > 0 ? `+${Number(rewardBudget).toLocaleString('en-US')} $` : ''}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-black">
                        <span className="text-slate-300">کل جم‌های توزیعی:</span>
                        <span className="text-cyan-300 font-mono">
                          {Number((rewardTargetType === 'ALL' ? (allTeams.length || 16) : selectedRewardTeamIds.length) * (Number(rewardGems) || 0)).toLocaleString('fa-IR')} 💎
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-black">
                        <span className="text-slate-300">کل دلارهای توزیعی:</span>
                        <span className="text-emerald-300 font-mono">
                          ${Number((rewardTargetType === 'ALL' ? (allTeams.length || 16) : selectedRewardTeamIds.length) * (Number(rewardBudget) || 0)).toLocaleString('en-US')}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-amber-300/90 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 leading-relaxed">
                      ⚠️ با تأیید این عملیات، بلافاصله موجودی کیف پول تمامی تیم‌های فوق شارژ شده، اسناد تراکنش ایجاد گشته و اعلان رسمی به مربیان ارسال می‌شود.
                    </p>

                    {!canGrantRewards && (
                      <p className="text-[11px] text-rose-400 bg-rose-950/50 p-3 rounded-xl border border-rose-500/40 leading-relaxed font-bold flex items-center gap-2">
                        <Lock size={15} className="shrink-0" />
                        <span>شما مجوز اعطای پاداش و تزریق جم یا بودجه به باشگاه‌ها را ندارید (نیازمند مجوز حساس اعطای پاداش).</span>
                      </p>
                    )}

                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        disabled={isSubmittingMassReward || !canGrantRewards}
                        onClick={handleExecuteMassReward}
                        className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black text-sm shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isSubmittingMassReward ? (
                          <>
                            <RefreshCw size={16} className="animate-spin" />
                            <span>در حال واریز به حساب تیم‌ها...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={16} />
                            <span>تأیید و اجرای واریز همگانی</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isSubmittingMassReward}
                        onClick={() => setShowMassRewardConfirmModal(false)}
                        className="py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold text-xs cursor-pointer transition-all"
                      >
                        انصراف
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>,
            document.body
          )}
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 2: REFEREE MATCH CONTROL ROOM & MODULAR 4-TAB DESK (R2, R4, R5)   */}
      {/* ========================================================================= */}
      {activeSub === 'live_admin' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {!selectedLiveMatch ? (
            /* --- DUAL TOURNAMENT BROWSER (LEAGUE & HAZFI CUP) --- */
            <div className="space-y-4">
              {/* Multi-Tournament Switcher Bar (League, Cup, Battle Royale) */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/90 p-2.5 rounded-2xl border border-slate-800 shadow-xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setTournamentMode('league')}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                      tournamentMode === 'league'
                        ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-950/50 border border-cyan-400/40 scale-[1.02]'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                    }`}
                  >
                    <span>⚽</span>
                    <span>مسابقات لیگ برتر</span>
                    <span className="text-[10px] opacity-75 font-sport">({(allMatches || []).length})</span>
                    {leagueInfo?.is_active === false ? (
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-950/80 text-amber-400 border border-amber-500/30 font-bold">
                        معلق
                      </span>
                    ) : (
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 font-bold">
                        فعال
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setTournamentMode('cup');
                      loadCupMatches(selectedCupTournamentId);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                      tournamentMode === 'cup'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 shadow-lg shadow-amber-950/50 border border-amber-400/40 scale-[1.02]'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                    }`}
                  >
                    <span>🏆</span>
                    <span>مسابقات جام حذفی</span>
                    <span className="text-[10px] opacity-75 font-sport">({(cupMatches || []).length})</span>
                    {allCupTournaments?.find((c) => c.id === selectedCupTournamentId)?.is_active === false ? (
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-amber-950/80 text-amber-400 border border-amber-500/30 font-bold">
                        معلق
                      </span>
                    ) : (
                      <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 font-bold">
                        فعال
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setTournamentMode('battle_royale');
                      loadBattleRoyaleMatches(selectedBrTournamentId);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                      tournamentMode === 'battle_royale'
                        ? 'bg-gradient-to-r from-rose-500 via-purple-600 to-amber-500 text-white shadow-lg shadow-rose-950/50 border border-rose-400/40 scale-[1.02]'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                    }`}
                  >
                    <Swords size={14} className={tournamentMode === 'battle_royale' ? 'text-amber-300' : 'text-slate-400'} />
                    <span>نبرد رویال (دابل الیمینیشن)</span>
                    <span className="text-[10px] opacity-75 font-sport">({(allBrMatchesChronological || []).length})</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-500/30 font-bold">
                      فعال
                    </span>
                  </button>
                </div>

                {tournamentMode === 'cup' && (allCupTournaments || []).length > 1 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">تورنمنت حذفی:</span>
                    <select
                      value={selectedCupTournamentId || ''}
                      onChange={(e) => {
                        const cid = Number(e.target.value);
                        setSelectedCupTournamentId(cid);
                        loadCupMatches(cid);
                      }}
                      className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-amber-300 font-bold focus:outline-none"
                    >
                      {allCupTournaments.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {tournamentMode === 'battle_royale' && (allBrTournaments || []).length > 1 && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">تورنمنت نبرد رویال:</span>
                    <select
                      value={selectedBrTournamentId || ''}
                      onChange={(e) => {
                        const bid = Number(e.target.value);
                        setSelectedBrTournamentId(bid);
                        loadBattleRoyaleMatches(bid);
                      }}
                      className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-rose-300 font-bold focus:outline-none"
                    >
                      {allBrTournaments.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* ============================================================== */}
              {/* MODE 1: LEAGUE MATCHES BROWSER                                  */}
              {/* ============================================================== */}
              {tournamentMode === 'league' && (
                <div className="space-y-4">
                  {/* Gameweek Selector Header */}
                  <div className="glass-panel p-4 rounded-3xl border border-cyan-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-cyan-950/40 space-y-3">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-cyan-900/60 rounded-xl border border-cyan-400/40 text-cyan-300">
                          <Tv size={20} />
                        </div>
                        <div>
                          <h3 className="font-black text-white text-sm sm:text-base">برنامه و اتاق کنترل زنده مسابقات لیگ</h3>
                          <p className="text-[11px] text-slate-400">یک مسابقه را برای ورود به اتاق داوری، پخش زنده و کنترل بازی انتخاب کنید</p>
                        </div>
                      </div>

                      {/* Filter Pills */}
                      <div className="flex bg-slate-950/80 p-1 rounded-2xl border border-slate-800 text-xs">
                        {['ALL', 'LIVE', 'SCHEDULED', 'FINISHED'].map((fKey) => (
                          <button
                            key={fKey}
                            onClick={() => setMatchFilter(fKey)}
                            className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                              matchFilter === fKey
                                ? 'bg-cyan-600 text-white shadow-md'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {fKey === 'ALL' ? 'همه' : fKey === 'LIVE' ? '🔴 زنده' : fKey === 'SCHEDULED' ? 'برنامه‌ریزی' : 'پایان‌یافته'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Horizontal Gameweek Selector Slider (Weeks 1 to 30) */}
                    <div className="pt-2 border-t border-slate-800/80">
                      <span className="text-[10px] text-slate-400 block mb-1.5 font-bold">انتخاب هفته مسابقاتی (هفته‌های ۱ تا ۳۰):</span>
                      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                        {Array.from({ length: 30 }, (_, i) => i + 1).map((gwNumber) => {
                          const gwLabel = `هفته ${gwNumber}`;
                          const selectedGwNum = extractRoundNumber(selectedGameweek) || 1;
                          const isSelected = selectedGwNum === gwNumber;
                          const gwMatches = (allMatches || []).filter((m) => extractRoundNumber(m.round_name) === gwNumber);
                          const hasLive = gwMatches.some((m) => m.status === 'LIVE');
                          const allFin = gwMatches.length > 0 && gwMatches.every((m) => m.status === 'FINISHED');

                          return (
                            <button
                              key={gwNumber}
                              onClick={() => setSelectedGameweek(gwLabel)}
                              className={`px-3.5 py-1.5 rounded-2xl text-xs font-sport font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                                isSelected
                                  ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-2 border-cyan-400 shadow-lg shadow-cyan-950/50 scale-105'
                                  : 'bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-slate-600'
                              }`}
                            >
                              {hasLive && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>}
                              {allFin && <Check size={12} className="text-emerald-400" />}
                              <span>{gwLabel}</span>
                              <span className="text-[10px] opacity-60">({gwMatches.length})</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Matches Grid (Strictly Filtered to Selected Week) */}
                  {loadingMatches ? (
                    <div className="p-16 text-center text-cyan-400 font-bold flex flex-col items-center justify-center gap-3">
                      <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-xs">در حال بارگذاری مسابقات {selectedGameweek}...</span>
                    </div>
                  ) : gameweekMatches.length === 0 ? (
                    <div className="glass-panel p-12 text-center rounded-3xl border border-slate-800 space-y-2">
                      <Info size={28} className="text-slate-500 mx-auto" />
                      <p className="text-slate-400 text-xs">هیچ مسابقه‌ای برای {selectedGameweek} با فیلتر انتخابی یافت نشد.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {gameweekMatches.map((m) => {
                        const homeName = m.home_team_name || 'میزبان';
                        const awayName = m.away_team_name || 'میهمان';
                        const homeLogo = getTeamLogoUrl(m.home_team_logo || homeName);
                        const awayLogo = getTeamLogoUrl(m.away_team_logo || awayName);
                        const isLive = m.status === 'LIVE';
                        const isFinished = m.status === 'FINISHED';

                        let timeStr = '۱۸:۰۰';
                        if (m.date) {
                          try {
                            const dt = new Date(m.date);
                            timeStr = dt.toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false });
                          } catch (_e) {}
                        }

                        return (
                          <div
                            key={m.id}
                            onClick={() => {
                              setRefereeRoomOrigin({ sub: 'live_admin', tournamentMode: 'league' });
                              setSelectedLiveMatch(m);
                              setRefereeDeskTab('live_desk');
                            }}
                            className={`glass-panel p-4 rounded-3xl border transition-all cursor-pointer hover:-translate-y-1 shadow-xl relative overflow-hidden group ${
                              isLive
                                ? 'border-rose-500/70 bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 shadow-rose-950/40'
                                : 'border-slate-800 hover:border-cyan-500/50 bg-slate-900/80'
                            }`}
                          >
                            {/* Status Badge */}
                            <div className="flex justify-between items-center mb-3">
                              <span className="text-[10px] text-slate-400 font-sport bg-slate-950 px-2.5 py-0.5 rounded-lg border border-slate-800">
                                بازی #{m.id} • {m.round_name}
                              </span>
                              <span
                                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border flex items-center gap-1 font-sport ${
                                  isLive
                                    ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                                    : isFinished
                                    ? 'bg-slate-950 text-slate-400 border-slate-700'
                                    : 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                                }`}
                              >
                                {isLive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>}
                                {isLive ? 'در حال برگزاری زنده (LIVE)' : isFinished ? 'پایان یافته' : `ساعت ${timeStr}`}
                              </span>
                            </div>

                            {/* Teams & Score Display */}
                            <div className="flex items-center justify-between gap-3 my-2 px-2">
                              {/* Home */}
                              <div className="flex items-center gap-2.5 w-[42%] justify-start">
                                <div className="w-10 h-10 rounded-2xl bg-slate-950 border border-slate-700 p-1.5 shrink-0 flex items-center justify-center shadow-md">
                                  {homeLogo ? (
                                    <img src={homeLogo} alt={homeName} className="w-full h-full object-contain" />
                                  ) : (
                                    <span className="font-bold text-xs">{homeName.slice(0, 2)}</span>
                                  )}
                                </div>
                                <span className="font-black text-xs sm:text-sm text-white truncate">{homeName}</span>
                              </div>

                              {/* Center Score / VS */}
                              <div className="text-center shrink-0">
                                {isLive || isFinished ? (
                                  <div className="px-3 py-1 bg-slate-950 rounded-xl border border-slate-700 font-sport font-black text-sm text-[#00ff87]">
                                    {m.home_score ?? 0} - {m.away_score ?? 0}
                                  </div>
                                ) : (
                                  <span className="text-slate-500 font-sport font-bold text-xs">VS</span>
                                )}
                              </div>

                              {/* Away */}
                              <div className="flex items-center gap-2.5 w-[42%] justify-end text-left">
                                <span className="font-black text-xs sm:text-sm text-white truncate text-right">{awayName}</span>
                                <div className="w-10 h-10 rounded-2xl bg-slate-950 border border-slate-700 p-1.5 shrink-0 flex items-center justify-center shadow-md">
                                  {awayLogo ? (
                                    <img src={awayLogo} alt={awayName} className="w-full h-full object-contain" />
                                  ) : (
                                    <span className="font-bold text-xs">{awayName.slice(0, 2)}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Lineup Readiness Summary & Inspection */}
                            <div className="flex flex-col gap-1.5 text-[10.5px] py-1.5 px-1 mt-1 border-t border-slate-800/50">
                              <div className="flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLineupModalDefaultSide('home');
                                    setLineupModalMatch(m);
                                  }}
                                  className="flex items-center gap-1.5 flex-wrap hover:opacity-85 cursor-pointer text-right"
                                  title="مشاهده جزئیات ترکیب میزبان"
                                >
                                  <span className="text-slate-400">میزبان:</span>
                                  <span className={`font-bold flex items-center gap-0.5 ${m.home_lineup_ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                                    {m.home_lineup_ready ? '✓ ثبت‌شده' : '⏳ پیش‌فرض'}
                                  </span>
                                  {m.home_preset_name && (
                                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded text-[9px] font-black">
                                      ⚡ {m.home_preset_name}
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLineupModalDefaultSide('away');
                                    setLineupModalMatch(m);
                                  }}
                                  className="flex items-center gap-1.5 flex-wrap hover:opacity-85 cursor-pointer text-left"
                                  title="مشاهده جزئیات ترکیب میهمان"
                                >
                                  <span className="text-slate-400">میهمان:</span>
                                  <span className={`font-bold flex items-center gap-0.5 ${m.away_lineup_ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                                    {m.away_lineup_ready ? '✓ ثبت‌شده' : '⏳ پیش‌فرض'}
                                  </span>
                                  {m.away_preset_name && (
                                    <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded text-[9px] font-black">
                                      ⚡ {m.away_preset_name}
                                    </span>
                                  )}
                                </button>
                              </div>

                              {/* Prominent Full Lineup Inspection Button */}
                              <div className="pt-1 border-t border-slate-800/40 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setLineupModalDefaultSide('home');
                                    setLineupModalMatch(m);
                                  }}
                                  className="px-2.5 py-1 rounded-xl bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 font-bold text-[10.5px] flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                >
                                  <Eye size={12} />
                                  <span>مشاهده زمین چمن و تاکتیک مربیان</span>
                                </button>
                                <span className="text-[10px] text-slate-500">
                                  {m.home_formation || '4-3-3'} vs {m.away_formation || '4-3-3'}
                                </span>
                              </div>
                            </div>

                            {/* Action CTA */}
                            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                              <span className="text-[11px] text-slate-400">سرمربیان: {m.home_team_name?.split(' ')[0]} vs {m.away_team_name?.split(' ')[0]}</span>
                              <span className="text-cyan-400 group-hover:text-cyan-300 font-bold flex items-center gap-1">
                                <span>ورود به میز داوری و کنترل مسابقه</span>
                                <ChevronLeftIcon />
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* ============================================================== */}
              {/* MODE 2: HAZFI CUP TOURNAMENT & MATCHES BROWSER                   */}
              {/* ============================================================== */}
              {tournamentMode === 'cup' && (
                <div className="space-y-4">
                  {/* Top Sub-Navigation Tabs for Hazfi Cup */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/90 p-2.5 rounded-2xl border border-amber-500/30 shadow-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setCupSubTab('matches')}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                          cupSubTab === 'matches'
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-950/50 border border-amber-300 scale-[1.02]'
                            : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                        }`}
                      >
                        <Calendar size={15} />
                        <span>📋 مدیریت و تنظیم بازی‌ها</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCupSubTab('bracket');
                          if (selectedCupTournamentId) fetchCupBracket(selectedCupTournamentId);
                        }}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                          cupSubTab === 'bracket'
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-950/50 border border-amber-300 scale-[1.02]'
                            : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                        }`}
                      >
                        <Trophy size={15} />
                        <span>🌳 نمودار درختی براکت (Bracket)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCupSubTab('create_draw')}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                          cupSubTab === 'create_draw'
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-950/50 border border-amber-300 scale-[1.02]'
                            : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                        }`}
                      >
                        <Sparkles size={15} />
                        <span>🎲 ساخت و قرعه‌کشی جام جدید</span>
                      </button>
                    </div>

                    {selectedCupTournamentId && (
                      <div className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            loadCupMatches(selectedCupTournamentId);
                            fetchCupBracket(selectedCupTournamentId);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1.5 cursor-pointer transition-all"
                          title="به‌روزرسانی مسابقات و براکت"
                        >
                          <RefreshCw size={13} className={loadingCupMatches || loadingBracket ? 'animate-spin' : ''} />
                          <span>تازه‌سازی</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* -------------------------------------------------------- */}
                  {/* SUBTAB 1: MATCHES LIST & IN-PLACE CONFIGURATION          */}
                  {/* -------------------------------------------------------- */}
                  {cupSubTab === 'matches' && (
                    <div className="space-y-4">
                      {/* Stage Selector Header */}
                      <div className="glass-panel p-4 rounded-3xl border border-amber-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/40 space-y-3">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <div className="flex items-center gap-2.5">
                            <div className="p-2 bg-amber-900/60 rounded-xl border border-amber-400/40 text-amber-300">
                              <Trophy size={20} />
                            </div>
                            <div>
                              <h3 className="font-black text-white text-sm sm:text-base">برنامه و اتاق کنترل مسابقات جام حذفی</h3>
                              <p className="text-[11px] text-slate-400">تنظیم دستی تیم‌ها، ساعت، نتیجه، ورود به اتاق داوری و ثبت پنالتی‌ها</p>
                            </div>
                          </div>

                          {/* Filter Pills */}
                          <div className="flex bg-slate-950/80 p-1 rounded-2xl border border-slate-800 text-xs">
                            {['ALL', 'LIVE', 'SCHEDULED', 'FINISHED'].map((fKey) => (
                              <button
                                key={fKey}
                                onClick={() => setMatchFilter(fKey)}
                                className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                                  matchFilter === fKey
                                    ? 'bg-amber-500 text-slate-950 shadow-md'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                {fKey === 'ALL' ? 'همه' : fKey === 'LIVE' ? '🔴 زنده' : fKey === 'SCHEDULED' ? 'برنامه‌ریزی' : 'پایان‌یافته'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Horizontal Stage Selector Ribbon */}
                        <div className="pt-2 border-t border-slate-800/80">
                          <span className="text-[10px] text-slate-400 block mb-1.5 font-bold">انتخاب مرحله حذفی مسابقات (به ترتیب براکت و صعود):</span>
                          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                            {(dynamicCupStages || []).map((stg) => {
                              const isSelected = selectedCupStage === stg.name;
                              return (
                                <button
                                  key={stg.name}
                                  type="button"
                                  onClick={() => setSelectedCupStage(stg.name)}
                                  className={`px-3.5 py-1.5 rounded-2xl text-xs font-sport font-black whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-2 border-amber-300 shadow-lg shadow-amber-950/50 scale-105'
                                      : 'bg-slate-900/90 text-slate-300 border border-slate-800 hover:border-slate-600'
                                  }`}
                                >
                                  {stg.live > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>}
                                  {stg.is_finished && <Check size={12} className="text-emerald-400" />}
                                  <span>{stg.name}</span>
                                  <span className="text-[10px] opacity-75">
                                    ({stg.finished}/{stg.total})
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* Matches Grid (Strictly Filtered to Selected Stage) */}
                      {loadingCupMatches ? (
                        <div className="p-16 text-center text-amber-400 font-bold flex flex-col items-center justify-center gap-3">
                          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
                          <span className="text-xs">در حال بارگذاری مسابقات مرحله {selectedCupStage}...</span>
                        </div>
                      ) : stageFilteredCupMatches.length === 0 ? (
                        <div className="glass-panel p-12 text-center rounded-3xl border border-slate-800 space-y-3">
                          <Trophy size={32} className="text-slate-500 mx-auto" />
                          <p className="text-slate-300 text-xs font-bold">هیچ مسابقه‌ای برای مرحله {selectedCupStage} یافت نشد.</p>
                          <p className="text-slate-500 text-[11px]">می‌توانید از تب «ساخت و قرعه‌کشی جام جدید»، تورنمنت جدید بسازید یا بازی‌ها را تنظیم کنید.</p>
                          <button
                            type="button"
                            onClick={() => setCupSubTab('create_draw')}
                            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs cursor-pointer shadow-md"
                          >
                            🎲 ساخت و قرعه‌کشی جام جدید
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {stageFilteredCupMatches.map((m) => {
                            const isEditing = editingMatchId === m.id;
                            const hasHomeTeam = Boolean(m.home_team || m.home_team_id || (m.home_team_name && m.home_team_name !== 'None' && m.home_team_name !== 'نامشخص'));
                            const hasAwayTeam = Boolean(m.away_team || m.away_team_id || (m.away_team_name && m.away_team_name !== 'None' && m.away_team_name !== 'نامشخص'));
                            const isBothTeamsReady = hasHomeTeam && hasAwayTeam;

                            const homeName = hasHomeTeam ? m.home_team_name : 'در انتظار برنده (TBD)';
                            const awayName = hasAwayTeam ? m.away_team_name : 'در انتظار برنده (TBD)';
                            const homeLogo = hasHomeTeam ? getTeamLogoUrl(m.home_team_logo || homeName) : null;
                            const awayLogo = hasAwayTeam ? getTeamLogoUrl(m.away_team_logo || awayName) : null;
                            const isLive = m.status === 'LIVE';
                            const isFinished = m.status === 'FINISHED';
                            const hasPenalties = m.home_penalties != null && m.away_penalties != null;

                            let timeStr = '۱۸:۰۰';
                            if (m.date) {
                              try {
                                const dt = new Date(m.date);
                                timeStr = dt.toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false });
                              } catch (_e) {}
                            }

                            return (
                              <div
                                key={m.id}
                                className={`glass-panel p-4 rounded-3xl border transition-all shadow-xl relative overflow-hidden ${
                                  isLive
                                    ? 'border-rose-500/70 bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 shadow-rose-950/40'
                                    : 'border-slate-800 bg-slate-900/80'
                                }`}
                              >
                                {/* Status Badge & Stage */}
                                <div className="flex justify-between items-center mb-3">
                                  <span className="text-[10px] text-amber-300 font-sport bg-amber-950/80 px-2.5 py-0.5 rounded-lg border border-amber-500/30 flex items-center gap-1">
                                    <Trophy size={11} className="text-amber-400" />
                                    <span>بازی #{m.id} • {m.round_name}</span>
                                  </span>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (isEditing) {
                                          setEditingMatchId(null);
                                        } else {
                                          handleStartEditMatch(m);
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-xl bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-500/30 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                                      title="تنظیم دستی تیم‌ها، تاریخ، زمان و نتیجه"
                                    >
                                      <Edit2 size={11} />
                                      <span>{isEditing ? 'بستن فرم' : 'تنظیم دستی'}</span>
                                    </button>

                                    <span
                                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border flex items-center gap-1 font-sport ${
                                        isLive
                                          ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                                          : isFinished
                                          ? 'bg-slate-950 text-slate-400 border-slate-700'
                                          : 'bg-amber-950 text-amber-300 border-amber-500/40'
                                      }`}
                                    >
                                      {isLive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>}
                                      {isLive ? 'در حال برگزاری (LIVE)' : isFinished ? 'پایان یافته' : `ساعت ${timeStr}`}
                                    </span>
                                  </div>
                                </div>

                                {/* IN-PLACE MANUAL MATCH EDITING PANEL */}
                                {isEditing ? (
                                  <div className="p-4 bg-slate-950/95 rounded-2xl border border-amber-400/60 space-y-3 shadow-2xl animate-fadeIn">
                                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                      <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                                        <Edit2 size={13} />
                                        <span>تنظیم دستی مسابقه #{m.id} و اسلات براکت</span>
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-sport">مرحله: {m.round_name}</span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                      {/* Home Team Select */}
                                      <div className="space-y-1">
                                        <label className="text-[10.5px] font-bold text-slate-300 block">تیم میزبان:</label>
                                        <select
                                          value={editingMatchForm.home_team_id}
                                          onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_team_id: e.target.value }))}
                                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-1.5 text-white font-bold focus:outline-none"
                                        >
                                          <option value="">-- بدون تیم (خالی) --</option>
                                          {(allTeams || []).map((t) => (
                                            <option key={t.id} value={t.id}>{t.name}</option>
                                          ))}
                                        </select>
                                      </div>

                                      {/* Away Team Select */}
                                      <div className="space-y-1">
                                        <label className="text-[10.5px] font-bold text-slate-300 block">تیم میهمان:</label>
                                        <select
                                          value={editingMatchForm.away_team_id}
                                          onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_team_id: e.target.value }))}
                                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-1.5 text-white font-bold focus:outline-none"
                                        >
                                          <option value="">-- بدون تیم (خالی) --</option>
                                          {(allTeams || []).map((t) => (
                                            <option key={t.id} value={t.id}>{t.name}</option>
                                          ))}
                                        </select>
                                      </div>

                                      {/* Scheduled Date & Time */}
                                      <div className="space-y-1">
                                        <label className="text-[10.5px] font-bold text-slate-300 block">تاریخ برگزاری (میلادی):</label>
                                        <input
                                          type="date"
                                          value={editingMatchForm.date}
                                          onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, date: e.target.value }))}
                                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-1.5 text-white font-sport focus:outline-none"
                                        />
                                      </div>

                                      <div className="space-y-1">
                                        <label className="text-[10.5px] font-bold text-slate-300 block">ساعت مسابقه:</label>
                                        <input
                                          type="time"
                                          value={editingMatchForm.time}
                                          onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, time: e.target.value }))}
                                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-1.5 text-white font-sport focus:outline-none"
                                        />
                                      </div>

                                      {/* Status & Scores */}
                                      <div className="space-y-1">
                                        <label className="text-[10.5px] font-bold text-slate-300 block">وضعیت بازی:</label>
                                        <select
                                          value={editingMatchForm.status}
                                          onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, status: e.target.value }))}
                                          className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2.5 py-1.5 text-white font-bold focus:outline-none"
                                        >
                                          <option value="SCHEDULED">برنامه‌ریزی شده (SCHEDULED)</option>
                                          <option value="LIVE">در حال برگزاری زنده (LIVE)</option>
                                          <option value="FINISHED">پایان یافته (FINISHED)</option>
                                          <option value="POSTPONED">به تعویق افتاده (POSTPONED)</option>
                                        </select>
                                      </div>

                                      <div className="grid grid-cols-2 gap-2">
                                        <div className="space-y-1">
                                          <label className="text-[10px] text-slate-400 block font-bold">گل میزبان:</label>
                                          <input
                                            type="number"
                                            min="0"
                                            value={editingMatchForm.home_score}
                                            onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_score: e.target.value }))}
                                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2 py-1.5 text-center text-white font-bold font-sport focus:outline-none"
                                          />
                                        </div>
                                        <div className="space-y-1">
                                          <label className="text-[10px] text-slate-400 block font-bold">گل میهمان:</label>
                                          <input
                                            type="number"
                                            min="0"
                                            value={editingMatchForm.away_score}
                                            onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_score: e.target.value }))}
                                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2 py-1.5 text-center text-white font-bold font-sport focus:outline-none"
                                          />
                                        </div>
                                      </div>

                                      {/* Penalty Inputs */}
                                      <div className="col-span-1 sm:col-span-2 grid grid-cols-2 gap-2 p-2.5 bg-amber-950/40 rounded-xl border border-amber-500/25">
                                        <div className="space-y-1">
                                          <label className="text-[10px] text-amber-300 block font-bold">پنالتی میزبان (در صورت تساوی):</label>
                                          <input
                                            type="number"
                                            min="0"
                                            placeholder="خالی"
                                            value={editingMatchForm.home_penalties}
                                            onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_penalties: e.target.value }))}
                                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2 py-1 text-center text-amber-300 font-bold font-sport focus:outline-none"
                                          />
                                        </div>
                                        <div className="space-y-1">
                                          <label className="text-[10px] text-amber-300 block font-bold">پنالتی میهمان (در صورت تساوی):</label>
                                          <input
                                            type="number"
                                            min="0"
                                            placeholder="خالی"
                                            value={editingMatchForm.away_penalties}
                                            onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_penalties: e.target.value }))}
                                            className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2 py-1 text-center text-amber-300 font-bold font-sport focus:outline-none"
                                          />
                                        </div>
                                      </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                                      <button
                                        type="button"
                                        onClick={() => setEditingMatchId(null)}
                                        disabled={savingMatchEdit}
                                        className="px-4 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold transition-colors cursor-pointer"
                                      >
                                        انصراف
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSaveMatchEdit(m.id)}
                                        disabled={savingMatchEdit}
                                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs shadow-md hover:from-amber-400 hover:to-orange-400 transition-all flex items-center gap-1.5 cursor-pointer"
                                      >
                                        {savingMatchEdit ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                                        <span>{savingMatchEdit ? 'در حال ذخیره...' : 'ثبت و ذخیره تغییرات'}</span>
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <>
                                    {/* Teams & Score Display */}
                                    <div className="flex items-center justify-between gap-3 my-2 px-2">
                                      {/* Home */}
                                      <div className="flex items-center gap-2.5 w-[42%] justify-start">
                                        <div className={`w-10 h-10 rounded-2xl border p-1.5 shrink-0 flex items-center justify-center shadow-md ${
                                          hasHomeTeam ? 'bg-slate-950 border-slate-700' : 'bg-amber-950/40 border-amber-500/40 text-amber-400'
                                        }`}>
                                          {hasHomeTeam && homeLogo ? (
                                            <img src={homeLogo} alt={homeName} className="w-full h-full object-contain" />
                                          ) : hasHomeTeam ? (
                                            <span className="font-bold text-xs">{homeName.slice(0, 2)}</span>
                                          ) : (
                                            <Clock size={16} className="text-amber-400" />
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <span className={`font-black text-xs sm:text-sm truncate block ${hasHomeTeam ? 'text-white' : 'text-amber-300/90 font-bold'}`}>
                                            {homeName}
                                          </span>
                                          {!hasHomeTeam && <span className="text-[9.5px] text-slate-500 block">اسلات صعود #{m.id}</span>}
                                        </div>
                                      </div>

                                      {/* Center Score / VS / Penalties */}
                                      <div className="text-center shrink-0 flex flex-col items-center">
                                        {isLive || isFinished ? (
                                          <div className="space-y-0.5">
                                            <div className="px-3 py-1 bg-slate-950 rounded-xl border border-slate-700 font-sport font-black text-sm text-[#00ff87]">
                                              {m.home_score ?? 0} - {m.away_score ?? 0}
                                            </div>
                                            {hasPenalties && (
                                              <span className="text-[10px] text-amber-300 font-sport font-bold block bg-amber-950/80 px-2 py-0.2 rounded border border-amber-500/30">
                                                پنالتی: {m.home_penalties} - {m.away_penalties}
                                              </span>
                                            )}
                                          </div>
                                        ) : (
                                          <span className="text-slate-500 font-sport font-bold text-xs">VS</span>
                                        )}
                                      </div>

                                      {/* Away */}
                                      <div className="flex items-center gap-2.5 w-[42%] justify-end text-left">
                                        <div className="min-w-0 text-right">
                                          <span className={`font-black text-xs sm:text-sm truncate block ${hasAwayTeam ? 'text-white' : 'text-amber-300/90 font-bold'}`}>
                                            {awayName}
                                          </span>
                                          {!hasAwayTeam && <span className="text-[9.5px] text-slate-500 block">اسلات صعود #{m.id}</span>}
                                        </div>
                                        <div className={`w-10 h-10 rounded-2xl border p-1.5 shrink-0 flex items-center justify-center shadow-md ${
                                          hasAwayTeam ? 'bg-slate-950 border-slate-700' : 'bg-amber-950/40 border-amber-500/40 text-amber-400'
                                        }`}>
                                          {hasAwayTeam && awayLogo ? (
                                            <img src={awayLogo} alt={awayName} className="w-full h-full object-contain" />
                                          ) : hasAwayTeam ? (
                                            <span className="font-bold text-xs">{awayName.slice(0, 2)}</span>
                                          ) : (
                                            <Clock size={16} className="text-amber-400" />
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Lineup Readiness Summary & Inspection */}
                                    <div className="flex flex-col gap-1.5 text-[10.5px] py-1.5 px-1 mt-1 border-t border-slate-800/50">
                                      <div className="flex items-center justify-between">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setLineupModalDefaultSide('home');
                                            setLineupModalMatch(m);
                                          }}
                                          className="flex items-center gap-1.5 flex-wrap hover:opacity-85 cursor-pointer text-right"
                                          title="مشاهده جزئیات ترکیب میزبان"
                                        >
                                          <span className="text-slate-400">میزبان:</span>
                                          <span className={`font-bold flex items-center gap-0.5 ${m.home_lineup_ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {m.home_lineup_ready ? '✓ ثبت‌شده' : '⏳ پیش‌فرض'}
                                          </span>
                                          {m.home_preset_name && (
                                            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded text-[9px] font-black">
                                              ⚡ {m.home_preset_name}
                                            </span>
                                          )}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setLineupModalDefaultSide('away');
                                            setLineupModalMatch(m);
                                          }}
                                          className="flex items-center gap-1.5 flex-wrap hover:opacity-85 cursor-pointer text-left"
                                          title="مشاهده جزئیات ترکیب میهمان"
                                        >
                                          <span className="text-slate-400">میهمان:</span>
                                          <span className={`font-bold flex items-center gap-0.5 ${m.away_lineup_ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {m.away_lineup_ready ? '✓ ثبت‌شده' : '⏳ پیش‌فرض'}
                                          </span>
                                          {m.away_preset_name && (
                                            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded text-[9px] font-black">
                                              ⚡ {m.away_preset_name}
                                            </span>
                                          )}
                                        </button>
                                      </div>

                                      {/* Full Lineup Inspection Button & Forfeits */}
                                      <div className="pt-1 border-t border-slate-800/40 flex items-center justify-between">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setLineupModalDefaultSide('home');
                                            setLineupModalMatch(m);
                                          }}
                                          className="px-2.5 py-1 rounded-xl bg-amber-950/80 hover:bg-amber-900 border border-amber-500/40 text-amber-300 font-bold text-[10.5px] flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                        >
                                          <Eye size={12} />
                                          <span>مشاهده زمین چمن و تاکتیک مربیان</span>
                                        </button>

                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleCupForfeit(m.id, 'HOME');
                                            }}
                                            className="px-2 py-0.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-[9.5px] font-bold transition-all cursor-pointer"
                                            title="ثبت باخت فنی ۳-۰ به نفع میزبان"
                                          >
                                            باخت فنی میهمان
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleCupForfeit(m.id, 'AWAY');
                                            }}
                                            className="px-2 py-0.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-[9.5px] font-bold transition-all cursor-pointer"
                                            title="ثبت باخت فنی ۳-۰ به نفع میهمان"
                                          >
                                            باخت فنی میزبان
                                          </button>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Action CTA to Referee Room */}
                                    {isBothTeamsReady ? (
                                      <div
                                        onClick={() => {
                                          setRefereeRoomOrigin({ sub: 'live_admin', tournamentMode: 'cup', cupTournamentId: selectedCupTournamentId });
                                          setSelectedLiveMatch(m);
                                          setRefereeDeskTab('live_desk');
                                        }}
                                        className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs cursor-pointer group hover:bg-amber-950/30 p-1 rounded-xl transition-all"
                                      >
                                        <span className="text-[11px] text-slate-400">
                                          سرمربیان: {(m.home_team_name || 'میزبان').split(' ')[0]} vs {(m.away_team_name || 'میهمان').split(' ')[0]}
                                        </span>
                                        <span className="text-amber-400 group-hover:text-amber-300 font-bold flex items-center gap-1">
                                          <span>ورود به میز داوری و کنترل مسابقه ⚡</span>
                                          <ChevronLeftIcon />
                                        </span>
                                      </div>
                                    ) : (
                                      <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs p-1 rounded-xl bg-slate-950/40">
                                        <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1.5">
                                          <Clock size={12} className="text-amber-400 animate-pulse" />
                                          <span>در انتظار تعیین تیم‌های صعودکننده به این مرحله</span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleStartEditMatch(m);
                                          }}
                                          className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                                          title="تنظیم دستی تیم‌های این مسابقه"
                                        >
                                          <Edit2 size={11} />
                                          <span>تنظیم دستی تیم‌ها</span>
                                        </button>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* -------------------------------------------------------- */}
                  {/* SUBTAB 2: INTERACTIVE KNOCKOUT BRACKET TREE              */}
                  {/* -------------------------------------------------------- */}
                  {cupSubTab === 'bracket' && (
                    <div className="space-y-4">
                      {loadingBracket ? (
                        <div className="p-16 text-center text-amber-400 font-bold flex flex-col items-center justify-center gap-3">
                          <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin"></div>
                          <span className="text-xs">در حال بارگذاری نمودار درختی براکت حذفی...</span>
                        </div>
                      ) : cupBracketData?.rounds && cupBracketData.rounds.length > 0 ? (
                        <div className="glass-panel p-6 rounded-3xl border border-amber-500/30 bg-slate-950/90 shadow-2xl space-y-6 overflow-x-auto">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                            <div className="flex items-center gap-2.5">
                              <div className="p-2.5 bg-amber-950/80 rounded-2xl border border-amber-500/40 text-amber-300">
                                <Trophy size={22} />
                              </div>
                              <div>
                                <h3 className="font-black text-white text-base sm:text-lg flex items-center gap-2">
                                  <span>نمودار درختی براکت:</span>
                                  <span className="text-amber-400">{cupBracketData.tournament?.name || 'جام حذفی'}</span>
                                </h3>
                                <p className="text-xs text-slate-400">مسیر پیشروی، تقابل تیم‌ها در هر مرحله و صعود هوشمند برندگان به فینال مسابقات</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (selectedCupTournamentId) fetchCupBracket(selectedCupTournamentId);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <RefreshCw size={13} className={loadingBracket ? 'animate-spin' : ''} />
                                <span>به‌روزرسانی براکت</span>
                              </button>
                            </div>
                          </div>

                          {/* Horizontal Flowing Round Tiers */}
                          <div className="flex items-stretch gap-6 min-w-[850px] py-4">
                            {cupBracketData.rounds.map((rnd, rIndex) => {
                              const isFinal = rnd.name === 'فینال' || rIndex === cupBracketData.rounds.length - 1;

                              return (
                                <div key={rnd.name} className="flex-1 flex flex-col space-y-4">
                                  {/* Round Column Header */}
                                  <div className={`p-3 rounded-2xl border text-center transition-all ${
                                    isFinal
                                      ? 'bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border-amber-400/50 shadow-lg shadow-amber-950/50'
                                      : 'bg-slate-900/90 border-slate-800'
                                  }`}>
                                    <span className="text-xs font-black text-white flex items-center justify-center gap-1.5">
                                      {isFinal && <span>🏆</span>}
                                      <span>{rnd.name}</span>
                                    </span>
                                    <span className="text-[10.5px] text-slate-400 block mt-0.5 font-sport">
                                      {(rnd.matches || []).length} مسابقه
                                    </span>
                                  </div>

                                  {/* Match Cards in this Tier */}
                                  <div className="flex-1 flex flex-col justify-around gap-4">
                                    {(rnd.matches || []).map((m) => {
                                      const isFinished = m.status === 'FINISHED';
                                      const isLive = m.status === 'LIVE';
                                      const homeWon = isFinished && (
                                        m.home_score > m.away_score ||
                                        (m.home_score === m.away_score && m.home_penalties > m.away_penalties)
                                      );
                                      const awayWon = isFinished && (
                                        m.away_score > m.home_score ||
                                        (m.home_score === m.away_score && m.away_penalties > m.home_penalties)
                                      );
                                      const homeLogo = getTeamLogoUrl(m.home_team_logo || m.home_team_name);
                                      const awayLogo = getTeamLogoUrl(m.away_team_logo || m.away_team_name);

                                      return (
                                        <div
                                          key={m.id}
                                          className={`p-3.5 rounded-2xl border transition-all shadow-md relative ${
                                            isLive
                                              ? 'bg-rose-950/40 border-rose-500/60 shadow-rose-950/40'
                                              : isFinished
                                              ? 'bg-slate-950/80 border-slate-800 hover:border-amber-500/40'
                                              : 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700'
                                          }`}
                                        >
                                          {/* Match Slot Header */}
                                          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-2 border-b border-slate-800/60 pb-1.5">
                                            <span className="font-sport font-bold text-amber-300">مسابقه #{m.id}</span>
                                            <span className={`px-2 py-0.5 rounded-full font-bold font-sport ${
                                              isLive
                                                ? 'bg-rose-950 text-rose-300 border border-rose-500 animate-pulse'
                                                : isFinished
                                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                                : 'bg-slate-900 text-slate-400 border border-slate-800'
                                            }`}>
                                              {isLive ? '🔴 در حال بازی' : isFinished ? '✓ پایان' : 'برنامه‌ریزی'}
                                            </span>
                                          </div>

                                          {/* Teams Rows */}
                                          <div className="space-y-1.5">
                                            {/* Home Team */}
                                            <div className={`flex items-center justify-between p-1.5 rounded-xl border transition-all ${
                                              homeWon
                                                ? 'bg-amber-950/60 border-amber-500/50 text-amber-200 font-black'
                                                : 'bg-slate-900/60 border-slate-800/60 text-slate-300'
                                            }`}>
                                              <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-5 h-5 rounded-lg bg-slate-950 border border-slate-800 p-0.5 shrink-0 flex items-center justify-center">
                                                  {homeLogo ? (
                                                    <img src={homeLogo} alt="" className="w-full h-full object-contain" />
                                                  ) : (
                                                    <span className="text-[9px] font-bold">{(m.home_team_name || 'H').slice(0, 1)}</span>
                                                  )}
                                                </div>
                                                <span className="text-xs truncate">{m.home_team_name || 'در انتظار تیم...'}</span>
                                              </div>
                                              <div className="flex items-center gap-1 shrink-0 font-sport font-bold text-xs">
                                                {m.home_penalties != null && (
                                                  <span className="text-[9px] text-amber-400 bg-amber-950 px-1 rounded border border-amber-500/30">
                                                    ({m.home_penalties})
                                                  </span>
                                                )}
                                                <span>{isFinished || isLive ? (m.home_score ?? 0) : '-'}</span>
                                              </div>
                                            </div>

                                            {/* Away Team */}
                                            <div className={`flex items-center justify-between p-1.5 rounded-xl border transition-all ${
                                              awayWon
                                                ? 'bg-amber-950/60 border-amber-500/50 text-amber-200 font-black'
                                                : 'bg-slate-900/60 border-slate-800/60 text-slate-300'
                                            }`}>
                                              <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-5 h-5 rounded-lg bg-slate-950 border border-slate-800 p-0.5 shrink-0 flex items-center justify-center">
                                                  {awayLogo ? (
                                                    <img src={awayLogo} alt="" className="w-full h-full object-contain" />
                                                  ) : (
                                                    <span className="text-[9px] font-bold">{(m.away_team_name || 'A').slice(0, 1)}</span>
                                                  )}
                                                </div>
                                                <span className="text-xs truncate">{m.away_team_name || 'در انتظار تیم...'}</span>
                                              </div>
                                              <div className="flex items-center gap-1 shrink-0 font-sport font-bold text-xs">
                                                {m.away_penalties != null && (
                                                  <span className="text-[9px] text-amber-400 bg-amber-950 px-1 rounded border border-amber-500/30">
                                                    ({m.away_penalties})
                                                  </span>
                                                )}
                                                <span>{isFinished || isLive ? (m.away_score ?? 0) : '-'}</span>
                                              </div>
                                            </div>
                                          </div>

                                          {/* Final Champion Badge if finished */}
                                          {isFinal && isFinished && (homeWon || awayWon) && (
                                            <div className="mt-2.5 p-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black text-center text-xs shadow-lg shadow-amber-500/30 animate-pulse flex items-center justify-center gap-1.5">
                                              <Trophy size={14} />
                                              <span>قهرمان جام حذفی: {homeWon ? m.home_team_name : m.away_team_name}</span>
                                            </div>
                                          )}

                                          {/* In-Place Bracket Slot Editor */}
                                          {editingMatchId === m.id && (
                                            <div className="mt-3 p-3 bg-slate-950/95 rounded-xl border border-amber-400/60 space-y-2.5 shadow-2xl text-[11px] animate-fadeIn">
                                              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                                                <span className="font-bold text-amber-300 flex items-center gap-1">
                                                  <Edit2 size={12} />
                                                  <span>تنظیم دستی مسابقه #{m.id}</span>
                                                </span>
                                                <span className="text-[10px] text-slate-400 font-sport">{rnd.name}</span>
                                              </div>

                                              <div className="space-y-2">
                                                <div>
                                                  <label className="text-[10px] font-bold text-slate-300 block mb-0.5">تیم میزبان:</label>
                                                  <select
                                                    value={editingMatchForm.home_team_id}
                                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_team_id: e.target.value }))}
                                                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-2 py-1 text-white font-bold text-xs"
                                                  >
                                                    <option value="">-- بدون تیم (خالی) --</option>
                                                    {(allTeams || []).map((t) => (
                                                      <option key={t.id} value={t.id}>{t.name}</option>
                                                    ))}
                                                  </select>
                                                </div>

                                                <div>
                                                  <label className="text-[10px] font-bold text-slate-300 block mb-0.5">تیم میهمان:</label>
                                                  <select
                                                    value={editingMatchForm.away_team_id}
                                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_team_id: e.target.value }))}
                                                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-2 py-1 text-white font-bold text-xs"
                                                  >
                                                    <option value="">-- بدون تیم (خالی) --</option>
                                                    {(allTeams || []).map((t) => (
                                                      <option key={t.id} value={t.id}>{t.name}</option>
                                                    ))}
                                                  </select>
                                                </div>

                                                <div className="grid grid-cols-2 gap-2">
                                                  <div>
                                                    <label className="text-[10px] text-slate-400 block mb-0.5">گل میزبان:</label>
                                                    <input
                                                      type="number"
                                                      min="0"
                                                      value={editingMatchForm.home_score}
                                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_score: e.target.value }))}
                                                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs font-mono font-bold"
                                                    />
                                                  </div>
                                                  <div>
                                                    <label className="text-[10px] text-slate-400 block mb-0.5">گل میهمان:</label>
                                                    <input
                                                      type="number"
                                                      min="0"
                                                      value={editingMatchForm.away_score}
                                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_score: e.target.value }))}
                                                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs font-mono font-bold"
                                                    />
                                                  </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-2">
                                                  <div>
                                                    <label className="text-[10px] text-slate-400 block mb-0.5">پنالتی میزبان:</label>
                                                    <input
                                                      type="number"
                                                      min="0"
                                                      placeholder="اختیاری"
                                                      value={editingMatchForm.home_penalties}
                                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_penalties: e.target.value }))}
                                                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-amber-300 text-xs font-mono"
                                                    />
                                                  </div>
                                                  <div>
                                                    <label className="text-[10px] text-slate-400 block mb-0.5">پنالتی میهمان:</label>
                                                    <input
                                                      type="number"
                                                      min="0"
                                                      placeholder="اختیاری"
                                                      value={editingMatchForm.away_penalties}
                                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_penalties: e.target.value }))}
                                                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-amber-300 text-xs font-mono"
                                                    />
                                                  </div>
                                                </div>

                                                <div>
                                                  <label className="text-[10px] text-slate-400 block mb-0.5">وضعیت مسابقه:</label>
                                                  <select
                                                    value={editingMatchForm.status}
                                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, status: e.target.value }))}
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs"
                                                  >
                                                    <option value="SCHEDULED">برنامه‌ریزی شده</option>
                                                    <option value="LIVE">در حال برگزاری</option>
                                                    <option value="FINISHED">پایان یافته</option>
                                                  </select>
                                                </div>

                                                <div className="flex items-center gap-2 pt-1">
                                                  <button
                                                    type="button"
                                                    disabled={savingMatchEdit}
                                                    onClick={() => handleSaveMatchEdit(m.id)}
                                                    className="flex-1 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-1 shadow cursor-pointer disabled:opacity-50"
                                                  >
                                                    {savingMatchEdit ? <RefreshCw size={11} className="animate-spin" /> : <Save size={11} />}
                                                    <span>ذخیره تغییرات</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => setEditingMatchId(null)}
                                                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                                                  >
                                                    انصراف
                                                  </button>
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          {/* Bracket Match Actions */}
                                          <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-1 text-[10px]">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (editingMatchId === m.id) {
                                                  setEditingMatchId(null);
                                                } else {
                                                  handleStartEditMatch(m);
                                                }
                                              }}
                                              className={`px-2 py-0.5 rounded-lg border transition-all cursor-pointer font-bold ${
                                                editingMatchId === m.id
                                                  ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                                                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
                                              }`}
                                              title="ویرایش این بازی و ست کردن تیم‌ها"
                                            >
                                              <Edit2 size={10} className="inline mr-1" />
                                              <span>{editingMatchId === m.id ? 'بستن فرم' : 'تنظیم اسلات'}</span>
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() => {
                                                setRefereeRoomOrigin({ sub: 'live_admin', tournamentMode: 'battle_royale', brTournamentId: selectedBrTournamentId });
                                                setSelectedLiveMatch(m);
                                                setRefereeDeskTab('live_desk');
                                              }}
                                              className="px-2 py-0.5 rounded-lg bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-500/40 transition-all cursor-pointer font-bold"
                                              title="ورود به اتاق داوری این مسابقه"
                                            >
                                              ⚖️ داوری
                                            </button>

                                            {isFinished && m.next_match_id && (
                                              <button
                                                type="button"
                                                onClick={() => handleAdvanceWinnerInBracket(m.id)}
                                                className="px-2 py-0.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/40 transition-all cursor-pointer font-bold"
                                                title="صعود دستی برنده به مرحله بعد"
                                              >
                                                صعود برنده ➔
                                              </button>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="glass-panel p-12 text-center rounded-3xl border border-slate-800 space-y-3">
                          <Trophy size={36} className="text-amber-500/50 mx-auto" />
                          <h4 className="text-white font-bold text-sm sm:text-base">هنوز براکت حذفی تشکیل نشده است</h4>
                          <p className="text-slate-400 text-xs max-w-md mx-auto">
                            می‌توانید از تب «ساخت و قرعه‌کشی جام جدید» اولین تورنمنت حذفی را با قرعه‌کشی تصادفی یا تنظیم دستی تقابل‌ها ایجاد کنید.
                          </p>
                          <button
                            type="button"
                            onClick={() => setCupSubTab('create_draw')}
                            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black text-xs shadow-lg cursor-pointer"
                          >
                            🎲 ورود به استودیو ساخت جام جدید
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* -------------------------------------------------------- */}
                  {/* SUBTAB 3: CREATE CUP & DRAW STUDIO                       */}
                  {/* -------------------------------------------------------- */}
                  {cupSubTab === 'create_draw' && (
                    <div className="glass-panel p-6 rounded-3xl border border-amber-500/30 bg-slate-950/90 shadow-2xl space-y-6">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2.5 bg-amber-900/60 rounded-2xl border border-amber-400/40 text-amber-300">
                            <Sparkles size={22} />
                          </div>
                          <div>
                            <h3 className="font-black text-white text-base sm:text-lg">استودیو ساخت و قرعه‌کشی جام حذفی جدید</h3>
                            <p className="text-xs text-slate-400">امکان انتخاب بین قرعه‌کشی خودکار تصادفی یا مشخص کردن دستی تقابل‌ها و اسلات‌های براکت</p>
                          </div>
                        </div>
                      </div>

                      <form onSubmit={handleCreateCupSubmit} className="space-y-5">
                        {/* Tournament Name & Team Count */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-300 block">نام تورنمنت جام حذفی:</label>
                            <input
                              type="text"
                              value={newCupForm.name}
                              onChange={(e) => setNewCupForm((prev) => ({ ...prev, name: e.target.value }))}
                              placeholder="مثلاً: جام حذفی مستر لیگ فصل اول"
                              className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-2xl px-3 py-2 text-white text-xs font-bold focus:outline-none"
                              required
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-300 block">تعداد تیم‌های حاضر در جام:</label>
                            <div className="grid grid-cols-4 gap-2">
                              {[4, 8, 16, 32].map((cnt) => (
                                <button
                                  key={cnt}
                                  type="button"
                                  onClick={() => handleTeamCountChange(cnt)}
                                  className={`py-2 rounded-xl text-xs font-sport font-black transition-all cursor-pointer border ${
                                    newCupForm.teamCount === cnt
                                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-md scale-105'
                                      : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                  }`}
                                >
                                  {cnt} تیم
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Draw Mode Switcher */}
                        <div className="space-y-2 pt-2 border-t border-slate-800">
                          <label className="text-xs font-bold text-slate-300 block">نوع چیدمان و قرعه‌کشی براکت:</label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setNewCupForm((prev) => ({ ...prev, drawMode: 'random' }))}
                              className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                                newCupForm.drawMode === 'random'
                                  ? 'bg-gradient-to-br from-amber-950/80 to-slate-900 border-amber-400 text-white shadow-lg'
                                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <span className="text-2xl">🎲</span>
                              <div>
                                <strong className="text-xs block text-white">قرعه‌کشی تصادفی (Random Auto-Draw)</strong>
                                <span className="text-[11px] text-slate-400 block mt-0.5">
                                  تیم‌ها انتخاب شده و سیستم به صورت خودکار و تصادفی تقابل‌های مرحله اول را قرعه‌کشی می‌کند.
                                </span>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setNewCupForm((prev) => ({ ...prev, drawMode: 'manual' }));
                                if (newCupForm.manualPairs.length === 0 || !newCupForm.manualPairs[0]?.home_team_id) {
                                  handleSelectAllLeagueTeams();
                                }
                              }}
                              className={`p-3.5 rounded-2xl border text-right transition-all cursor-pointer flex items-start gap-3 ${
                                newCupForm.drawMode === 'manual'
                                  ? 'bg-gradient-to-br from-amber-950/80 to-slate-900 border-amber-400 text-white shadow-lg'
                                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <span className="text-2xl">🎯</span>
                              <div>
                                <strong className="text-xs block text-white">تنظیم دستی تقابل‌ها و براکت (Manual Matchups)</strong>
                                <span className="text-[11px] text-slate-400 block mt-0.5">
                                  شما مشخص می‌کنید کدام تیم دقیقاً با کدام تیم در هر بازی روبرو شود و جایگاه هر تیم در درخت براکت چگونه باشد.
                                </span>
                              </div>
                            </button>
                          </div>
                        </div>

                        {/* Mode 1: Manual Matchups Pairing Studio */}
                        {newCupForm.drawMode === 'manual' && (
                          <div className="space-y-3 p-4 bg-slate-900/70 rounded-2xl border border-slate-800">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                                  <span>🎯 مشخص کردن دستی {newCupForm.teamCount / 2} تقابل مرحله اول</span>
                                </h4>
                                <p className="text-[11px] text-slate-400">تیم میزبان و میهمان را برای هر بازی به دلخواه تعیین نمایید</p>
                              </div>
                              <button
                                type="button"
                                onClick={handleSelectAllLeagueTeams}
                                className="px-3 py-1 rounded-xl bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all cursor-pointer"
                              >
                                ⚡ چیدمان خودکار با تیم‌های لیگ
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                              {newCupForm.manualPairs.map((pair, idx) => (
                                <div key={idx} className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2 shadow-sm">
                                  <span className="text-[10px] font-sport font-black text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-500/30 inline-block">
                                    بازی #{idx + 1}
                                  </span>

                                  <div className="grid grid-cols-2 gap-2">
                                    <div className="space-y-1">
                                      <label className="text-[10px] text-slate-400 block font-bold">تیم میزبان:</label>
                                      <select
                                        value={pair.home_team_id || ''}
                                        onChange={(e) => handleManualPairChange(idx, 'home', e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2 py-1 text-xs text-white font-bold focus:outline-none"
                                      >
                                        <option value="">-- انتخاب تیم --</option>
                                        {(allTeams || []).map((t) => (
                                          <option key={t.id} value={t.id}>{t.name}</option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="space-y-1">
                                      <label className="text-[10px] text-slate-400 block font-bold">تیم میهمان:</label>
                                      <select
                                        value={pair.away_team_id || ''}
                                        onChange={(e) => handleManualPairChange(idx, 'away', e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl px-2 py-1 text-xs text-white font-bold focus:outline-none"
                                      >
                                        <option value="">-- انتخاب تیم --</option>
                                        {(allTeams || []).map((t) => (
                                          <option key={t.id} value={t.id}>{t.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Mode 2: Random Team Checkboxes Selector */}
                        {newCupForm.drawMode === 'random' && (
                          <div className="space-y-3 p-4 bg-slate-900/70 rounded-2xl border border-slate-800">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="text-xs font-bold text-white">
                                  تیم‌های حاضر در قرعه‌کشی ({newCupForm.selectedTeamIds.length} از {newCupForm.teamCount} تیم انتخاب شده)
                                </h4>
                                <p className="text-[11px] text-slate-400">تیم‌ها به صورت تصادفی در براکت روبروی هم قرار خواهند گرفت</p>
                              </div>
                              <button
                                type="button"
                                onClick={handleSelectAllLeagueTeams}
                                className="px-3 py-1 rounded-xl bg-amber-950 hover:bg-amber-900 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all cursor-pointer"
                              >
                                ⚡ انتخاب خودکار {newCupForm.teamCount} تیم اول لیگ
                              </button>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
                              {(allTeams || []).map((t) => {
                                const isSelected = newCupForm.selectedTeamIds.includes(t.id);
                                const logo = getTeamLogoUrl(t.logo || t.name);

                                return (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => handleToggleTeamForCup(t.id)}
                                    className={`p-2 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-2 ${
                                      isSelected
                                        ? 'bg-amber-950/70 border-amber-400 text-amber-200 shadow-sm'
                                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                                    }`}
                                  >
                                    <div className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-800 p-0.5 shrink-0 flex items-center justify-center">
                                      {logo ? (
                                        <img src={logo} alt="" className="w-full h-full object-contain" />
                                      ) : (
                                        <span className="text-[9px] font-bold">{(t.name || 'T').slice(0, 1)}</span>
                                      )}
                                    </div>
                                    <span className="text-xs font-bold truncate flex-1">{t.name}</span>
                                    {isSelected && <Check size={13} className="text-amber-400 shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Submit Button */}
                        <div className="pt-3 border-t border-slate-800 flex items-center justify-end">
                          <button
                            type="submit"
                            disabled={creatingCup}
                            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs sm:text-sm shadow-xl shadow-amber-950/50 flex items-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                          >
                            {creatingCup ? <RefreshCw size={16} className="animate-spin" /> : <Trophy size={16} />}
                            <span>{creatingCup ? 'در حال ایجاد جام و ساخت براکت...' : 'ایجاد جام و ساخت براکت مسابقات 🏆'}</span>
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* MODE 3: BATTLE ROYALE (DOUBLE ELIMINATION) REFEREE MANAGEMENT   */}
              {/* ============================================================== */}
              {tournamentMode === 'battle_royale' && (
                <div className="space-y-4">
                  {/* Tournament Header & Stats Ribbon */}
                  <div className="glass-panel p-4 rounded-3xl border border-rose-500/40 bg-gradient-to-r from-slate-950 via-slate-900 to-rose-950/40 space-y-3 shadow-2xl">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-gradient-to-br from-rose-500 to-amber-600 rounded-2xl text-slate-950 shadow-lg shadow-rose-950/50">
                          <Swords size={22} className="text-slate-950" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-black text-white">
                              اتاق داوری و مدیریت نبرد رویال (Double Elimination)
                            </h2>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40">
                              فرمت فعال
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            مدیریت براکت برندگان، بازندگان، فینال نهایی، تنظیم دستی بازی‌ها و ثبت نتایج زنده
                          </p>
                        </div>
                      </div>

                      {/* BR Stats & Refresh CTA */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-2xl border border-slate-800 text-xs font-sport">
                          <span className="text-slate-400 text-[11px]">کل مسابقات:</span>
                          <span className="text-rose-400 font-bold">{brStats.total_matches || (allBrMatchesChronological || []).length}</span>
                          <span className="text-slate-600">|</span>
                          <span className="text-slate-400 text-[11px]">پایان‌یافته:</span>
                          <span className="text-emerald-400 font-bold">{brStats.finished_matches || (allBrMatchesChronological || []).filter((m) => m.status === 'FINISHED').length}</span>
                          <span className="text-slate-600">|</span>
                          <span className="text-slate-400 text-[11px]">باقی‌مانده:</span>
                          <span className="text-amber-400 font-bold">{brStats.remaining_matches || (allBrMatchesChronological || []).filter((m) => m.status !== 'FINISHED').length}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            loadBattleRoyaleMatches(selectedBrTournamentId);
                            if (selectedBrTournamentId) fetchBattleRoyaleBracket(selectedBrTournamentId);
                          }}
                          disabled={loadingBrMatches || loadingBrBracket}
                          className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-300 border border-slate-700 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                          title="به‌روزرسانی براکت و بازی‌ها"
                        >
                          <RefreshCw size={15} className={(loadingBrMatches || loadingBrBracket) ? 'animate-spin' : ''} />
                        </button>
                      </div>
                    </div>

                    {/* Champion Banner (if decided) */}
                    {brChampion && (
                      <div className="p-3 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-transparent border border-amber-500/40 rounded-2xl flex items-center justify-between gap-3 animate-pulse">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/50 p-1 flex items-center justify-center">
                            <Crown size={22} className="text-amber-400" />
                          </div>
                          <div>
                            <span className="text-[11px] text-amber-300 font-black block">👑 قهرمان نهایی تورنمنت نبرد رویال مشخص شد</span>
                            <span className="text-sm font-black text-white">{brChampion.name}</span>
                          </div>
                        </div>
                        <span className="text-xs text-amber-300 font-bold bg-amber-950/80 px-3 py-1 rounded-xl border border-amber-500/30">
                          تیم قهرمان VML 🏆
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Battle Royale 4-SubTab Selector Ribbon */}
                  <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-950/90 rounded-2xl border border-slate-800 shadow-xl">
                    <button
                      type="button"
                      onClick={() => setBrSubTab('winners')}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        brSubTab === 'winners'
                          ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-950/50 scale-[1.02] border border-cyan-400/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }`}
                    >
                      <Trophy size={14} />
                      <span>جدول برندگان (Winners Bracket)</span>
                      <span className="text-[10px] opacity-75 font-sport">
                        ({(brWbRounds || []).reduce((acc, r) => acc + (r.matches || []).length, 0)})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBrSubTab('losers')}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        brSubTab === 'losers'
                          ? 'bg-gradient-to-r from-orange-500 to-rose-600 text-white shadow-md shadow-rose-950/50 scale-[1.02] border border-rose-400/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }`}
                    >
                      <Flame size={14} />
                      <span>جدول بازندگان (Losers Bracket)</span>
                      <span className="text-[10px] opacity-75 font-sport">
                        ({(brLbRounds || []).reduce((acc, r) => acc + (r.matches || []).length, 0)})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBrSubTab('grand_final')}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        brSubTab === 'grand_final'
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 shadow-md shadow-amber-950/50 scale-[1.02] border border-amber-400/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }`}
                    >
                      <Crown size={14} />
                      <span>فینال نهایی (Grand Final)</span>
                      <span className="text-[10px] opacity-75 font-sport">({(brGfMatches || []).length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBrSubTab('schedule')}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        brSubTab === 'schedule'
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-950/50 scale-[1.02] border border-purple-400/40'
                          : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                      }`}
                    >
                      <Calendar size={14} />
                      <span>تقویم و لیست مسابقات (Schedule)</span>
                      <span className="text-[10px] opacity-75 font-sport">({(allBrMatchesChronological || []).length})</span>
                    </button>
                  </div>

                  {/* Battle Royale Match Card Renderer */}
                  {(() => {
                    const renderBrMatchCard = (m, extraBadge = null) => {
                      if (!m) return null;
                      const isEditing = editingMatchId === m.id;
                      const hasHomeTeam = Boolean(
                        (m.home_team || m.home_team_id) &&
                        m.home_team_name &&
                        !['None', 'نامشخص', 'مشخص نشده (TBD)', 'TBD', 'در انتظار برنده (TBD)'].includes(String(m.home_team_name).trim())
                      );
                      const hasAwayTeam = Boolean(
                        (m.away_team || m.away_team_id) &&
                        m.away_team_name &&
                        !['None', 'نامشخص', 'مشخص نشده (TBD)', 'TBD', 'در انتظار برنده (TBD)'].includes(String(m.away_team_name).trim())
                      );
                      const isBothTeamsReady = hasHomeTeam && hasAwayTeam;

                      const homeName = hasHomeTeam ? (m.home_team_name || m.home) : 'در انتظار برنده (TBD)';
                      const awayName = hasAwayTeam ? (m.away_team_name || m.away) : 'در انتظار برنده (TBD)';
                      const homeLogo = hasHomeTeam ? getTeamLogoUrl(m.home_team_logo || homeName) : null;
                      const awayLogo = hasAwayTeam ? getTeamLogoUrl(m.away_team_logo || awayName) : null;
                      const isLive = m.status === 'LIVE';
                      const isFinished = m.status === 'FINISHED';
                      const hasPenalties = m.home_penalties != null && m.away_penalties != null;

                      let timeStr = '۱۸:۰۰';
                      if (m.date) {
                        try {
                          const dt = new Date(m.date);
                          timeStr = dt.toLocaleTimeString('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', hour12: false });
                        } catch (_e) {}
                      }

                      return (
                        <div
                          key={m.id}
                          className={`glass-panel p-4 rounded-3xl border transition-all shadow-xl relative overflow-hidden ${
                            isLive
                              ? 'border-rose-500/70 bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 shadow-rose-950/40'
                              : isFinished
                              ? 'border-slate-800/80 bg-slate-900/60'
                              : 'border-slate-800 bg-slate-900/80'
                          }`}
                        >
                          {/* Status Badge & Stage */}
                          <div className="flex justify-between items-center mb-3">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-rose-300 font-sport bg-rose-950/80 px-2.5 py-0.5 rounded-lg border border-rose-500/30 flex items-center gap-1">
                                <Swords size={11} className="text-rose-400" />
                                <span>بازی #{m.id} • {m.round_name || 'مرحله نبرد رویال'}</span>
                              </span>
                              {extraBadge}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isEditing) {
                                    setEditingMatchId(null);
                                  } else {
                                    handleStartEditMatch(m);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-xl bg-slate-950 hover:bg-slate-800 text-rose-300 border border-rose-500/30 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                                title="تنظیم دستی تیم‌ها، تاریخ، زمان و نتیجه"
                              >
                                <Edit2 size={11} />
                                <span>{isEditing ? 'بستن فرم' : 'تنظیم دستی'}</span>
                              </button>

                              <span
                                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border flex items-center gap-1 font-sport ${
                                  isLive
                                    ? 'bg-rose-950 text-rose-300 border-rose-500 animate-pulse'
                                    : isFinished
                                    ? 'bg-slate-950 text-slate-400 border-slate-700'
                                    : 'bg-amber-950 text-amber-300 border-amber-500/40'
                                }`}
                              >
                                {isLive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping"></span>}
                                {isLive ? 'در حال برگزاری (LIVE)' : isFinished ? 'پایان یافته' : `ساعت ${timeStr}`}
                              </span>
                            </div>
                          </div>

                          {/* IN-PLACE MANUAL MATCH EDITING PANEL */}
                          {isEditing ? (
                            <div className="p-4 bg-slate-950/95 rounded-2xl border border-rose-400/60 space-y-3 shadow-2xl animate-fadeIn">
                              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                                <span className="text-xs font-black text-rose-300 flex items-center gap-1.5">
                                  <Edit2 size={13} />
                                  <span>تنظیم دستی مسابقه #{m.id} و اسلات براکت نبرد رویال</span>
                                </span>
                                <span className="text-[10px] text-slate-400 font-sport">مرحله: {m.round_name}</span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                                {/* Home Team Select */}
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-bold text-slate-300 block">تیم میزبان:</label>
                                  <select
                                    value={editingMatchForm.home_team_id}
                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_team_id: e.target.value }))}
                                    className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1.5 text-white font-bold focus:outline-none"
                                  >
                                    <option value="">-- اسلات نامشخص (TBD) --</option>
                                    {(allTeams || []).map((t) => (
                                      <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Away Team Select */}
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-bold text-slate-300 block">تیم میهمان:</label>
                                  <select
                                    value={editingMatchForm.away_team_id}
                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_team_id: e.target.value }))}
                                    className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1.5 text-white font-bold focus:outline-none"
                                  >
                                    <option value="">-- اسلات نامشخص (TBD) --</option>
                                    {(allTeams || []).map((t) => (
                                      <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Date Input */}
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-bold text-slate-300 block">تاریخ مسابقه:</label>
                                  <input
                                    type="date"
                                    value={editingMatchForm.date}
                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, date: e.target.value }))}
                                    className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1 text-white font-sport focus:outline-none"
                                  />
                                </div>

                                {/* Time Input */}
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-bold text-slate-300 block">ساعت شروع:</label>
                                  <input
                                    type="time"
                                    value={editingMatchForm.time}
                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, time: e.target.value }))}
                                    className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1 text-white font-sport focus:outline-none"
                                  />
                                </div>

                                {/* Status Select */}
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-bold text-slate-300 block">وضعیت مسابقه:</label>
                                  <select
                                    value={editingMatchForm.status}
                                    onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, status: e.target.value }))}
                                    className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1.5 text-rose-300 font-bold focus:outline-none"
                                  >
                                    <option value="SCHEDULED">برنامه‌ریزی شده (SCHEDULED)</option>
                                    <option value="LIVE">در حال برگزاری (LIVE)</option>
                                    <option value="FINISHED">پایان یافته (FINISHED)</option>
                                    <option value="CANCELLED">لغو شده (CANCELLED)</option>
                                  </select>
                                </div>

                                {/* Scores */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div className="space-y-1">
                                    <label className="text-[10px] text-slate-400 block font-bold">گل میزبان:</label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={editingMatchForm.home_score}
                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_score: e.target.value }))}
                                      className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1.5 text-center text-white font-bold font-sport focus:outline-none"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <label className="text-[10px] text-slate-400 block font-bold">گل میهمان:</label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={editingMatchForm.away_score}
                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_score: e.target.value }))}
                                      className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1.5 text-center text-white font-bold font-sport focus:outline-none"
                                    />
                                  </div>
                                </div>

                                {/* Penalty Inputs */}
                                <div className="col-span-1 sm:col-span-2 grid grid-cols-2 gap-2 p-2.5 bg-rose-950/40 rounded-xl border border-rose-500/25">
                                  <div className="space-y-1">
                                    <label className="text-[10px] text-rose-300 block font-bold">پنالتی میزبان (در صورت تساوی):</label>
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="خالی"
                                      value={editingMatchForm.home_penalties}
                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, home_penalties: e.target.value }))}
                                      className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1 text-center text-rose-300 font-bold font-sport focus:outline-none"
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <label className="text-[10px] text-rose-300 block font-bold">پنالتی میهمان (در صورت تساوی):</label>
                                    <input
                                      type="number"
                                      min="0"
                                      placeholder="خالی"
                                      value={editingMatchForm.away_penalties}
                                      onChange={(e) => setEditingMatchForm((prev) => ({ ...prev, away_penalties: e.target.value }))}
                                      className="w-full bg-slate-900 border border-slate-700 focus:border-rose-400 rounded-xl px-2 py-1 text-center text-rose-300 font-bold font-sport focus:outline-none"
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                                <button
                                  type="button"
                                  onClick={() => setEditingMatchId(null)}
                                  disabled={savingMatchEdit}
                                  className="px-4 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-bold transition-colors cursor-pointer"
                                >
                                  انصراف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveMatchEdit(m.id)}
                                  disabled={savingMatchEdit}
                                  className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 text-white font-black text-xs shadow-md hover:from-rose-400 hover:to-amber-400 transition-all flex items-center gap-1.5 cursor-pointer"
                                >
                                  {savingMatchEdit ? <RefreshCw size={13} className="animate-spin" /> : <Check size={13} />}
                                  <span>{savingMatchEdit ? 'در حال ذخیره...' : 'ثبت و ذخیره تغییرات'}</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              {/* Teams & Score Display */}
                              <div className="flex items-center justify-between gap-3 my-2 px-2">
                                {/* Home */}
                                <div className="flex items-center gap-2.5 w-[42%] justify-start">
                                  <div className={`w-10 h-10 rounded-2xl border p-1.5 shrink-0 flex items-center justify-center shadow-md ${
                                    hasHomeTeam ? 'bg-slate-950 border-slate-700' : 'bg-rose-950/40 border-rose-500/40 text-rose-400'
                                  }`}>
                                    {hasHomeTeam && homeLogo ? (
                                      <img src={homeLogo} alt={homeName} className="w-full h-full object-contain" />
                                    ) : hasHomeTeam ? (
                                      <span className="text-xs font-black text-slate-400">{(homeName || 'T').slice(0, 2)}</span>
                                    ) : (
                                      <Clock size={16} className="text-rose-400" />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <span className={`text-xs sm:text-sm truncate block ${hasHomeTeam ? 'text-white font-black' : 'text-rose-300 font-bold'}`}>
                                      {homeName}
                                    </span>
                                    <span className="text-[10px] text-slate-400 block truncate">
                                      {hasHomeTeam ? `مربی: ${m.home_coach_name || 'ثبت نشده'}` : `اسلات براکت #${m.id}`}
                                    </span>
                                  </div>
                                </div>

                                {/* Score Badge */}
                                <div className="flex flex-col items-center justify-center shrink-0">
                                  <div className="px-3.5 py-1 rounded-2xl bg-slate-950 border border-slate-700 font-sport font-black text-base sm:text-lg text-white shadow-inner flex items-center gap-1.5">
                                    <span className={m.home_score > m.away_score ? 'text-rose-400' : 'text-white'}>
                                      {m.home_score != null ? m.home_score : '-'}
                                    </span>
                                    <span className="text-slate-500 text-xs">:</span>
                                    <span className={m.away_score > m.home_score ? 'text-rose-400' : 'text-white'}>
                                      {m.away_score != null ? m.away_score : '-'}
                                    </span>
                                  </div>
                                  {hasPenalties && (
                                    <span className="text-[10px] text-amber-300 font-sport font-bold mt-1 bg-amber-950/80 px-2 py-0.2 rounded-md border border-amber-500/30">
                                      پنالتی: {m.home_penalties} - {m.away_penalties}
                                    </span>
                                  )}
                                </div>

                                {/* Away */}
                                <div className="flex items-center gap-2.5 w-[42%] justify-end text-left">
                                  <div className="min-w-0 text-right">
                                    <span className={`text-xs sm:text-sm truncate block ${hasAwayTeam ? 'text-white font-black' : 'text-rose-300 font-bold'}`}>
                                      {awayName}
                                    </span>
                                    <span className="text-[10px] text-slate-400 block truncate">
                                      {hasAwayTeam ? `مربی: ${m.away_coach_name || 'ثبت نشده'}` : `اسلات براکت #${m.id}`}
                                    </span>
                                  </div>
                                  <div className={`w-10 h-10 rounded-2xl border p-1.5 shrink-0 flex items-center justify-center shadow-md ${
                                    hasAwayTeam ? 'bg-slate-950 border-slate-700' : 'bg-rose-950/40 border-rose-500/40 text-rose-400'
                                  }`}>
                                    {hasAwayTeam && awayLogo ? (
                                      <img src={awayLogo} alt={awayName} className="w-full h-full object-contain" />
                                    ) : hasAwayTeam ? (
                                      <span className="text-xs font-black text-slate-400">{(awayName || 'T').slice(0, 2)}</span>
                                    ) : (
                                      <Clock size={16} className="text-rose-400" />
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Lineup & Tactic Status */}
                              <div className="flex flex-col gap-1.5 text-[10.5px] py-1.5 px-1 mt-1 border-t border-slate-800/50">
                                <div className="flex items-center justify-between">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setLineupModalDefaultSide('home');
                                      setLineupModalMatch(m);
                                    }}
                                    className="flex items-center gap-1.5 flex-wrap hover:opacity-85 cursor-pointer text-right"
                                    title="مشاهده جزئیات ترکیب میزبان"
                                  >
                                    <span className="text-slate-400">میزبان:</span>
                                    <span className={`font-bold flex items-center gap-0.5 ${m.home_lineup_ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                                      {m.home_lineup_ready ? '✓ ثبت‌شده' : '⏳ پیش‌فرض'}
                                    </span>
                                    {m.home_preset_name && (
                                      <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.2 rounded text-[9px] font-black">
                                        ⚡ {m.home_preset_name}
                                      </span>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setLineupModalDefaultSide('away');
                                      setLineupModalMatch(m);
                                    }}
                                    className="flex items-center gap-1.5 flex-wrap hover:opacity-85 cursor-pointer text-left"
                                    title="مشاهده جزئیات ترکیب میهمان"
                                  >
                                    <span className="text-slate-400">میهمان:</span>
                                    <span className={`font-bold flex items-center gap-0.5 ${m.away_lineup_ready ? 'text-emerald-400' : 'text-amber-400'}`}>
                                      {m.away_lineup_ready ? '✓ ثبت‌شده' : '⏳ پیش‌فرض'}
                                    </span>
                                    {m.away_preset_name && (
                                      <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.2 rounded text-[9px] font-black">
                                        ⚡ {m.away_preset_name}
                                      </span>
                                    )}
                                  </button>
                                </div>

                                {/* Full Lineup Inspection Button & Forfeits */}
                                <div className="pt-1 border-t border-slate-800/40 flex items-center justify-between">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setLineupModalDefaultSide('home');
                                      setLineupModalMatch(m);
                                    }}
                                    className="px-2.5 py-1 rounded-xl bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-bold text-[10.5px] flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                  >
                                    <Eye size={12} />
                                    <span>مشاهده زمین چمن و تاکتیک مربیان</span>
                                  </button>

                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleBattleRoyaleForfeit(m.id, 'HOME');
                                      }}
                                      className="px-2 py-0.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-[9.5px] font-bold transition-all cursor-pointer"
                                      title="ثبت باخت فنی ۳-۰ به نفع میزبان"
                                    >
                                      باخت فنی میهمان
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleBattleRoyaleForfeit(m.id, 'AWAY');
                                      }}
                                      className="px-2 py-0.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-300 text-[9.5px] font-bold transition-all cursor-pointer"
                                      title="ثبت باخت فنی ۳-۰ به نفع میهمان"
                                    >
                                      باخت فنی میزبان
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Action CTA to Referee Room */}
                              {isBothTeamsReady ? (
                                <div
                                  onClick={() => {
                                    setRefereeRoomOrigin({ sub: 'live_admin', tournamentMode: 'battle_royale', brTournamentId: selectedBrTournamentId });
                                    setSelectedLiveMatch(m);
                                    setRefereeDeskTab('live_desk');
                                  }}
                                  className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs cursor-pointer group hover:bg-rose-950/30 p-1 rounded-xl transition-all"
                                >
                                  <span className="text-[11px] text-slate-400">
                                    سرمربیان: {String(m.home_team_name || 'میزبان').split(' ')[0]} vs {String(m.away_team_name || 'میهمان').split(' ')[0]}
                                  </span>
                                  <span className="text-rose-400 group-hover:text-rose-300 font-bold flex items-center gap-1">
                                    <span>ورود به میز داوری و کنترل مسابقه ⚡</span>
                                    <ChevronLeftIcon />
                                  </span>
                                </div>
                              ) : (
                                <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs p-1 rounded-xl bg-slate-950/40">
                                  <span className="text-[11px] text-rose-400 font-bold flex items-center gap-1.5">
                                    <Clock size={12} className="text-rose-400 animate-pulse" />
                                    <span>در انتظار تعیین تیم‌های صعودکننده به این مرحله</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleStartEditMatch(m);
                                    }}
                                    className="px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-300 border border-rose-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all shadow-sm"
                                    title="تنظیم دستی تیم‌های این مسابقه"
                                  >
                                    <Edit2 size={11} />
                                    <span>تنظیم دستی تیم‌ها</span>
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    };

                    return (
                      <div className="space-y-4">
                        {/* Sub-Tab 1: Winners Bracket */}
                        {brSubTab === 'winners' && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                              {(brWbRounds || []).map((r, idx) => {
                                const rKey = r.round_name || r.name || String(r.round_number || idx + 1);
                                const rLabel = r.round_name || r.name || `دور ${r.round_number || idx + 1}`;
                                const isSelected = (selectedBrWbRound || brWbRounds[0]?.round_name || brWbRounds[0]?.name || String(brWbRounds[0]?.round_number || '')) === rKey;
                                const totalCount = (r.matches || []).length;
                                const finishedCount = (r.matches || []).filter((m) => m.status === 'FINISHED').length;
                                const isRoundDone = totalCount > 0 && finishedCount === totalCount;
                                const hasLive = (r.matches || []).some((m) => m.status === 'LIVE');

                                return (
                                  <button
                                    key={rKey}
                                    type="button"
                                    onClick={() => setSelectedBrWbRound(rKey)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
                                      isSelected
                                        ? 'bg-cyan-600 text-white shadow-md shadow-cyan-950/50 scale-[1.02] border border-cyan-400/40'
                                        : 'bg-slate-950/80 text-slate-400 hover:text-slate-200 border border-slate-800'
                                    }`}
                                  >
                                    {hasLive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />}
                                    <span>{rLabel}</span>
                                    <span className="text-[10px] font-sport opacity-75">
                                      ({finishedCount > 0 ? `${finishedCount}/${totalCount}` : totalCount})
                                    </span>
                                    {isRoundDone && <Check size={12} className="text-emerald-400" />}
                                  </button>
                                );
                              })}
                            </div>

                            {loadingBrBracket ? (
                              <div className="glass-panel p-12 text-center rounded-3xl border border-slate-800 space-y-3">
                                <RefreshCw size={28} className="animate-spin text-rose-500 mx-auto" />
                                <p className="text-slate-400 text-xs font-bold">در حال بارگذاری جدول برندگان نبرد رویال...</p>
                              </div>
                            ) : currentBrWbMatches.length === 0 ? (
                              <div className="glass-panel p-10 text-center rounded-3xl border border-slate-800 space-y-2">
                                <Trophy size={30} className="text-slate-600 mx-auto" />
                                <p className="text-slate-400 text-xs font-bold">هیچ مسابقه‌ای در این مرحله از جدول برندگان وجود ندارد.</p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {currentBrWbMatches.map((m) => renderBrMatchCard(m))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Sub-Tab 2: Losers Bracket */}
                        {brSubTab === 'losers' && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                              {(brLbRounds || []).map((r, idx) => {
                                const rKey = r.round_name || r.name || String(r.round_number || idx + 1);
                                const rLabel = r.round_name || r.name || `دور ${r.round_number || idx + 1}`;
                                const isSelected = (selectedBrLbRound || brLbRounds[0]?.round_name || brLbRounds[0]?.name || String(brLbRounds[0]?.round_number || '')) === rKey;
                                const totalCount = (r.matches || []).length;
                                const finishedCount = (r.matches || []).filter((m) => m.status === 'FINISHED').length;
                                const isRoundDone = totalCount > 0 && finishedCount === totalCount;
                                const hasLive = (r.matches || []).some((m) => m.status === 'LIVE');

                                return (
                                  <button
                                    key={rKey}
                                    type="button"
                                    onClick={() => setSelectedBrLbRound(rKey)}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all shrink-0 cursor-pointer flex items-center gap-2 ${
                                      isSelected
                                        ? 'bg-orange-600 text-white shadow-md shadow-orange-950/50 scale-[1.02] border border-orange-400/40'
                                        : 'bg-slate-950/80 text-slate-400 hover:text-slate-200 border border-slate-800'
                                    }`}
                                  >
                                    <Flame size={12} className={isSelected ? 'text-amber-300' : 'text-slate-500'} />
                                    {hasLive && <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />}
                                    <span>{rLabel}</span>
                                    <span className="text-[10px] font-sport opacity-75">
                                      ({finishedCount > 0 ? `${finishedCount}/${totalCount}` : totalCount})
                                    </span>
                                    {isRoundDone && <Check size={12} className="text-emerald-400" />}
                                  </button>
                                );
                              })}
                            </div>

                            {loadingBrBracket ? (
                              <div className="glass-panel p-12 text-center rounded-3xl border border-slate-800 space-y-3">
                                <RefreshCw size={28} className="animate-spin text-rose-500 mx-auto" />
                                <p className="text-slate-400 text-xs font-bold">در حال بارگذاری جدول بازندگان نبرد رویال...</p>
                              </div>
                            ) : currentBrLbMatches.length === 0 ? (
                              <div className="glass-panel p-10 text-center rounded-3xl border border-slate-800 space-y-2">
                                <Flame size={30} className="text-slate-600 mx-auto" />
                                <p className="text-slate-400 text-xs font-bold">هیچ مسابقه‌ای در این مرحله از جدول بازندگان وجود ندارد.</p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {currentBrLbMatches.map((m) => renderBrMatchCard(m))}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Sub-Tab 3: Grand Final */}
                        {brSubTab === 'grand_final' && (
                          <div className="space-y-4">
                            <div className="p-3.5 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-transparent border border-amber-500/30 rounded-2xl flex items-start gap-3">
                              <Crown size={22} className="text-amber-400 shrink-0 mt-0.5" />
                              <div className="text-xs text-amber-200/90 leading-relaxed">
                                <span className="font-bold block text-amber-300 mb-0.5">قانون فینال دابل الیمینیشن (Grand Final & Reset):</span>
                                بازی اول فینال بین قهرمان جدول برندگان و قهرمان جدول بازندگان برگزار می‌شود. در صورت پیروزی قهرمان جدول برندگان، وی مستقیماً قهرمان مسابقات خواهد شد. در صورتی که قهرمان جدول بازندگان پیروز شود، بازی دوم ریست فینال (Bracket Reset) برگزار می‌شود تا قهرمان قطعی تعیین گردد.
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Game 1 */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-xs font-black text-amber-400">
                                  <Trophy size={14} />
                                  <span>فینال اول (Game 1) - قهرمان برندگان vs قهرمان بازندگان</span>
                                </div>
                                {brGfMatches[0] ? (
                                  renderBrMatchCard(brGfMatches[0], (
                                    <span className="text-[9.5px] px-2 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                                      فینال اصلی
                                    </span>
                                  ))
                                ) : (
                                  <div className="glass-panel p-8 text-center rounded-3xl border border-slate-800 text-xs text-slate-400">
                                    در انتظار پایان مراحل حذفی و تعیین قهرمانان دو جدول
                                  </div>
                                )}
                              </div>

                              {/* Game 2 (Reset Match) */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-xs font-black text-rose-400">
                                  <Swords size={14} />
                                  <span>بازی ریست فینال (Game 2 - Bracket Reset)</span>
                                </div>
                                {brGfMatches[1] ? (
                                  renderBrMatchCard(brGfMatches[1], (
                                    <span className={`text-[9.5px] px-2 py-0.2 rounded-full font-bold border ${
                                      brGfMatches[1].status === 'SCHEDULED' || brGfMatches[1].status === 'LIVE'
                                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
                                        : 'bg-slate-900 text-slate-500 border-slate-800'
                                    }`}>
                                      {brGfMatches[1].status === 'SCHEDULED' || brGfMatches[1].status === 'LIVE'
                                        ? '🔥 بازی ریست فعال شد'
                                        : 'مشروط به پیروزی قهرمان بازندگان در بازی اول'}
                                    </span>
                                  ))
                                ) : (
                                  <div className="glass-panel p-8 text-center rounded-3xl border border-slate-800 text-xs text-slate-400">
                                    این مسابقه تنها در صورت پیروزی قهرمان جدول بازندگان در فینال اول برگزار خواهد شد.
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Sub-Tab 4: Schedule */}
                        {brSubTab === 'schedule' && (
                          <div className="space-y-3">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-950/80 p-2.5 rounded-2xl border border-slate-800">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs text-slate-400 font-bold ml-1">فیلتر مسابقات:</span>
                                {[
                                  { id: 'ALL', label: 'همه مسابقات' },
                                  { id: 'LIVE', label: '🔴 در حال برگزاری' },
                                  { id: 'SCHEDULED', label: '⏳ برنامه‌ریزی‌شده' },
                                  { id: 'FINISHED', label: '✓ پایان‌یافته' },
                                ].map((f) => (
                                  <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setMatchFilter(f.id)}
                                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                      matchFilter === f.id
                                        ? 'bg-purple-600 text-white shadow-md shadow-purple-950/50 border border-purple-400/40'
                                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                                    }`}
                                  >
                                    {f.label}
                                  </button>
                                ))}
                              </div>
                              <span className="text-xs text-slate-400 font-sport">
                                نمایش {filteredBrScheduleMatches.length} از {allBrMatchesChronological.length} مسابقه
                              </span>
                            </div>

                            {filteredBrScheduleMatches.length === 0 ? (
                              <div className="glass-panel p-10 text-center rounded-3xl border border-slate-800 text-xs text-slate-400 font-bold">
                                هیچ مسابقه‌ای با فیلتر انتخاب شده یافت نشد.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {filteredBrScheduleMatches.map((m) => renderBrMatchCard(m))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          ) : (
            /* --- ACTIVE 4-TAB REFEREE MATCH MANAGEMENT DESK (R5) --- */
            <div className="space-y-4">
              {/* REAL-TIME TACTICAL ATTITUDE LEVEL ALERT BANNER */}
              <AnimatePresence>
                {attitudeAlertBanner && (
                  <motion.div
                    initial={{ opacity: 0, y: -15, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -15, scale: 0.98 }}
                    className={`p-4 rounded-3xl border shadow-2xl flex items-center justify-between gap-3 text-white transition-all ${
                      attitudeAlertBanner.level === 2
                        ? 'bg-gradient-to-r from-rose-950 via-red-900 to-rose-950 border-rose-400 shadow-[0_0_30px_rgba(244,63,94,0.5)] animate-pulse'
                        : attitudeAlertBanner.level === 1
                        ? 'bg-gradient-to-r from-amber-950 via-yellow-900 to-amber-950 border-amber-400 shadow-[0_0_25px_rgba(245,158,11,0.4)]'
                        : attitudeAlertBanner.level === -1
                        ? 'bg-gradient-to-r from-blue-950 via-sky-900 to-blue-950 border-blue-400 shadow-[0_0_25px_rgba(59,130,246,0.4)]'
                        : 'bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-950 border-emerald-400 shadow-[0_0_25px_rgba(16,185,129,0.35)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-center text-xl shrink-0 shadow-inner">
                        {attitudeAlertBanner.level === 2 ? '⚔️' : attitudeAlertBanner.level === 1 ? '⚡' : attitudeAlertBanner.level === -1 ? '🛡️' : '⚖️'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-black text-sm sm:text-base">
                            اعلام فوری تغییر فاز بازی ({attitudeAlertBanner.sideLabel}): {attitudeAlertBanner.teamName}
                          </span>
                          <span className="text-[10px] font-sport font-black px-2.5 py-0.5 rounded-full bg-black/60 border border-white/30">
                            LEVEL {attitudeAlertBanner.level > 0 ? `+${attitudeAlertBanner.level}` : attitudeAlertBanner.level}
                          </span>
                        </div>
                        <p className="text-xs text-white/90 font-bold mt-0.5">
                          {attitudeAlertBanner.level === 2
                            ? '🚨 توجه داور: تیم به حالت «تمام‌تهاجمی (+2)» رفت! یکی از مدافعان میانی (CB) در این فاز به عنوان مهاجم در حملات حضور خواهد داشت.'
                            : attitudeAlertBanner.level === 1
                            ? '⚡ توجه داور: تیم به فاز «هجومی (+1)» رفت؛ پرس سنگین‌تر و هجوم گسترده‌تر در زمین حریف.'
                            : attitudeAlertBanner.level === -1
                            ? '🛡️ توجه داور: تیم به فاز «دفاعی (-1)» رفت؛ عقب‌نشینی خطوط و متراکم کردن محوطه دفاعی.'
                            : '⚖️ توجه داور: تیم به فاز «متعادل و عادی (0)» بازگشت.'}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => setAttitudeAlertBanner(null)}
                      className="p-2 rounded-xl bg-black/30 hover:bg-black/50 text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                      <X size={16} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Selected Match Master Header */}
              <div className="glass-panel p-4 rounded-3xl border border-cyan-500/50 bg-gradient-to-r from-slate-950 via-slate-900 to-purple-950/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleExitRefereeRoom}
                    className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-2xl border border-slate-700 transition-colors cursor-pointer"
                    title="بازگشت به لیست مسابقات"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded-lg border border-cyan-500/30 font-sport">
                        {selectedLiveMatch.round_name || 'هفته اول'} • بازی #{selectedLiveMatch.id}
                      </span>
                      <span className="text-xs text-slate-400">اتاق داوری و نظارت ارشد</span>
                      {isMatchFinished && (
                        <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-md border border-emerald-500/30">
                          ✓ پایان یافته
                        </span>
                      )}
                    </div>
                    <h3 className="font-black text-white text-base sm:text-lg mt-1 flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span>{selectedLiveMatch.home_team_name || selectedLiveMatch.home}</span>
                        {/* Home Attitude Level Live Badge */}
                        {(() => {
                          const lvl = selectedLiveMatch.home_attitude_level ?? 0;
                          return (
                            <span
                              className={`text-[10.5px] font-black px-2 py-0.5 rounded-lg border flex items-center gap-1 transition-all ${
                                lvl === 2
                                  ? 'bg-rose-950 border-rose-500 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.4)] animate-pulse'
                                  : lvl === 1
                                  ? 'bg-amber-950 border-amber-500 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.3)]'
                                  : lvl === -1
                                  ? 'bg-blue-950 border-blue-500 text-blue-300 shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                                  : 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                              }`}
                              title={`فاز بازی میزبان: ${lvl === 2 ? 'تمام‌تهاجمی (+2 - مدافع وسط جلو)' : lvl === 1 ? 'هجومی (+1)' : lvl === -1 ? 'دفاعی (-1)' : 'متعادل (0)'}`}
                            >
                              <span>{lvl === 2 ? '⚔️ تمام‌تهاجمی (+2)' : lvl === 1 ? '⚡ هجومی (+1)' : lvl === -1 ? '🛡️ دفاعی (-1)' : '⚖️ متعادل'}</span>
                            </span>
                          );
                        })()}
                      </div>

                      <span className="text-[#00ff87] font-sport font-black px-2 py-0.5 bg-slate-950 rounded-lg border border-slate-800">
                        {selectedLiveMatch.home_score ?? 0} - {selectedLiveMatch.away_score ?? 0}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span>{selectedLiveMatch.away_team_name || selectedLiveMatch.away}</span>
                        {/* Away Attitude Level Live Badge */}
                        {(() => {
                          const lvl = selectedLiveMatch.away_attitude_level ?? 0;
                          return (
                            <span
                              className={`text-[10.5px] font-black px-2 py-0.5 rounded-lg border flex items-center gap-1 transition-all ${
                                lvl === 2
                                  ? 'bg-rose-950 border-rose-500 text-rose-300 shadow-[0_0_10px_rgba(244,63,94,0.4)] animate-pulse'
                                  : lvl === 1
                                  ? 'bg-amber-950 border-amber-500 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.3)]'
                                  : lvl === -1
                                  ? 'bg-blue-950 border-blue-500 text-blue-300 shadow-[0_0_8px_rgba(59,130,246,0.3)]'
                                  : 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                              }`}
                              title={`فاز بازی میهمان: ${lvl === 2 ? 'تمام‌تهاجمی (+2 - مدافع وسط جلو)' : lvl === 1 ? 'هجومی (+1)' : lvl === -1 ? 'دفاعی (-1)' : 'متعادل (0)'}`}
                            >
                              <span>{lvl === 2 ? '⚔️ تمام‌تهاجمی (+2)' : lvl === 1 ? '⚡ هجومی (+1)' : lvl === -1 ? '🛡️ دفاعی (-1)' : '⚖️ متعادل'}</span>
                            </span>
                          );
                        })()}
                      </div>
                    </h3>
                  </div>
                </div>

                {/* Post-Match Card Toggle for Finished Match */}
                {isMatchFinished && (
                  <button
                    onClick={() => setShowPostMatchCardView(!showPostMatchCardView)}
                    className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-lg ${
                      showPostMatchCardView
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-emerald-400'
                        : 'bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-emerald-500/40'
                    }`}
                  >
                    <Trophy size={14} />
                    <span>{showPostMatchCardView ? 'مشاهده تب‌های مدیریت داوری' : 'مشاهده کارت مقایسه‌ای پس از بازی'}</span>
                  </button>
                )}

                {/* Coach Lineup Submission Indicators for this Match */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-800/80">
                  {/* Home Team Lineup Status */}
                  {(() => {
                    const homePreset = teamGameplanData.home?.gameplan?.preset_name || selectedLiveMatch.home_preset_name;
                    const homeHasCustom = teamGameplanData.home?.gameplan?.has_custom_player_edits || selectedLiveMatch.home_has_custom_player_edits;
                    const isSubmitted = Boolean(teamGameplanData.home?.gameplan?.is_submitted ?? selectedLiveMatch?.home_lineup_ready);

                    return (
                      <div className={`p-3 rounded-2xl border flex flex-col gap-2 text-xs transition-all ${
                        isSubmitted
                          ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                          : 'bg-amber-950/60 border-amber-500/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                      }`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-xl bg-white p-0.5 shrink-0 flex items-center justify-center shadow-sm">
                              {getTeamLogoUrl(selectedLiveMatch.home_team_logo || selectedLiveMatch.home_team_name || selectedLiveMatch.home) ? (
                                <img src={getTeamLogoUrl(selectedLiveMatch.home_team_logo || selectedLiveMatch.home_team_name || selectedLiveMatch.home)} alt="Home" className="w-full h-full object-contain" />
                              ) : <Shield size={14} className="text-slate-800" />}
                            </div>
                            <div className="truncate">
                              <span className="font-black text-white block truncate">{selectedLiveMatch.home_team_name || selectedLiveMatch.home} (میزبان)</span>
                              <span className="text-[10px] text-slate-400">سرمربی: {selectedLiveMatch.home_coach_name || 'ثبت نشده'}</span>
                            </div>
                          </div>
                          <span className={`text-[11px] font-black px-2.5 py-1 rounded-xl border shrink-0 flex items-center gap-1 font-sport ${
                            isSubmitted
                              ? 'bg-emerald-900/90 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                              : 'bg-amber-900/90 border-amber-400 text-amber-200'
                          }`}>
                            {isSubmitted ? (
                              <>
                                <CheckCircle size={13} className="text-[#00ff87]" />
                                <span>ترکیب اختصاصی ارسال شده ✓</span>
                              </>
                            ) : (
                              <>
                                <Clock size={13} className="text-amber-300" />
                                <span>ترکیب پایه و دائمی مربی (پیش‌فرض)</span>
                              </>
                            )}
                          </span>
                        </div>

                        {/* Explicit Simple Preset Callout */}
                        {homePreset && (
                          <div className="pt-2 border-t border-emerald-500/30 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-lg shadow-sm flex items-center gap-1">
                                <span>⚡ تاکتیک ساده:</span>
                                <span>{homePreset}</span>
                              </span>
                              <span className="text-[10px] text-amber-200 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-500/30">
                                {homeHasCustom ? 'جابجایی دستی' : 'چیدمان خودکار هوشمند'}
                              </span>
                            </div>
                            <span className="text-[10px] font-sport text-slate-300 font-bold">
                              {teamGameplanData.home.formation || selectedLiveMatch.home_formation || '4-3-3'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Away Team Lineup Status */}
                  {(() => {
                    const awayPreset = teamGameplanData.away?.gameplan?.preset_name || selectedLiveMatch.away_preset_name;
                    const awayHasCustom = teamGameplanData.away?.gameplan?.has_custom_player_edits || selectedLiveMatch.away_has_custom_player_edits;
                    const isSubmitted = Boolean(teamGameplanData.away?.gameplan?.is_submitted ?? selectedLiveMatch?.away_lineup_ready);

                    return (
                      <div className={`p-3 rounded-2xl border flex flex-col gap-2 text-xs transition-all ${
                        isSubmitted
                          ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                          : 'bg-amber-950/60 border-amber-500/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
                      }`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-xl bg-white p-0.5 shrink-0 flex items-center justify-center shadow-sm">
                              {getTeamLogoUrl(selectedLiveMatch.away_team_logo || selectedLiveMatch.away_team_name || selectedLiveMatch.away) ? (
                                <img src={getTeamLogoUrl(selectedLiveMatch.away_team_logo || selectedLiveMatch.away_team_name || selectedLiveMatch.away)} alt="Away" className="w-full h-full object-contain" />
                              ) : <Shield size={14} className="text-slate-800" />}
                            </div>
                            <div className="truncate">
                              <span className="font-black text-white block truncate">{selectedLiveMatch.away_team_name || selectedLiveMatch.away} (میهمان)</span>
                              <span className="text-[10px] text-slate-400">سرمربی: {selectedLiveMatch.away_coach_name || 'ثبت نشده'}</span>
                            </div>
                          </div>
                          <span className={`text-[11px] font-black px-2.5 py-1 rounded-xl border shrink-0 flex items-center gap-1 font-sport ${
                            isSubmitted
                              ? 'bg-emerald-900/90 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.3)]'
                              : 'bg-amber-900/90 border-amber-400 text-amber-200'
                          }`}>
                            {isSubmitted ? (
                              <>
                                <CheckCircle size={13} className="text-[#00ff87]" />
                                <span>ترکیب اختصاصی ارسال شده ✓</span>
                              </>
                            ) : (
                              <>
                                <Clock size={13} className="text-amber-300" />
                                <span>ترکیب پایه و دائمی مربی (پیش‌فرض)</span>
                              </>
                            )}
                          </span>
                        </div>

                        {/* Explicit Simple Preset Callout */}
                        {awayPreset && (
                          <div className="pt-2 border-t border-emerald-500/30 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-lg shadow-sm flex items-center gap-1">
                                <span>⚡ تاکتیک ساده:</span>
                                <span>{awayPreset}</span>
                              </span>
                              <span className="text-[10px] text-amber-200 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-500/30">
                                {awayHasCustom ? 'جابجایی دستی' : 'چیدمان خودکار هوشمند'}
                              </span>
                            </div>
                            <span className="text-[10px] font-sport text-slate-300 font-bold">
                              {teamGameplanData.away.formation || selectedLiveMatch.away_formation || '4-3-3'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>


              {/* POST MATCH COMPARISON CARD (If toggled or directly visible for finished matches) */}
              {showPostMatchCardView && (
                <PostMatchComparisonCard
                  match={selectedLiveMatch}
                  teamStats={deskTeamStats}
                  playerStats={liveMatchDetails?.match?.player_stats || []}
                  homeRoster={deskRatingsHome}
                  awayRoster={deskRatingsAway}
                  onClose={() => setShowPostMatchCardView(false)}
                />
              )}

              {/* 4-TAB REFEREE DESK NAVIGATION BAR */}
              {!showPostMatchCardView && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
                  {REFEREE_DESK_TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = refereeDeskTab === tab.id;
                    const hasPending = tab.id === 'in_game_changes' && totalPendingChanges > 0;

                    return (
                      <button
                        key={tab.id}
                        onClick={() => setRefereeDeskTab(tab.id)}
                        className={`p-2.5 sm:p-3 rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center justify-center gap-1.5 sm:gap-2 relative cursor-pointer text-center ${
                          isActive
                            ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-950/50 border border-cyan-400/50 scale-[1.02]'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                        }`}
                      >
                        <Icon size={15} className={`shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{tab.label}</span>
                        {hasPending && (
                          <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-rose-500 text-white text-[9px] sm:text-[10px] font-sport flex items-center justify-center animate-bounce shadow-md shrink-0">
                            {totalPendingChanges}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* TAB 1: LIVE DESK & EVENTS (کنترل زنده و رویدادهای بازی)          */}
              {/* ------------------------------------------------------------- */}
              {!showPostMatchCardView && refereeDeskTab === 'live_desk' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                  {/* AUTHORITATIVE REFEREE MATCH PERIOD CONTROLLER */}
                  <div className="glass-panel p-4 sm:p-5 rounded-3xl border border-rose-500/50 bg-gradient-to-r from-rose-950/80 via-slate-900 to-purple-950/80 shadow-2xl space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <Radio size={20} className="text-rose-400 animate-pulse shrink-0" />
                        <div>
                          <h4 className="font-black text-white text-sm sm:text-base">پنل رسمی داوری و هدایت زمان بازی</h4>
                          <p className="text-[11px] text-slate-300 font-sport">
                            وضعیت رسمی سرور: <strong className="text-cyan-300">{halfStatus === 'NOT_STARTED' ? 'شروع نشده (SCHEDULED)' : halfStatus}</strong>
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Referee Master Buttons (Darkened/Disabled when already executed) */}
                    <div className={`grid gap-2 sm:gap-2.5 ${selectedLiveMatch.is_knockout ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
                      {/* Button 1: Start 1st Half */}
                      <button
                        onClick={() => handleRefereeControlAction('START_MATCH', { minute: 1 })}
                        disabled={is1stHalfStarted}
                        className={`p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] transition-all flex items-center justify-center gap-1.5 shadow-lg ${
                          is1stHalfStarted
                            ? 'bg-slate-900 border border-slate-800 text-slate-500 opacity-50 cursor-not-allowed'
                            : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white cursor-pointer active:scale-95 animate-pulse'
                        }`}
                      >
                        <Play size={16} />
                        <span>{is1stHalfStarted ? '✓ نیمه اول آغاز شد (انجام‌شده)' : 'سوت آغاز نیمه اول (1st Half)'}</span>
                      </button>

                      {/* Button 2: Half Time Break (30s) */}
                      <button
                        onClick={() => handleRefereeControlAction('TRIGGER_HALF_TIME')}
                        disabled={halfStatus !== '1ST_HALF' || !isMatchLive}
                        className={`p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] transition-all flex items-center justify-center gap-1.5 shadow-lg ${
                          isHalfTimeReached
                            ? 'bg-slate-900 border border-slate-800 text-amber-500/60 opacity-50 cursor-not-allowed'
                            : halfStatus === '1ST_HALF' && isMatchLive
                            ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 text-slate-950 cursor-pointer active:scale-95 animate-pulse'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 opacity-40 cursor-not-allowed'
                        }`}
                      >
                        <Pause size={16} />
                        <span>{isHalfTimeReached ? '✓ استراحت بین دو نیمه (انجام‌شده)' : 'پایان نیمه اول (استراحت ۳۰s)'}</span>
                      </button>

                      {/* Button 3: Start 2nd Half */}
                      <button
                        onClick={() => handleRefereeControlAction('START_SECOND_HALF', { minute: 46 })}
                        disabled={halfStatus !== 'HALF_TIME'}
                        className={`p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] transition-all flex items-center justify-center gap-1.5 shadow-lg ${
                          is2ndHalfStarted
                            ? 'bg-slate-900 border border-slate-800 text-cyan-500/60 opacity-50 cursor-not-allowed'
                            : halfStatus === 'HALF_TIME'
                            ? 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 text-white cursor-pointer active:scale-95 animate-pulse'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 opacity-40 cursor-not-allowed'
                        }`}
                      >
                        <Play size={16} />
                        <span>{is2ndHalfStarted ? '✓ نیمه دوم آغاز شد (انجام‌شده)' : 'آغاز نیمه دوم (2nd Half)'}</span>
                      </button>

                      {selectedLiveMatch.is_knockout && (
                        <>
                          {/* Extra Time */}
                          <button
                            onClick={() => {
                              handleRefereeControlAction('START_EXTRA_TIME', { minute: 91 });
                              setShowPenaltyModal(true);
                            }}
                            disabled={halfStatus !== '2ND_HALF' && halfStatus !== 'EXTRA_TIME'}
                            className={`p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] transition-all flex items-center justify-center gap-1.5 shadow-lg ${
                              halfStatus === 'EXTRA_TIME'
                                ? 'bg-slate-900 border border-slate-800 text-indigo-400 opacity-80'
                                : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 text-white cursor-pointer active:scale-95'
                            }`}
                          >
                            <Clock size={16} />
                            <span>وقت اضافه (Extra Time)</span>
                          </button>

                          {/* Penalties */}
                          <button
                            onClick={() => {
                              handleRefereeControlAction('START_PENALTIES');
                              setShowPenaltyModal(true);
                            }}
                            disabled={halfStatus !== 'EXTRA_TIME' && halfStatus !== '2ND_HALF' && halfStatus !== 'PENALTIES'}
                            className={`p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] transition-all flex items-center justify-center gap-1.5 shadow-lg ${
                              halfStatus === 'PENALTIES'
                                ? 'bg-slate-900 border border-slate-800 text-orange-400 opacity-80'
                                : 'bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 text-white cursor-pointer active:scale-95'
                            }`}
                          >
                            <Trophy size={16} />
                            <span>ضربات پنالتی (Penalties)</span>
                          </button>

                          {/* Dedicated Live Penalty Popup Button */}
                          <button
                            type="button"
                            onClick={() => setShowPenaltyModal(true)}
                            className="p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-400 text-slate-950 transition-all flex items-center justify-center gap-1.5 shadow-lg border border-amber-300 cursor-pointer active:scale-95"
                            title="باز کردن پنجره ثبت هوشمند ضربات پنالتی"
                          >
                            <Trophy size={16} className="text-slate-950 animate-bounce" />
                            <span>🎯 پنجره ضربات پنالتی (زنده)</span>
                          </button>
                        </>
                      )}

                      {/* Button 4: Conclude Full Time */}
                      <button
                        onClick={() => handleRefereeControlAction('CONCLUDE_FULL_TIME')}
                        disabled={!['2ND_HALF', 'EXTRA_TIME', 'PENALTIES'].includes(halfStatus) || isMatchFinished}
                        className={`p-2.5 sm:p-3 rounded-2xl font-black text-[11px] sm:text-xs min-h-[44px] transition-all flex items-center justify-center gap-1.5 shadow-lg ${
                          isMatchConcluded
                            ? 'bg-slate-900 border border-slate-800 text-slate-500 opacity-50 cursor-not-allowed'
                            : ['2ND_HALF', 'EXTRA_TIME', 'PENALTIES'].includes(halfStatus)
                            ? 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 text-white cursor-pointer active:scale-95 animate-pulse'
                            : 'bg-slate-900 border border-slate-800 text-slate-500 opacity-40 cursor-not-allowed'
                        }`}
                      >
                        <Square size={16} />
                        <span>{isMatchConcluded ? '✓ مسابقه پایان یافت (Full Time)' : 'سوت پایان کامل بازی (FT)'}</span>
                      </button>
                    </div>
                  </div>

                  {/* TACTICAL GAMEPLAN & ON-PITCH EVENT REGISTRATION PITCH */}
                  <div className="glass-panel p-5 rounded-3xl border border-purple-500/40 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
                          <Sliders size={18} className="text-purple-400" />
                          <span>زمین چمن مسابقه و ثبت زنده رویدادها (تیم: {activeTeamName})</span>
                        </h4>
                        <p className="text-[11px] text-cyan-300 mt-0.5 flex items-center gap-1.5">
                          <span>⚡</span>
                          <span>برای ثبت سریع رویدادها (گل، کارت، پاس‌گل، مصدومیت)، مستقیماً روی هر بازیکن در زمین کلیک کنید.</span>
                        </p>
                      </div>

                      {/* Home / Away Team Toggle with Lineup Status and Manual Sync Button */}
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={handleManualSyncLineup}
                          disabled={isSyncingLineup}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 font-bold border border-slate-700 transition-all flex items-center gap-1.5 text-xs cursor-pointer shadow-sm disabled:opacity-50"
                          title="دریافت مجدد آخرین ترکیب و تاکتیک ارسالی مربیان از سرور"
                        >
                          <RefreshCw size={13} className={isSyncingLineup ? 'animate-spin text-cyan-400' : ''} />
                          <span>همگام‌سازی ترکیب با سرور</span>
                        </button>
                        <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs">
                          <button
                            onClick={() => setSelectedLiveTeamSwitch('home')}
                            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                              selectedLiveTeamSwitch === 'home'
                                ? 'bg-cyan-600 text-white shadow-md'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>{selectedLiveMatch.home_team_name || selectedLiveMatch.home} (میزبان)</span>
                            <span className={`w-2 h-2 rounded-full ${
                              Boolean(teamGameplanData.home?.gameplan?.is_submitted ?? selectedLiveMatch?.home_lineup_ready)
                                ? 'bg-[#00ff87] shadow-[0_0_8px_#00ff87]'
                                : 'bg-amber-400'
                            }`} title={Boolean(teamGameplanData.home?.gameplan?.is_submitted ?? selectedLiveMatch?.home_lineup_ready) ? 'ترکیب اختصاصی ارسال شده' : 'ترکیب پیش‌فرض'}></span>
                          </button>
                          <button
                            onClick={() => setSelectedLiveTeamSwitch('away')}
                            className={`px-3.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                              selectedLiveTeamSwitch === 'away'
                                ? 'bg-rose-600 text-white shadow-md'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>{selectedLiveMatch.away_team_name || selectedLiveMatch.away} (میهمان)</span>
                            <span className={`w-2 h-2 rounded-full ${
                              Boolean(teamGameplanData.away?.gameplan?.is_submitted ?? selectedLiveMatch?.away_lineup_ready)
                                ? 'bg-[#00ff87] shadow-[0_0_8px_#00ff87]'
                                : 'bg-amber-400'
                            }`} title={Boolean(teamGameplanData.away?.gameplan?.is_submitted ?? selectedLiveMatch?.away_lineup_ready) ? 'ترکیب اختصاصی ارسال شده' : 'ترکیب پیش‌فرض'}></span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Lineup Origin Banner & Simple Preset Indicator */}
                    {(() => {
                      const activeGp = selectedLiveTeamSwitch === 'home' ? teamGameplanData.home.gameplan : teamGameplanData.away.gameplan;
                      const activePreset = activeGp?.preset_name || (selectedLiveTeamSwitch === 'home' ? selectedLiveMatch.home_preset_name : selectedLiveMatch.away_preset_name);
                      const activeCustom = activeGp?.has_custom_player_edits || (selectedLiveTeamSwitch === 'home' ? selectedLiveMatch.home_has_custom_player_edits : selectedLiveMatch.away_has_custom_player_edits);
                      const isSubmitted = selectedLiveTeamSwitch === 'home' 
                        ? Boolean(teamGameplanData.home?.gameplan?.is_submitted ?? selectedLiveMatch?.home_lineup_ready)
                        : Boolean(teamGameplanData.away?.gameplan?.is_submitted ?? selectedLiveMatch?.away_lineup_ready);

                      if (activePreset) {
                        return (
                          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/40 border-2 border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.2)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 border border-amber-400 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg shrink-0">
                                ⚡
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-white text-sm">
                                    تاکتیک ساده انتخابی مربی {activeTeamName}:
                                  </span>
                                  <span className="px-3 py-0.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs shadow-md">
                                    {activePreset}
                                  </span>
                                  <span className="text-[10.5px] bg-amber-500/20 text-amber-200 px-2 py-0.5 rounded-lg border border-amber-500/40 font-bold">
                                    {activeCustom ? 'با چیدمان و جابجایی دستی بازیکنان' : 'با چیدمان خودکار هوشمند'}
                                  </span>
                                </div>
                                <p className="text-[11.5px] text-slate-300 mt-1 leading-relaxed">
                                  {isSubmitted
                                    ? `سرمربی این تیم برای مسابقه جاری، سبک تاکتیکی آماده «${activePreset}» را برگزیده و ترکیب اختصاصی را ثبت نموده است.`
                                    : `سرمربی این تیم سبک تاکتیکی «${activePreset}» را به عنوان ترکیب دائمی و پایه خود برگزیده است (ترکیب اختصاصی هنوز برای این مسابقه ارسال نشده است).`
                                  }
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-sport font-black px-3.5 py-1.5 rounded-xl bg-slate-950 border border-amber-500/50 text-amber-300 shrink-0 shadow-inner">
                              سیستم: {activeSideData.formation}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                          isSubmitted
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                            : 'bg-amber-950/50 border-amber-500/40 text-amber-300'
                        }`}>
                          <div className="flex items-center gap-2">
                            {isSubmitted ? (
                              <>
                                <CheckCircle size={15} className="text-[#00ff87] shrink-0" />
                                <span>
                                  این چیدمان و تاکتیک‌ها به صورت <strong>اختصاصی توسط سرمربی {activeTeamName}</strong> برای این مسابقه در اتاق داوری ثبت و تایید گردیده است (تاکتیک دستی پیشرفته).
                                </span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                                <span>
                                  سرمربی {activeTeamName} هنوز ترکیب اختصاصی برای این مسابقه ارسال نکرده است (ترکیب پایه و دائمی باشگاه در حال نمایش است).
                                </span>
                              </>
                            )}
                          </div>
                          <span className="text-[10px] font-sport px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-slate-300 shrink-0">
                            {activeSideData.formation}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Interactive Tactical Pitch */}
                    <div className="bg-slate-950 p-2 rounded-3xl border-2 border-slate-800 shadow-2xl relative">
                      <ErrorBoundary>
                        <EFootballGamePlan
                          key={`admin-pitch-${selectedLiveMatch?.id || 'live'}-${selectedLiveTeamSwitch}-${(activeSideData?.starters || []).map((p) => p?.id || '').join('-')}-${activeSideData?.formation || '4-3-3'}`}
                          teamName={activeTeamName}
                          readOnly={false}
                          isAdminMode={true}
                          formation={activeSideData.formation}
                          initialStartingXi={activeSideData.starters}
                          initialSubstitutes={activeSideData.subs}
                          initialReserves={activeSideData.reserves}
                          matchState={halfStatus || currentMatchStatus}
                          currentMinute={eventMinute}
                          onPushLiveEvent={handleOnPushPitchEvent}
                          onLineupChange={handleAdminPitchLineupChange}
                          hideReserves={false}
                        />
                      </ErrorBoundary>
                    </div>

                    {/* 14 Tactical Parameters Inspector */}
                    <div className="glass-panel p-3 sm:p-4 rounded-2xl border border-slate-800 space-y-3 mt-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 border-b border-slate-800 pb-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Sliders size={16} className="text-purple-400" />
                          <h5 className="font-bold text-white text-xs sm:text-sm flex items-center gap-2 flex-wrap">
                            <span>تنظیمات تاکتیکی سرمربی {activeTeamName}</span>
                            {(() => {
                              const activeGp = selectedLiveTeamSwitch === 'home' ? teamGameplanData.home.gameplan : teamGameplanData.away.gameplan;
                              const activePreset = activeGp?.preset_name || (selectedLiveTeamSwitch === 'home' ? selectedLiveMatch.home_preset_name : selectedLiveMatch.away_preset_name);
                              if (!activePreset) return null;
                              return (
                                <span className="text-[10px] bg-amber-400 text-slate-950 font-black px-2 py-0.5 rounded-lg shadow-sm">
                                  ⚡ سبک ساده: {activePreset}
                                </span>
                              );
                            })()}
                          </h5>
                        </div>
                        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] w-full sm:w-auto justify-center">
                          <button
                            onClick={() => setAdminTacticTab('attack')}
                            className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-bold transition-all cursor-pointer text-center ${
                              adminTacticTab === 'attack' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            ⚔️ حمله
                          </button>
                          <button
                            onClick={() => setAdminTacticTab('defense')}
                            className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-bold transition-all cursor-pointer text-center ${
                              adminTacticTab === 'defense' ? 'bg-cyan-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            🛡️ دفاع
                          </button>
                          <button
                            onClick={() => setAdminTacticTab('advanced')}
                            className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-bold transition-all cursor-pointer text-center ${
                              adminTacticTab === 'advanced' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            ⚙️ پیشرفته
                          </button>
                        </div>
                      </div>

                      {/* TAB 1: ATTACK TACTICS */}
                      {adminTacticTab === 'attack' && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۱. سبک حمله:</span>
                              <strong className="text-rose-300 block">{activeTactics.attacking_style || 'بازی مالکانه'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.attacking_style || 'بازی مالکانه']}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۲. بازیسازی (Build Up):</span>
                              <strong className="text-amber-300 block">{activeTactics.build_up || 'پاس کوتاه'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.build_up || 'پاس کوتاه']}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۳. منطقه حمله:</span>
                              <strong className="text-emerald-300 block">{activeTactics.attacking_area || 'مرکز'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.attacking_area || 'مرکز']}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۴. جای‌گیری (Positioning):</span>
                              <strong className="text-cyan-300 block">{activeTactics.positioning || 'شناور'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.positioning || 'شناور']}</span>
                            </div>
                          </div>

                          <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                            <div>
                              <span className="text-[10px] text-slate-400 font-bold block">۵. محدوده پشتیبانی (Support Range):</span>
                              <span className="text-[10px] text-slate-500">تنظیم فاصله بازیکنان پشتیبان از حامل توپ</span>
                            </div>
                            <div className="flex items-center gap-2 font-sport w-full sm:w-auto justify-between sm:justify-end">
                              <div className="w-full sm:w-32 bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-700">
                                <div className="bg-rose-500 h-full rounded-full" style={{ width: `${((activeTactics.support_range || 5) / 10) * 100}%` }}></div>
                              </div>
                              <span className="text-sm font-black text-rose-400 px-2 py-0.5 bg-rose-950/80 rounded-lg border border-rose-500/30 shrink-0">
                                {activeTactics.support_range || 5} / ۱۰
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 2: DEFENSE TACTICS */}
                      {adminTacticTab === 'defense' && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۱. سبک‌های دفاعی:</span>
                              <strong className="text-cyan-300 block">{activeTactics.defensive_style || 'فشار خط مقدم'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.defensive_style || 'فشار خط مقدم']}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۲. ناحیه مهار (Containment Area):</span>
                              <strong className="text-purple-300 block">{activeTactics.containment_area || 'میانه'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.containment_area || 'میانه']}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                              <span className="text-[10px] text-slate-400 block font-bold">۳. شدت پرس (Pressing):</span>
                              <strong className="text-teal-300 block">{activeTactics.pressing || 'تهاجمی'}</strong>
                              <span className="text-[10px] text-slate-500 block leading-tight">{TACTICAL_GUIDES[activeTactics.pressing || 'تهاجمی'] || TACTICAL_GUIDES['تهاجمی']}</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div>
                                <span className="text-[10px] text-slate-400 font-bold block">۴. خط دفاعی (Defensive Line):</span>
                                <span className="text-[10px] text-slate-500">عمق استقرار خط دفاع</span>
                              </div>
                              <div className="flex items-center gap-2 font-sport w-full sm:w-auto justify-between sm:justify-end">
                                <div className="w-full sm:w-24 bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-700">
                                  <div className="bg-cyan-500 h-full rounded-full" style={{ width: `${((activeTactics.defensive_line || 5) / 10) * 100}%` }}></div>
                                </div>
                                <span className="text-sm font-black text-cyan-400 px-2 py-0.5 bg-cyan-950/80 rounded-lg border border-cyan-500/30 shrink-0">
                                  {activeTactics.defensive_line || 5} / ۱۰
                                </span>
                              </div>
                            </div>

                            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div>
                                <span className="text-[10px] text-slate-400 font-bold block">۵. فشردگی و تراکم (Compactness):</span>
                                <span className="text-[10px] text-slate-500">فاصله بین خطوط تیم</span>
                              </div>
                              <div className="flex items-center gap-2 font-sport w-full sm:w-auto justify-between sm:justify-end">
                                <div className="w-full sm:w-24 bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-700">
                                  <div className="bg-purple-500 h-full rounded-full" style={{ width: `${((activeTactics.compactness || 5) / 10) * 100}%` }}></div>
                                </div>
                                <span className="text-sm font-black text-purple-400 px-2 py-0.5 bg-purple-950/80 rounded-lg border border-purple-500/30 shrink-0">
                                  {activeTactics.compactness || 5} / ۱۰
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: ADVANCED TACTICS */}
                      {adminTacticTab === 'advanced' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-rose-500/30 space-y-1">
                            <span className="text-[10px] text-rose-300 block font-bold">۱. تاکتیک هجومی ۱:</span>
                            <strong className="text-white block">{activeTactics.adv_offense_1 || 'تیکی تاکا'}</strong>
                            <span className="text-[10px] text-slate-400 block leading-tight">{TACTICAL_GUIDES[activeTactics.adv_offense_1 || 'تیکی تاکا']}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-amber-500/30 space-y-1">
                            <span className="text-[10px] text-amber-300 block font-bold">۲. تاکتیک هجومی ۲:</span>
                            <strong className="text-white block">{activeTactics.adv_offense_2 || 'دفاع کنار‌های تهاجمی'}</strong>
                            <span className="text-[10px] text-slate-400 block leading-tight">{TACTICAL_GUIDES[activeTactics.adv_offense_2 || 'دفاع کنار‌های تهاجمی']}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-1">
                            <span className="text-[10px] text-cyan-300 block font-bold">۳. تاکتیک دفاعی ۱:</span>
                            <strong className="text-white block">{activeTactics.adv_defense_1 || 'شلوغی در محوطه جریمه'}</strong>
                            <span className="text-[10px] text-slate-400 block leading-tight">{TACTICAL_GUIDES[activeTactics.adv_defense_1 || 'شلوغی در محوطه جریمه']}</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 space-y-1">
                            <span className="text-[10px] text-emerald-300 block font-bold">۴. تاکتیک دفاعی ۲:</span>
                            <strong className="text-white block">{activeTactics.adv_defense_2 || 'فشار'}</strong>
                            <span className="text-[10px] text-slate-400 block leading-tight">{TACTICAL_GUIDES[activeTactics.adv_defense_2 || 'فشار']}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Live Events Timeline & Undo */}
                  {liveMatchDetails?.events && liveMatchDetails.events.length > 0 && (
                    <div className="glass-panel p-4 rounded-3xl border border-slate-800 space-y-2.5">
                      <h4 className="font-bold text-white text-xs flex items-center justify-between border-b border-slate-800 pb-2">
                        <span>جریان وقایع زنده بازی (Match Timeline)</span>
                        <span className="text-[10px] text-slate-400">امکان حذف و اصلاح رویدادهای اشتباه توسط داور</span>
                      </h4>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto scrollbar-thin">
                        {liveMatchDetails.events.map((ev) => (
                          <div
                            key={ev.id}
                            className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                              ev.is_undone
                                ? 'bg-slate-950/40 border-slate-800 text-slate-600 line-through'
                                : 'bg-slate-950 border-slate-800 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-sport font-bold text-amber-400 text-xs shrink-0">'{ev.minute}</span>
                              <span className="text-base shrink-0">
                                {ev.emoji || ev.icon || (
                                  ev.event_type === 'GOAL' ? '⚽' :
                                  ev.event_type === 'ASSIST' ? '🅰️' :
                                  ev.event_type === 'OWN_GOAL' ? '🤦‍♂️' :
                                  ev.event_type === 'PENALTY_SCORED' ? '🎯' :
                                  ev.event_type === 'PENALTY_MISSED' ? '❌' :
                                  ev.event_type === 'YELLOW' ? '🟨' :
                                  ev.event_type === 'SECOND_YELLOW' ? '🟨🟥' :
                                  ev.event_type === 'RED' ? '🟥' :
                                  ev.event_type === 'SUB' || ev.event_type === 'SUB_IN' ? '🔄' :
                                  ev.event_type === 'SUB_OUT' ? '⬅️' :
                                  ev.event_type === 'INJURY' ? '🚑' :
                                  ev.event_type === 'VAR' ? '🖥️' : '📢'
                                )}
                              </span>
                              <span className="font-black text-cyan-300 text-[11px]">
                                {ev.event_type === 'ASSIST' ? 'پاس گل' : (ev.event_type_display || ev.event_type)}
                              </span>
                              <span className="text-slate-300 truncate max-w-xs flex items-center gap-1.5 flex-wrap">
                                <span>{ev.detail || ev.player_name || ev.player?.name}</span>
                                {ev.assist_player_name && (
                                  <span className="text-emerald-300 font-bold text-[10.5px] bg-emerald-950/80 px-1.5 py-0.5 rounded-md border border-emerald-500/40 shrink-0">
                                    🅰️ پاس گل: {ev.assist_player_name}
                                  </span>
                                )}
                              </span>
                            </div>

                            {!ev.is_undone && (
                              <button
                                onClick={() => handleDeleteEvent(ev.id)}
                                className="p-1 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-800 transition-colors cursor-pointer"
                                title="حذف / ابطال این رویداد"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Aparat Stream URL Setting */}
                  <div className="glass-panel p-3.5 sm:p-4 rounded-3xl border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
                      <div className="flex items-center gap-2 shrink-0">
                        <Tv size={16} className="text-cyan-400 shrink-0" />
                        <span className="font-bold">آدرس پخش زنده آپارات:</span>
                      </div>
                      <input
                        type="text"
                        value={streamInput}
                        onChange={(e) => setStreamInput(e.target.value)}
                        className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-white font-mono text-xs w-full sm:max-w-md focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={() => {
                        if (setLiveStreamUrl) setLiveStreamUrl(streamInput);
                        showNotification('لینک پخش زنده آپارات به‌روزرسانی شد.');
                      }}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold border border-slate-700 cursor-pointer text-center w-full sm:w-auto shrink-0 transition-all shadow-sm"
                    >
                      ذخیره و اعمال لینک پخش
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* TAB 2: IN-GAME CHANGES (R4: تغییرات حین بازی مربیان)             */}
              {/* ------------------------------------------------------------- */}
              {!showPostMatchCardView && refereeDeskTab === 'in_game_changes' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
                  {/* Top Header & Home/Away Filter Toggle */}
                  <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-3">
                      <div>
                        <h3 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
                          <ArrowLeftRight size={18} className="text-cyan-400" />
                          <span>میز بررسی و تایید تغییرات تاکتیکی و تعویض‌های مربیان</span>
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          تغییرات ارسال‌شده توسط مربیان را بررسی، با تیک تایید اعمال یا در صورت مغایرت رد کنید.
                        </p>
                      </div>

                      {/* Team Split Filter */}
                      <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
                        <button
                          onClick={() => setInGameChangesTeamTab('all')}
                          className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                            inGameChangesTeamTab === 'all' ? 'bg-cyan-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          همه ({totalPendingChanges})
                        </button>
                        <button
                          onClick={() => setInGameChangesTeamTab('home')}
                          className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            inGameChangesTeamTab === 'home' ? 'bg-cyan-700 text-white shadow-md' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>میزبان ({selectedLiveMatch.home_team_name?.split(' ')[0] || 'میزبان'})</span>
                          {homePendingCount > 0 && (
                            <span className="w-4 h-4 rounded-full bg-cyan-400 text-slate-950 font-sport font-black text-[9px] flex items-center justify-center">
                              {homePendingCount}
                            </span>
                          )}
                        </button>
                        <button
                          onClick={() => setInGameChangesTeamTab('away')}
                          className={`px-3 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            inGameChangesTeamTab === 'away' ? 'bg-rose-700 text-white shadow-md' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>میهمان ({selectedLiveMatch.away_team_name?.split(' ')[0] || 'میهمان'})</span>
                          {awayPendingCount > 0 && (
                            <span className="w-4 h-4 rounded-full bg-rose-400 text-slate-950 font-sport font-black text-[9px] flex items-center justify-center">
                              {awayPendingCount}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Batch Actions Bar */}
                    {pendingChangesQueue.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-950/80 rounded-2xl border border-cyan-500/30">
                        <span className="text-slate-300 font-bold">
                          تعداد <strong className="text-cyan-400">{pendingChangesQueue.length}</strong> درخواست جدید در صف انتظار بررسی داور قرار دارد.
                        </span>
                        <button
                          onClick={() => handleBatchApproveAll(inGameChangesTeamTab)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-black text-xs transition-all flex items-center gap-1.5 shadow-lg cursor-pointer"
                        >
                          <Check size={14} />
                          <span>تایید و اعمال همه درخواست‌های انتخاب‌شده</span>
                        </button>
                      </div>
                    )}

                    {/* Pending Requests List */}
                    {pendingChangesQueue.length === 0 ? (
                      <div className="p-10 text-center text-slate-400 space-y-2 bg-slate-950/50 rounded-2xl border border-slate-800">
                        <CheckCircle2 size={32} className="text-emerald-400 mx-auto" />
                        <h4 className="font-bold text-white text-sm">صف درخواست‌ها خالی است</h4>
                        <p className="text-slate-500 text-xs">
                          هیچ درخواست تعویض یا تغییر تاکتیکی معوقه‌ای از سوی مربیان دو تیم وجود ندارد.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {pendingChangesQueue
                          .filter((req) => inGameChangesTeamTab === 'all' || req.teamSide === inGameChangesTeamTab)
                          .map((req) => {
                            const isHome = req.teamSide === 'home';
                            const category = req.change_category || (req.type === 'SUBSTITUTION' ? 'SUBSTITUTION' : 'TACTIC');

                            const categoryBadge = category === 'SUBSTITUTION' ? { icon: '🔄', text: 'تعویض بازیکن', color: 'bg-amber-950/80 text-amber-300 border-amber-500/30' }
                              : category === 'POSITION' ? { icon: '📍', text: 'جابجایی پستی / مختصات', color: 'bg-purple-950/80 text-purple-300 border-purple-500/30' }
                              : category === 'FORMATION' ? { icon: '⚡', text: 'تغییر سیستم بازی', color: 'bg-cyan-950/80 text-cyan-300 border-cyan-500/30' }
                              : { icon: '⚙️', text: 'تغییر تاکتیک', color: 'bg-emerald-950/80 text-emerald-300 border-emerald-500/30' };

                            return (
                              <div
                                key={req.id}
                                className={`p-4 rounded-2xl border-2 transition-all shadow-xl space-y-3 ${
                                  isHome
                                    ? 'bg-gradient-to-r from-cyan-950/60 via-slate-900 to-slate-950 border-cyan-500/60'
                                    : 'bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 border-rose-500/60'
                                }`}
                              >
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800/80 pb-2.5">
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={`text-[10px] font-black px-2.5 py-1 rounded-lg border font-sport ${
                                        isHome
                                          ? 'bg-cyan-950 text-cyan-300 border-cyan-500/40'
                                          : 'bg-rose-950 text-rose-300 border-rose-500/40'
                                      }`}
                                    >
                                      {isHome ? 'تیم میزبان' : 'تیم میهمان'}: {req.team_name}
                                    </span>
                                    <span className={`text-[10px] px-2 py-0.5 rounded border font-bold flex items-center gap-1 ${categoryBadge.color}`}>
                                      <span>{categoryBadge.icon}</span>
                                      <span>{categoryBadge.text}</span>
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-slate-400 font-sport">
                                    {req.minute ? `دقیقه '${req.minute}` : ''} {req.timestamp ? `• ثبت در ساعت ${req.timestamp}` : ''}
                                  </span>
                                </div>

                                {/* Request Details Body */}
                                {category === 'SUBSTITUTION' && (
                                  <div className="flex items-center justify-center gap-4 py-2 bg-slate-950/80 rounded-xl border border-slate-800">
                                    <div className="text-center">
                                      <span className="text-[10px] text-rose-400 block font-bold">خروج از زمین (OUT)</span>
                                      <span className="font-black text-sm text-white">{req.diff_data?.player_out_name || req.player_out_name || 'بازیکن'}</span>
                                    </div>
                                    <ArrowLeftRight size={18} className="text-cyan-400 animate-pulse" />
                                    <div className="text-center">
                                      <span className="text-[10px] text-emerald-400 block font-bold">ورود به زمین (IN)</span>
                                      <span className="font-black text-sm text-white">{req.diff_data?.player_in_name || req.player_in_name || 'بازیکن'}</span>
                                    </div>
                                  </div>
                                )}

                                {category === 'POSITION' && req.diff_data?.swap ? (
                                  <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-2">
                                    <div className="flex items-center justify-center gap-4 py-2 bg-slate-900/80 rounded-xl border border-purple-500/40">
                                      <div className="text-center">
                                        <span className="text-[10px] text-purple-300 block font-bold">بازیکن اول</span>
                                        <span className="font-black text-sm text-white">{req.diff_data.player_a_name}</span>
                                        <span className="text-[9px] text-cyan-300 block font-sport">{req.diff_data.player_a_old_pos} ⬅️ {req.diff_data.player_a_new_pos}</span>
                                      </div>
                                      <ArrowLeftRight size={18} className="text-purple-400 animate-pulse" />
                                      <div className="text-center">
                                        <span className="text-[10px] text-purple-300 block font-bold">بازیکن دوم</span>
                                        <span className="font-black text-sm text-white">{req.diff_data.player_b_name}</span>
                                        <span className="text-[9px] text-cyan-300 block font-sport">{req.diff_data.player_b_old_pos} ⬅️ {req.diff_data.player_b_new_pos}</span>
                                      </div>
                                    </div>
                                    <p className="text-[11px] text-slate-300 text-center leading-relaxed">{req.detail}</p>
                                  </div>
                                ) : category !== 'SUBSTITUTION' ? (
                                  <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 space-y-1">
                                    <h5 className="font-bold text-white text-xs">{req.title}</h5>
                                    <p className="text-[11px] text-cyan-300 font-medium leading-relaxed">{req.detail}</p>
                                  </div>
                                ) : null}

                                {/* Approval & Rejection Buttons */}
                                <div className="flex items-center justify-end gap-2 pt-1">
                                  <button
                                    onClick={() => handleRejectInGameChange(req)}
                                    disabled={submittingChangeId === req.id}
                                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-rose-950 text-rose-300 border border-slate-700 hover:border-rose-500/50 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                  >
                                    <X size={14} />
                                    <span>رد درخواست</span>
                                  </button>

                                  <button
                                    onClick={() => handleApproveInGameChange(req)}
                                    disabled={submittingChangeId === req.id}
                                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 text-white font-black text-xs transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-950/40 cursor-pointer disabled:opacity-50"
                                  >
                                    <Check size={14} />
                                    <span>{submittingChangeId === req.id ? 'در حال اعمال...' : 'تیک زدن و اعمال تغییر در زمین ✅'}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>

                  {/* Processed History Log */}
                  {processedChangesHistory.length > 0 && (
                    <div className="glass-panel p-4 rounded-3xl border border-slate-800 space-y-2.5">
                      <h4 className="font-bold text-white text-xs flex items-center gap-2 border-b border-slate-800 pb-2">
                        <Clock size={15} className="text-slate-400" />
                        <span>تاریخچه تغییرات پردازش‌شده در این مسابقه</span>
                      </h4>
                      <div className="space-y-1.5 max-h-44 overflow-y-auto scrollbar-thin">
                        {processedChangesHistory.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2 overflow-hidden">
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                  item.status === 'APPLIED'
                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-rose-950 text-rose-300 border border-rose-500/30'
                                }`}
                              >
                                {item.status === 'APPLIED' ? '✓ تیک خورد' : '✕ رد شد'}
                              </span>
                              <span className="font-bold text-white shrink-0">{item.team_name}</span>
                              <span className="text-slate-400 truncate">
                                {item.title || item.detail}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 font-sport shrink-0">{item.processedAt}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* TAB 3: MATCH TEAM STATS (R5: ثبت آمار تیمی مسابقه)              */}
              {/* ------------------------------------------------------------- */}
              {!showPostMatchCardView && refereeDeskTab === 'team_stats' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
                  <div className="glass-panel p-4 sm:p-6 rounded-3xl border border-cyan-500/40 bg-slate-950/80 shadow-2xl space-y-4">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                          <BarChart2 size={18} />
                        </span>
                        <div>
                          <h3 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
                            <span>ثبت آمار مسابقه</span>
                            <span className="text-[10px] px-2 py-0.5 bg-blue-900/60 text-cyan-300 rounded-lg border border-cyan-500/40 font-sport">
                              PES 2021
                            </span>
                          </h3>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            ورود مستقیم با کیبورد (Tab) • محاسبه خودکار درصد مالکیت • ۱۰ شاخص رسمی
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveDeskTeamStats}
                        disabled={savingDeskTeamStats}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-xs transition-all flex items-center gap-1.5 shadow-lg active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        <Send size={14} />
                        <span>{savingDeskTeamStats ? 'در حال ثبت...' : 'مخابره و ثبت نهایی'}</span>
                      </button>
                    </div>

                    {/* Match Scoreboard Banner Mirroring PES End-of-Match Screen */}
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900/70 border border-slate-800 text-xs">
                      <div className="flex items-center gap-2 max-w-[42%] truncate">
                        <span className="w-3 h-3 rounded-full bg-cyan-400 shrink-0"></span>
                        <span className="font-black text-sm text-cyan-400 truncate">
                          {selectedLiveMatch.home_team_name} (میزبان)
                        </span>
                      </div>
                      <span className="font-sport font-black text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        اتمام وقت
                      </span>
                      <div className="flex items-center gap-2 max-w-[42%] justify-end truncate">
                        <span className="font-black text-sm text-rose-400 truncate">
                          {selectedLiveMatch.away_team_name} (میهمان)
                        </span>
                        <span className="w-3 h-3 rounded-full bg-rose-400 shrink-0"></span>
                      </div>
                    </div>

                    {/* 10 PES Statistical Rows */}
                    <div className="space-y-2 text-xs">
                      {/* 1. Possession */}
                      <div className="p-3 rounded-2xl bg-slate-900/50 border border-slate-800/80 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          {/* Home Side Input */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeskTeamStatsIncrement('home', 'possession_percent', -1)}
                              className="w-6 h-7 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs flex items-center justify-center font-bold cursor-pointer"
                            >-</button>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={deskTeamStats.home.possession_percent}
                              onChange={(e) => handleDeskTeamStatsChange('home', 'possession_percent', e.target.value)}
                              onFocus={(e) => e.target.select()}
                              className="w-14 h-8 text-center font-sport font-black text-cyan-400 bg-slate-950 border border-cyan-500/40 rounded-xl text-xs sm:text-sm focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 outline-none"
                            />
                            <span className="text-cyan-400 font-bold text-xs">%</span>
                            <button
                              type="button"
                              onClick={() => handleDeskTeamStatsIncrement('home', 'possession_percent', 1)}
                              className="w-6 h-7 rounded-lg bg-cyan-700 text-white hover:bg-cyan-600 text-xs flex items-center justify-center font-bold cursor-pointer"
                            >+</button>
                          </div>

                          <span className="text-xs text-slate-200 font-bold select-none text-center">مالکیت بازی</span>

                          {/* Away Side Input */}
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeskTeamStatsIncrement('away', 'possession_percent', 1)}
                              className="w-6 h-7 rounded-lg bg-rose-700 text-white hover:bg-rose-600 text-xs flex items-center justify-center font-bold cursor-pointer"
                            >+</button>
                            <span className="text-rose-400 font-bold text-xs">%</span>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={deskTeamStats.away.possession_percent}
                              onChange={(e) => handleDeskTeamStatsChange('away', 'possession_percent', e.target.value)}
                              onFocus={(e) => e.target.select()}
                              className="w-14 h-8 text-center font-sport font-black text-rose-400 bg-slate-950 border border-rose-500/40 rounded-xl text-xs sm:text-sm focus:border-rose-400 focus:ring-1 focus:ring-rose-400 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleDeskTeamStatsIncrement('away', 'possession_percent', -1)}
                              className="w-6 h-7 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs flex items-center justify-center font-bold cursor-pointer"
                            >-</button>
                          </div>
                        </div>

                        {/* Dual color progress visual */}
                        <div className="w-full h-2 bg-rose-950/80 rounded-full overflow-hidden flex border border-slate-800">
                          <div
                            className="h-full bg-cyan-400 transition-all duration-300"
                            style={{ width: `${deskTeamStats.home.possession_percent}%` }}
                          />
                          <div
                            className="h-full bg-rose-500 transition-all duration-300"
                            style={{ width: `${deskTeamStats.away.possession_percent}%` }}
                          />
                        </div>
                      </div>

                      {/* Rows 2 to 10 */}
                      {[
                        {
                          id: 'shots',
                          label: 'شوت زده (در چارچوب)',
                          isDual: true,
                          mainKey: 'shots',
                          subKey: 'shots_on_target',
                          mainPlaceholder: 'شوت',
                          subPlaceholder: 'هدف',
                        },
                        {
                          id: 'fouls',
                          label: 'خطا (آفساید)',
                          isDual: true,
                          mainKey: 'fouls',
                          subKey: 'offsides',
                          mainPlaceholder: 'خطا',
                          subPlaceholder: 'آفساید',
                        },
                        {
                          id: 'corners',
                          label: 'کرنر',
                          isDual: false,
                          key: 'corners',
                        },
                        {
                          id: 'free_kicks',
                          label: 'ضربه آزاد',
                          isDual: false,
                          key: 'free_kicks',
                        },
                        {
                          id: 'passes',
                          label: 'پاس (موفق)',
                          isDual: true,
                          mainKey: 'passes',
                          subKey: 'passes_completed',
                          mainPlaceholder: 'پاس',
                          subPlaceholder: 'موفق',
                        },
                        {
                          id: 'crosses',
                          label: 'سانتر',
                          isDual: false,
                          key: 'crosses',
                        },
                        {
                          id: 'interceptions',
                          label: 'سد توپ',
                          isDual: false,
                          key: 'interceptions',
                        },
                        {
                          id: 'tackles',
                          label: 'تکل',
                          isDual: false,
                          key: 'tackles',
                        },
                        {
                          id: 'saves',
                          label: 'شوت گیری دروازبان',
                          isDual: false,
                          key: 'saves',
                        },
                      ].map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-900/40 border border-slate-800/60 hover:border-slate-700/80 transition-all"
                        >
                          {/* Home Side Inputs */}
                          <div className="flex items-center gap-1.5">
                            {item.isDual ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('home', item.mainKey, -1)}
                                  className="w-5 h-7 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >-</button>
                                <input
                                  type="number"
                                  min="0"
                                  title={`میزبان: کل ${item.label}`}
                                  placeholder={item.mainPlaceholder}
                                  value={deskTeamStats.home[item.mainKey]}
                                  onChange={(e) => handleDeskTeamStatsChange('home', item.mainKey, e.target.value)}
                                  onFocus={(e) => e.target.select()}
                                  className="w-12 sm:w-14 h-8 text-center font-sport font-black text-cyan-400 bg-slate-950 border border-cyan-500/40 rounded-xl text-xs sm:text-sm focus:border-cyan-400 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('home', item.mainKey, 1)}
                                  className="w-5 h-7 rounded-lg bg-cyan-800/60 text-cyan-300 hover:bg-cyan-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >+</button>
                                <span className="text-slate-500 font-bold text-xs">(</span>
                                <input
                                  type="number"
                                  min="0"
                                  title={`میزبان: ${item.subPlaceholder}`}
                                  placeholder={item.subPlaceholder}
                                  value={deskTeamStats.home[item.subKey]}
                                  onChange={(e) => handleDeskTeamStatsChange('home', item.subKey, e.target.value)}
                                  onFocus={(e) => e.target.select()}
                                  className="w-10 sm:w-12 h-8 text-center font-sport font-bold text-cyan-300 bg-slate-950/80 border border-cyan-700/50 rounded-xl text-xs focus:border-cyan-400 outline-none"
                                />
                                <span className="text-slate-500 font-bold text-xs">)</span>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('home', item.key, -1)}
                                  className="w-5 h-7 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >-</button>
                                <input
                                  type="number"
                                  min="0"
                                  title={`میزبان: ${item.label}`}
                                  value={deskTeamStats.home[item.key]}
                                  onChange={(e) => handleDeskTeamStatsChange('home', item.key, e.target.value)}
                                  onFocus={(e) => e.target.select()}
                                  className="w-12 sm:w-14 h-8 text-center font-sport font-black text-cyan-400 bg-slate-950 border border-cyan-500/40 rounded-xl text-xs sm:text-sm focus:border-cyan-400 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('home', item.key, 1)}
                                  className="w-5 h-7 rounded-lg bg-cyan-800/60 text-cyan-300 hover:bg-cyan-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >+</button>
                              </>
                            )}
                          </div>

                          {/* Center Metric Name */}
                          <span className="text-[11.5px] sm:text-xs text-slate-200 font-bold select-none text-center px-2 truncate">
                            {item.label}
                          </span>

                          {/* Away Side Inputs */}
                          <div className="flex items-center gap-1.5">
                            {item.isDual ? (
                              <>
                                <span className="text-slate-500 font-bold text-xs">(</span>
                                <input
                                  type="number"
                                  min="0"
                                  title={`میهمان: ${item.subPlaceholder}`}
                                  placeholder={item.subPlaceholder}
                                  value={deskTeamStats.away[item.subKey]}
                                  onChange={(e) => handleDeskTeamStatsChange('away', item.subKey, e.target.value)}
                                  onFocus={(e) => e.target.select()}
                                  className="w-10 sm:w-12 h-8 text-center font-sport font-bold text-rose-300 bg-slate-950/80 border border-rose-700/50 rounded-xl text-xs focus:border-rose-400 outline-none"
                                />
                                <span className="text-slate-500 font-bold text-xs">)</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('away', item.mainKey, 1)}
                                  className="w-5 h-7 rounded-lg bg-rose-800/60 text-rose-300 hover:bg-rose-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >+</button>
                                <input
                                  type="number"
                                  min="0"
                                  title={`میهمان: کل ${item.label}`}
                                  placeholder={item.mainPlaceholder}
                                  value={deskTeamStats.away[item.mainKey]}
                                  onChange={(e) => handleDeskTeamStatsChange('away', item.mainKey, e.target.value)}
                                  onFocus={(e) => e.target.select()}
                                  className="w-12 sm:w-14 h-8 text-center font-sport font-black text-rose-400 bg-slate-950 border border-rose-500/40 rounded-xl text-xs sm:text-sm focus:border-rose-400 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('away', item.mainKey, -1)}
                                  className="w-5 h-7 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >-</button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('away', item.key, 1)}
                                  className="w-5 h-7 rounded-lg bg-rose-800/60 text-rose-300 hover:bg-rose-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >+</button>
                                <input
                                  type="number"
                                  min="0"
                                  title={`میهمان: ${item.label}`}
                                  value={deskTeamStats.away[item.key]}
                                  onChange={(e) => handleDeskTeamStatsChange('away', item.key, e.target.value)}
                                  onFocus={(e) => e.target.select()}
                                  className="w-12 sm:w-14 h-8 text-center font-sport font-black text-rose-400 bg-slate-950 border border-rose-500/40 rounded-xl text-xs sm:text-sm focus:border-rose-400 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeskTeamStatsIncrement('away', item.key, -1)}
                                  className="w-5 h-7 rounded-lg bg-slate-800 text-slate-400 hover:bg-slate-700 text-[11px] flex items-center justify-center font-bold cursor-pointer"
                                >-</button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Submit Button */}
                    <button
                      type="button"
                      onClick={handleSaveDeskTeamStats}
                      disabled={savingDeskTeamStats}
                      className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-black text-xs transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer disabled:opacity-50 active:scale-[0.99]"
                    >
                      {savingDeskTeamStats ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>در حال ثبت و ذخیره رسمی در شبکه...</span>
                        </>
                      ) : (
                        <>
                          <BarChart2 size={16} />
                          <span>💾 ثبت و ذخیره رسمی آمار تیمی مسابقه (PES 2021)</span>
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* TAB 4: PLAYER RATINGS & MINUTES (R5: ثبت نمرات و دقایق)         */}
              {/* ------------------------------------------------------------- */}
              {!showPostMatchCardView && refereeDeskTab === 'player_ratings' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
                  <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-800 pb-3">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h3 className="font-black text-white text-sm sm:text-base flex items-center gap-2">
                            <Award size={18} className="text-cyan-400" />
                            <span>ثبت نمرات و دقایق بازی بازیکنان (Player Match Ratings)</span>
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowPesStatsModal(true)}
                            className="px-3 py-1 rounded-xl bg-gradient-to-r from-amber-500 via-cyan-500 to-emerald-500 hover:opacity-90 text-slate-950 font-black text-xs transition-all flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,243,255,0.3)] cursor-pointer active:scale-95"
                          >
                            <Sparkles size={13} />
                            <span>ورود پیشرفته آمار فردی PES (هوشمند)</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          نمره عملکرد و دقایق بازی را ثبت کنید یا با دکمه «ورود پیشرفته آمار فردی PES» نمرات را بر اساس ۱۷ فاکتور آماری هوشمند محاسبه نمایید.
                        </p>
                      </div>

                      {/* Team Selector Tab */}
                      <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
                        <button
                          onClick={() => setDeskRatingsSide('home')}
                          className={`px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                            deskRatingsSide === 'home' ? 'bg-cyan-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {selectedLiveMatch.home_team_name} (میزبان)
                        </button>
                        <button
                          onClick={() => setDeskRatingsSide('away')}
                          className={`px-4 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                            deskRatingsSide === 'away' ? 'bg-rose-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {selectedLiveMatch.away_team_name} (میهمان)
                        </button>
                      </div>
                    </div>

                    {/* Players Ratings Grid */}
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {(deskRatingsSide === 'home' ? deskRatingsHome : deskRatingsAway).map((p) => {
                          const isMOTM = motmPlayerId === p.player_id;

                          return (
                            <div
                              key={p.player_id}
                              className={`p-3 rounded-2xl border transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-md ${
                                isMOTM
                                  ? 'bg-amber-950/40 border-amber-500/80 ring-2 ring-amber-400/40'
                                  : 'bg-slate-950/90 border-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                                  {p.photo_url ? (
                                    <img
                                      src={p.photo_url}
                                      alt={p.name}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.target.style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <User size={18} className="text-slate-400" />
                                  )}
                                </div>
                                <div className="truncate flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-black text-white text-xs truncate">{p.name}</span>
                                    <span className="text-[10px] text-cyan-300 bg-cyan-950 px-1.5 rounded font-sport font-bold">
                                      {p.position || 'MID'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="text-[10px] text-slate-400 font-sport">
                                      {p.was_starter ? 'فیکس (Starter)' : 'تعویضی (Sub)'}
                                    </span>
                                    <button
                                      onClick={() => setMotmPlayerId(isMOTM ? null : p.player_id)}
                                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold transition-all cursor-pointer ${
                                        isMOTM
                                          ? 'bg-amber-500 text-slate-950 font-black'
                                          : 'bg-slate-900 text-slate-400 hover:text-amber-300'
                                      }`}
                                    >
                                      ⭐ ستاره بازی
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Minutes & Rating Inputs */}
                              <div className="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60 font-sport">
                                <div className="text-left flex items-center gap-1.5 sm:block">
                                  <span className="text-[10px] text-slate-400 block text-right font-sans">دقایق بازی:</span>
                                  <input
                                    type="number"
                                    min="0"
                                    max="120"
                                    value={p.minutes_played}
                                    onChange={(e) =>
                                      handleUpdateDeskRating(
                                        deskRatingsSide,
                                        p.player_id,
                                        'minutes_played',
                                        parseInt(e.target.value, 10) || 0
                                      )
                                    }
                                    className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center text-xs text-white"
                                  />
                                </div>

                                <div className="text-left flex items-center gap-1.5 sm:block">
                                  <span className="text-[10px] text-slate-400 block text-right font-sans">نمره (Rating):</span>
                                  <input
                                    type="number"
                                    min="1.0"
                                    max="10.0"
                                    step="0.1"
                                    value={p.rating}
                                    onChange={(e) =>
                                      handleUpdateDeskRating(
                                        deskRatingsSide,
                                        p.player_id,
                                        'rating',
                                        parseFloat(e.target.value) || 6.0
                                      )
                                    }
                                    className="w-16 bg-slate-900 border border-cyan-500/50 rounded-lg px-2 py-1 text-center text-xs font-black text-[#00ff87]"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        onClick={handleSaveDeskPlayerRatings}
                        disabled={savingDeskRatings}
                        className="w-full mt-4 p-3.5 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-xs transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer disabled:opacity-50"
                      >
                        <Award size={16} />
                        <span>{savingDeskRatings ? 'در حال ثبت نمرات...' : `⭐ ثبت رسمی نمرات مسابقه #${selectedLiveMatch.id}`}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: TOURNAMENT & CUP MANAGEMENT HUB                                  */}
      {/* ========================================================================= */}
      {activeSub === 'tournament_hub' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <AdminTournamentHub 
            onNotification={showNotification}
            onOpenRefereeRoom={(match, originInfo) => {
              if (match) {
                setSelectedLiveMatch(match);
                const gw = extractRoundNumber(match.round_name);
                if (gw) setSelectedGameweek(`هفته ${gw}`);
              }
              setRefereeRoomOrigin({
                sub: 'tournament_hub',
                ...(originInfo || {}),
              });
              setActiveSub('live_admin');
            }}
          />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: PACKS & SEASON PASS HUB                                           */}
      {/* ========================================================================= */}
      {activeSub === 'packs_season_pass' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <AdminPacksSeasonPassHub />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 3: QUICK MATCH TEAM STATS (Dropdown mode)                          */}
      {/* ========================================================================= */}
      {activeSub === 'match_team_stats' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
          <div className="glass-panel p-5 rounded-3xl border border-amber-500/40 space-y-4">
            <h3 className="font-bold text-white border-b border-slate-800 pb-2.5 flex items-center gap-2">
              <span className="text-amber-400 text-lg">📊</span>
              <span>ثبت سریع آمار تیمی مسابقات لیگ</span>
            </h3>

            <div className="space-y-4">
              <label className="text-slate-300 font-bold block mb-1">انتخاب مسابقه جهت ثبت آمار:</label>
              <CustomSelect
                value={selectedLiveMatch ? String(selectedLiveMatch.id) : ''}
                onChange={(val) => {
                  const m = allMatches.find((item) => String(item.id) === String(val));
                  if (m) {
                    setRefereeRoomOrigin({ sub: 'match_team_stats' });
                    setSelectedLiveMatch(m);
                    setActiveSub('live_admin');
                    setRefereeDeskTab('team_stats');
                  }
                }}
                colorTheme="amber"
                options={[
                  { value: '', label: '-- یک مسابقه را از لیست انتخاب کنید --' },
                  ...(allMatches || []).map((m) => ({
                    value: String(m.id),
                    label: `بازی #${m.id}: ${m.home_team_name} vs ${m.away_team_name} (${m.round_name})`,
                  })),
                ]}
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 4: QUICK MATCH PLAYER RATINGS (Dropdown mode)                      */}
      {/* ========================================================================= */}
      {activeSub === 'match_player_ratings' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
          <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 space-y-4">
            <h3 className="font-bold text-white border-b border-slate-800 pb-2.5 flex items-center gap-2">
              <Star size={18} className="text-cyan-400" />
              <span>ثبت سریع نمرات بازیکنان مسابقات لیگ</span>
            </h3>

            <div className="space-y-4">
              <label className="text-slate-300 font-bold block mb-1">انتخاب مسابقه جهت نمره‌دهی:</label>
              <CustomSelect
                value={selectedLiveMatch ? String(selectedLiveMatch.id) : ''}
                onChange={(val) => {
                  const m = allMatches.find((item) => String(item.id) === String(val));
                  if (m) {
                    setRefereeRoomOrigin({ sub: 'match_player_ratings' });
                    setSelectedLiveMatch(m);
                    setActiveSub('live_admin');
                    setRefereeDeskTab('player_ratings');
                  }
                }}
                colorTheme="cyan"
                options={[
                  { value: '', label: '-- یک مسابقه را از لیست انتخاب کنید --' },
                  ...(allMatches || []).map((m) => ({
                    value: String(m.id),
                    label: `بازی #${m.id}: ${m.home_team_name} vs ${m.away_team_name} (${m.round_name})`,
                  })),
                ]}
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 5: REGISTER COACH & TEAM MANAGEMENT                                */}
      {/* ========================================================================= */}
      {activeSub === 'register_coach' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
          <div className="glass-panel p-5 rounded-3xl border border-cyan-500/40 space-y-4">
            <h3 className="font-bold text-white border-b border-slate-800 pb-2.5 flex items-center gap-2">
              <UserPlus size={18} className="text-cyan-400" />
              <span>ثبت مربی و اختصاص باشگاه در لیگ مستر</span>
            </h3>

            <form onSubmit={handleRegisterCoachSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">نام کاربری مربی *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: Mikel Arteta"
                    value={newCoach.coachName}
                    onChange={(e) => setNewCoach({ ...newCoach, coachName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <label className="block text-sm text-gray-300">
                  رمز عبور (فقط برای مربی جدید)
                  <input
                    type="password"
                    autoComplete="new-password"
                    className="mt-1 w-full bg-gray-800 text-white rounded-lg p-2.5 border border-gray-700"
                    value={newCoach.password}
                    onChange={(e) => setNewCoach({ ...newCoach, password: e.target.value })}
                  />
                </label>


                <div>
                  <label className="text-slate-300 font-bold block mb-1">نام باشگاه / تیم *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: Arsenal"
                    value={newCoach.clubName}
                    onChange={(e) => setNewCoach({ ...newCoach, clubName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">بودجه اولیه ($)</label>
                  <input
                    type="number"
                    value={newCoach.budget}
                    onChange={(e) => setNewCoach({ ...newCoach, budget: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-sport focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 p-3 rounded-2xl bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-black transition-all flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <UserCheck size={16} />
                <span>ثبت رسمی مربی و اختصاص به باشگاه</span>
              </button>
            </form>
          </div>

          {/* Teams Roster List */}
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-3">
            <h4 className="font-black text-white text-xs sm:text-sm">لیست باشگاه‌های ثبت‌شده در فصل ۱۴۰۵</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {(allTeams || []).map((t) => (
                <div key={t.id} className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-700 p-1 flex items-center justify-center shrink-0">
                    <img src={getTeamLogoUrl(t.logo || t.name)} alt={t.name} className="w-full h-full object-contain" />
                  </div>
                  <div className="truncate">
                    <span className="font-black text-white text-xs block truncate">{t.name}</span>
                    <span className="text-[10px] text-slate-400 font-sport">سرمربی: {t.manager || 'بدون مربی'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB 6: AUDIT LOGS                                                      */}
      {/* ========================================================================= */}
      {activeSub === 'audit_logs' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4 text-xs">
          <div className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4">
            <h3 className="font-bold text-white border-b border-slate-800 pb-2.5 flex items-center gap-2">
              <ShieldAlert size={18} className="text-purple-400" />
              <span>لاگ‌ها و گزارش‌های امنیتی سیستم (Audit Logs)</span>
            </h3>

            {auditLogs.length === 0 ? (
              <div className="p-12 text-center text-slate-400 space-y-1">
                <Info size={24} className="mx-auto text-slate-500" />
                <p>گزارش تغییری در این بخش ثبت نشده است.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[60vh] overflow-y-auto scrollbar-thin">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div>
                      <strong className="text-cyan-300 block">{log.action_type}</strong>
                      <span className="text-[11px] text-slate-400">{log.details || 'تغییرات مدیریتی'}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 font-sport">
                      {log.created_at ? new Date(log.created_at).toLocaleString('fa-IR') : '—'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: ADMIN MANAGEMENT & RBAC                                           */}
      {/* ========================================================================= */}
      {activeSub === 'admin_management' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <AdminManagement isEmbedded={true} currentUser={adminCurrentUser} />
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* SUBTAB: NEWS MANAGER (تحریریه و مدیریت چنل اخبار)                           */}
      {/* ========================================================================= */}
      {activeSub === 'news_manager' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <AdminNewsManager showToast={showNotification} />
        </motion.div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          Admin Payment Review Confirmation Modal (createPortal)
      ────────────────────────────────────────────────────────────── */}
      {typeof document !== 'undefined' && reviewingPayment && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto font-sans dir-rtl">
          <div className="fixed inset-0" onClick={() => !isSubmittingReview && setReviewingPayment(null)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            className="relative z-10 w-full max-w-md my-auto glass-panel p-5 rounded-3xl border border-slate-700 space-y-4 text-xs bg-gradient-to-b from-[#0e1626] to-[#070b14] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <span className="font-bold text-white text-sm flex items-center gap-2">
                {reviewingPayment.action === 'approve' ? (
                  <>
                    <CheckCircle size={18} className="text-emerald-400" />
                    <span>تایید نهایی و واریز شارژ به حساب تیم</span>
                  </>
                ) : (
                  <>
                    <XCircle size={18} className="text-rose-400" />
                    <span>رد درخواست واریز کاربر</span>
                  </>
                )}
              </span>
              <button
                onClick={() => !isSubmittingReview && setReviewingPayment(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Target Payment Summary */}
            <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">تیم درخواست‌دهنده:</span>
                <strong className="text-white font-bold">{reviewingPayment.payment.team_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">بسته خریداری‌شده:</span>
                <span className="text-cyan-300 font-bold">{reviewingPayment.payment.package_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">مبلغ واریزی:</span>
                <strong className="text-amber-400 font-bold dir-ltr font-sport">
                  {(reviewingPayment.payment.amount_irr || 0).toLocaleString('fa-IR')} تومان
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ارز اعطایی پس از تایید:</span>
                <strong className="text-emerald-400 font-bold dir-ltr font-sport">
                  {reviewingPayment.payment.currency_type === 'GEMS'
                    ? `+${reviewingPayment.payment.reward_amount || reviewingPayment.payment.usd_amount} 💎 الماس`
                    : `+$${Number(reviewingPayment.payment.reward_amount || reviewingPayment.payment.usd_amount || 0).toLocaleString('fa-IR')} USD`}
                </strong>
              </div>
            </div>

            {/* Admin Note Input */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-bold block text-[11px]">
                {reviewingPayment.action === 'reject'
                  ? 'دلیل رد درخواست (برای کاربر نمایش داده می‌شود)*:'
                  : 'یادداشت ادمین (اختیاری):'}
              </label>
              <textarea
                value={adminReviewNote}
                onChange={(e) => setAdminReviewNote(e.target.value)}
                placeholder={
                  reviewingPayment.action === 'reject'
                    ? 'مثال: تصویر فیش خوانا نیست یا مبلغ واریز با بسته مطابقت ندارد.'
                    : 'توضیحات تکمیلی تایید واریز...'
                }
                rows={3}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewingPayment(null)}
                disabled={isSubmittingReview}
                className="w-1/3 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold cursor-pointer transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleAdminReviewSubmit}
                disabled={isSubmittingReview}
                className={`w-2/3 py-2.5 rounded-xl font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  reviewingPayment.action === 'approve'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                    : 'bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-[0_0_15px_rgba(225,29,72,0.4)]'
                }`}
              >
                {isSubmittingReview ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : reviewingPayment.action === 'approve' ? (
                  <CheckCircle size={14} />
                ) : (
                  <XCircle size={14} />
                )}
                <span>
                  {isSubmittingReview
                    ? 'در حال ثبت...'
                    : reviewingPayment.action === 'approve'
                    ? 'تایید قطعی و شارژ حساب'
                    : 'رد درخواست واریز'}
                </span>
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* ─────────────────────────────────────────────────────────────
          Admin Full Receipt Preview Modal (createPortal)
      ────────────────────────────────────────────────────────────── */}
      {typeof document !== 'undefined' && adminViewReceipt && createPortal(
        <div
          onClick={() => setAdminViewReceipt(null)}
          className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md cursor-pointer overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="relative z-10 max-w-lg max-h-[85vh] my-auto p-3 glass-panel rounded-3xl border border-slate-700 overflow-hidden bg-slate-950 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <FileImage size={15} className="text-cyan-400" />
                <span>تصویر فیش واریز بانکی</span>
              </span>
              <button
                onClick={() => setAdminViewReceipt(null)}
                className="text-slate-400 hover:text-white text-xs px-2.5 py-1 bg-slate-800 rounded-lg cursor-pointer"
              >
                بستن ✕
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-800">
              <img
                src={adminViewReceipt}
                alt="Admin Receipt View"
                className="w-full h-full object-contain"
              />
            </div>
          </motion.div>
        </div>,
        document.body
      )}

      {/* ─────────────────────────────────────────────────────────────
          Admin Store Package Create / Edit Modal (createPortal)
      ────────────────────────────────────────────────────────────── */}
      {typeof document !== 'undefined' && editingPackage && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto font-sans dir-rtl">
          <div className="fixed inset-0" onClick={() => !isSavingPackage && setEditingPackage(null)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            className="relative z-10 w-full max-w-xl my-auto glass-panel p-5 sm:p-6 rounded-3xl border border-indigo-500/50 space-y-4 text-xs bg-gradient-to-b from-[#0e1626] to-[#070b14] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <span className="font-bold text-white text-sm flex items-center gap-2">
                <Package size={18} className="text-indigo-400" />
                <span>{editingPackage.id ? 'ویرایش بسته فروشگاه' : 'ساخت بسته جدید فروشگاه'}</span>
              </span>
              <button
                type="button"
                onClick={() => !isSavingPackage && setEditingPackage(null)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePackage} className="space-y-4">
              {/* Package Name */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block text-[11px]">
                  عنوان و نام بسته*:
                </label>
                <input
                  type="text"
                  required
                  value={editingPackage.name}
                  onChange={(e) => setEditingPackage({ ...editingPackage, name: e.target.value })}
                  placeholder="مثال: کیسه جم ۱۰۰ عددی، بودجه ۱۰ هزار دلاری باشگاه"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Currency Type Selection */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-bold block text-[11px]">
                  نوع ارز اعطایی*:
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditingPackage({ ...editingPackage, currency_type: 'GEMS' })}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      editingPackage.currency_type === 'GEMS'
                        ? 'bg-cyan-950/80 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)] font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900'
                    }`}
                  >
                    <Gem size={16} />
                    <span>الماس (جم 💎)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPackage({ ...editingPackage, currency_type: 'BUDGET' })}
                    className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      editingPackage.currency_type === 'BUDGET'
                        ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)] font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-900'
                    }`}
                  >
                    <DollarSign size={16} />
                    <span>بودجه باشگاه (دلار 💵)</span>
                  </button>
                </div>
              </div>

              {/* Badge Tag Builder (Preset or Custom) */}
              <div className="space-y-2 p-3 rounded-2xl bg-slate-950/80 border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-bold block text-[11.5px] flex items-center gap-1.5">
                    <Tag size={13} className="text-indigo-400" />
                    <span>برچسب یا تگ بسته (آماده یا اختصاصی):</span>
                  </label>
                  <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setEditingPackage({ ...editingPackage, tag_mode: 'preset' })}
                      className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                        editingPackage.tag_mode !== 'custom'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      تگ‌های آماده
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPackage({ ...editingPackage, tag_mode: 'custom', custom_tag_color: editingPackage.custom_tag_color || 'ROSE_FIRE' })}
                      className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-all cursor-pointer ${
                        editingPackage.tag_mode === 'custom'
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ✨ تگ اختصاصی
                    </button>
                  </div>
                </div>

                {editingPackage.tag_mode === 'custom' ? (
                  <div className="space-y-2.5 pt-1">
                    <div>
                      <label className="text-slate-400 text-[10.5px] block mb-1 font-bold">
                        متن تگ اختصاصی (مثال: تخفیف ویژه شب عید، بسته شگفت‌انگیز، فرصت طلایی):
                      </label>
                      <input
                        type="text"
                        value={editingPackage.custom_tag_text || ''}
                        onChange={(e) => setEditingPackage({ ...editingPackage, custom_tag_text: e.target.value })}
                        placeholder="عنوان دلخواه برای تگ..."
                        className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 text-[10.5px] block mb-1 font-bold">
                        انتخاب پالت رنگی نئونی:
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {Object.entries(CUSTOM_TAG_PALETTES).map(([key, pal]) => {
                          const isSel = (editingPackage.custom_tag_color || 'ROSE_FIRE') === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setEditingPackage({ ...editingPackage, custom_tag_color: key })}
                              className={`p-2 rounded-xl border text-center text-xs font-black transition-all cursor-pointer ${
                                isSel
                                  ? `${pal.badgeClass} ring-2 ring-white/60 scale-[1.02]`
                                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white'
                              }`}
                            >
                              {pal.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingPackage({ ...editingPackage, badge_tag: '' })}
                      className={`p-2 rounded-xl border text-center text-xs transition-all cursor-pointer ${
                        !editingPackage.badge_tag
                          ? 'bg-slate-800 border-indigo-400 text-white font-bold ring-1 ring-indigo-400/50'
                          : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      بدون برچسب
                    </button>
                    {Object.entries(PACKAGE_TAGS).map(([tagKey, tagData]) => {
                      const isSelected = editingPackage.badge_tag === tagKey;
                      return (
                        <button
                          key={tagKey}
                          type="button"
                          onClick={() => setEditingPackage({ ...editingPackage, badge_tag: tagKey })}
                          className={`p-2 rounded-xl border text-center text-[11px] font-black transition-all cursor-pointer ${
                            isSelected
                              ? `${tagData.badgeClass} ring-2 ring-white/60 scale-[1.02]`
                              : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white'
                          }`}
                        >
                          {tagData.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hourly Discount Section (Flash Sale Timer) */}
              <div className="p-3 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editingPackage.has_discount)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        const defaultHours = 3;
                        const untilDate = checked
                          ? new Date(Date.now() + defaultHours * 3600 * 1000).toISOString().slice(0, 16)
                          : '';
                        const defaultDiscountPrice = checked && editingPackage.price_irr
                          ? Math.round(Number(editingPackage.price_irr) * 0.8)
                          : '';
                        setEditingPackage({
                          ...editingPackage,
                          has_discount: checked,
                          discount_until: untilDate,
                          discount_price_irr: defaultDiscountPrice,
                        });
                      }}
                      className="w-4 h-4 rounded border-slate-700 text-amber-500 focus:ring-0 cursor-pointer"
                    />
                    <span className="text-amber-300 font-bold text-xs flex items-center gap-1.5">
                      <Clock size={14} />
                      <span>فعال‌سازی تخفیف ساعتی (شمارش معکوس)</span>
                    </span>
                  </label>
                  {editingPackage.has_discount && (
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-black animate-pulse">
                      ⚡ تخفیف فعال
                    </span>
                  )}
                </div>

                {editingPackage.has_discount && (
                  <div className="space-y-2.5 pt-1">
                    {/* Quick duration buttons */}
                    <div>
                      <label className="text-slate-400 text-[10.5px] block mb-1 font-bold">
                        مدت زمان تخفیف ساعتی (دکمه‌های سریع):
                      </label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {[
                          { label: '۱ ساعت', hours: 1 },
                          { label: '۳ ساعت', hours: 3 },
                          { label: '۶ ساعت', hours: 6 },
                          { label: '۱۲ ساعت', hours: 12 },
                          { label: '۲۴ ساعت', hours: 24 },
                        ].map((btn) => (
                          <button
                            key={btn.hours}
                            type="button"
                            onClick={() => {
                              const until = new Date(Date.now() + btn.hours * 3600 * 1000).toISOString().slice(0, 16);
                              setEditingPackage({ ...editingPackage, discount_until: until });
                            }}
                            className="px-2 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400/50 text-slate-200 text-[10.5px] font-bold transition-all cursor-pointer text-center"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Inputs: Discount Price & Exact End Time */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-slate-300 font-bold block text-[10.5px]">
                          قیمت با تخفیف (تومان)*:
                        </label>
                        <input
                          type="number"
                          min="1000"
                          step="1000"
                          value={editingPackage.discount_price_irr || ''}
                          onChange={(e) => setEditingPackage({ ...editingPackage, discount_price_irr: e.target.value })}
                          placeholder="مثال: ۳۹۰۰۰"
                          className="w-full p-2 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400 font-sport font-bold text-xs focus:border-emerald-500 focus:outline-none dir-ltr"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-slate-300 font-bold block text-[10.5px]">
                          درصد تخفیف محاسباتی:
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            max="99"
                            placeholder="مثال: ۲۰"
                            value={
                              editingPackage.price_irr && editingPackage.discount_price_irr
                                ? Math.round(((Number(editingPackage.price_irr) - Number(editingPackage.discount_price_irr)) / Number(editingPackage.price_irr)) * 100)
                                : ''
                            }
                            onChange={(e) => {
                              const pct = Number(e.target.value);
                              if (pct >= 0 && pct <= 99 && editingPackage.price_irr) {
                                const newPrice = Math.round(Number(editingPackage.price_irr) * (1 - pct / 100));
                                setEditingPackage({ ...editingPackage, discount_price_irr: newPrice });
                              }
                            }}
                            className="w-full p-2 rounded-xl bg-slate-900 border border-slate-700 text-rose-300 font-sport font-bold text-xs focus:border-rose-500 focus:outline-none dir-ltr"
                          />
                          <span className="text-rose-400 font-bold text-xs shrink-0">٪</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-slate-300 font-bold block text-[10.5px]">
                          مهلت پایان تخفیف:
                        </label>
                        <input
                          type="datetime-local"
                          value={editingPackage.discount_until || ''}
                          onChange={(e) => setEditingPackage({ ...editingPackage, discount_until: e.target.value })}
                          className="w-full p-2 rounded-xl bg-slate-900 border border-slate-700 text-amber-300 font-sport text-[11px] focus:border-amber-500 focus:outline-none dir-ltr"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Numeric Inputs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-slate-300 font-bold block text-[11px]">
                    مقدار ارز اصلی*:
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingPackage.reward_amount}
                    onChange={(e) => setEditingPackage({ ...editingPackage, reward_amount: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-sport text-xs focus:border-indigo-500 focus:outline-none dir-ltr"
                  />
                  <span className="text-[9.5px] text-slate-500 block">
                    {editingPackage.currency_type === 'GEMS' ? 'تعداد جم پایه' : 'دلار پایه'}
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-bold block text-[11px] flex items-center justify-between">
                    <span>پاداش هدیه (بونوس):</span>
                    <span className="text-[9px] text-amber-400 font-bold">هدیه ویژه</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingPackage.bonus_amount || 0}
                    onChange={(e) => setEditingPackage({ ...editingPackage, bonus_amount: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-300 font-sport text-xs focus:border-indigo-500 focus:outline-none dir-ltr"
                  />
                  <span className="text-[9.5px] text-amber-400/90 block leading-tight">
                    علاوه بر مقدار اصلی، به حساب تیم واریز می‌شود.
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-bold block text-[11px]">
                    قیمت اصلی (تومان)*:
                  </label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    required
                    value={editingPackage.price_irr}
                    onChange={(e) => setEditingPackage({ ...editingPackage, price_irr: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-amber-400 font-sport font-bold text-xs focus:border-indigo-500 focus:outline-none dir-ltr"
                  />
                  <span className="text-[9.5px] text-slate-500 block">
                    قیمت عادی بدون تخفیف
                  </span>
                </div>
              </div>

              {/* Description and Sort Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-slate-300 font-bold block text-[11px]">
                    توضیحات / بنر تبلیغاتی (اختیاری):
                  </label>
                  <input
                    type="text"
                    value={editingPackage.description || ''}
                    onChange={(e) => setEditingPackage({ ...editingPackage, description: e.target.value })}
                    placeholder="مثال: پرفروش‌ترین بسته ماه / ۲۰٪ تخفیف ویژه"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-bold block text-[11px]">
                    ترتیب نمایش:
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingPackage.sort_order || 0}
                    onChange={(e) => setEditingPackage({ ...editingPackage, sort_order: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-sport text-xs focus:border-indigo-500 focus:outline-none dir-ltr"
                  />
                </div>
              </div>

              {/* Is Active Checkbox */}
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPackage.is_active !== false}
                  onChange={(e) => setEditingPackage({ ...editingPackage, is_active: e.target.checked })}
                  className="rounded border-slate-700 text-indigo-600 focus:ring-0 w-4 h-4 cursor-pointer"
                />
                <span className="text-slate-200 font-bold text-[11.5px]">
                  بسته فعال باشد (در فروشگاه کاربران نمایش داده شود)
                </span>
              </label>

              {/* Live Preview Card */}
              {(() => {
                const isGem = editingPackage.currency_type === 'GEMS';
                const baseAmt = Number(editingPackage.reward_amount || 0);
                const bonusAmt = Number(editingPackage.bonus_amount || 0);
                const totalAmt = baseAmt + bonusAmt;
                const activeTag = resolveItemTag(editingPackage);
                const isDisc = Boolean(editingPackage.has_discount && editingPackage.discount_price_irr);

                return (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950/40 border border-indigo-500/40 space-y-2.5 relative overflow-hidden">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-indigo-300 font-bold flex items-center gap-1.5">
                        <Sparkles size={12} className="text-amber-300" />
                        <span>پیش‌نمایش زنده کارت در فروشگاه:</span>
                      </span>
                      {activeTag && (
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-black ${activeTag.badgeClass}`}>
                          {activeTag.label}
                        </span>
                      )}
                    </div>

                    {isDisc && (
                      <div className="bg-amber-950/50 border border-amber-500/30 px-2.5 py-1 rounded-xl text-[10.5px] text-amber-300 font-bold flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Clock size={12} className="text-amber-400 animate-spin" />
                          <span>تخفیف ساعتی ویژه</span>
                        </span>
                        <span className="text-[10px] font-sport dir-ltr font-black text-amber-200">
                          ⏳ شمارش معکوس فعال
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between items-center bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${
                          isGem ? 'bg-cyan-950/80 border-cyan-500/40 text-cyan-400' : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400'
                        }`}>
                          {isGem ? <Gem size={20} className="animate-pulse" /> : <DollarSign size={20} />}
                        </div>
                        <div>
                          <strong className="text-white text-xs font-bold block">
                            {editingPackage.name || 'نام بسته'}
                          </strong>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="text-xs font-black font-sport dir-ltr text-white">
                              {isGem ? `+${baseAmt.toLocaleString('fa-IR')} 💎` : `+$${baseAmt.toLocaleString('fa-IR')}`}
                            </span>
                            {bonusAmt > 0 && (
                              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-lg font-black font-sport dir-ltr animate-pulse">
                                +{bonusAmt.toLocaleString('fa-IR')} هدیه 🎁
                              </span>
                            )}
                          </div>
                          {bonusAmt > 0 && (
                            <span className="text-[10px] text-emerald-400 font-bold block mt-0.5">
                              مجموع کل دریافتی: {isGem ? `${totalAmt.toLocaleString('fa-IR')} جم 💎` : `$${totalAmt.toLocaleString('fa-IR')} دلار`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        {isDisc ? (
                          <div className="space-y-0.5">
                            <span className="text-slate-500 line-through text-[10px] font-sport dir-ltr block">
                              {Number(editingPackage.price_irr || 0).toLocaleString('fa-IR')} تومان
                            </span>
                            <span className="text-emerald-400 font-black text-xs font-sport dir-ltr block bg-emerald-500/10 px-2 py-1 rounded-xl border border-emerald-500/30">
                              {Number(editingPackage.discount_price_irr || 0).toLocaleString('fa-IR')} تومان
                            </span>
                          </div>
                        ) : (
                          <span className="text-amber-400 font-black text-xs font-sport dir-ltr block bg-amber-500/10 px-2.5 py-1.5 rounded-xl border border-amber-500/30">
                            {Number(editingPackage.price_irr || 0).toLocaleString('fa-IR')} تومان
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingPackage(null)}
                  disabled={isSavingPackage}
                  className="w-1/3 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold cursor-pointer transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isSavingPackage}
                  className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 text-white font-black shadow-[0_0_15px_rgba(99,102,241,0.4)] hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isSavingPackage ? <RefreshCw size={14} className="animate-spin" /> : <Check size={16} />}
                  <span>{isSavingPackage ? 'در حال ذخیره‌سازی...' : editingPackage.id ? 'ذخیره تغییرات بسته' : 'ساخت و انتشار بسته'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>,
        document.body
      )}

      {/* ─────────────────────────────────────────────────────────────
          Admin Store Package Soft-Delete Confirmation Modal (createPortal)
      ────────────────────────────────────────────────────────────── */}
      {typeof document !== 'undefined' && deletingPackage && createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto font-sans dir-rtl">
          <div className="fixed inset-0" onClick={() => !isSavingPackage && setDeletingPackage(null)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            className="relative z-10 w-full max-w-sm my-auto glass-panel p-5 rounded-3xl border border-rose-500/50 space-y-4 text-xs bg-gradient-to-b from-[#0e1626] to-[#070b14] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-rose-400 border-b border-slate-800 pb-3">
              <div className="p-2 rounded-xl bg-rose-950/80 border border-rose-500/40">
                <Trash2 size={20} />
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">غیرفعال‌سازی بسته فروشگاه</h4>
                <span className="text-[10px] text-slate-400">حذف نرم و پنهان‌سازی از دید کاربران</span>
              </div>
            </div>

            <p className="text-slate-300 leading-relaxed text-xs">
              آیا از غیرفعال‌سازی بسته <strong className="text-white">«{deletingPackage.name}»</strong> اطمینان دارید؟
              این بسته از لیست فروشگاه کاربران خارج خواهد شد، اما تاریخچه تراکنش‌های گذشته محفوظ می‌ماند.
            </p>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeletingPackage(null)}
                disabled={isSavingPackage}
                className="w-1/2 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 font-bold cursor-pointer transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleDeletePackageConfirm}
                disabled={isSavingPackage}
                className="w-1/2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black shadow-[0_0_15px_rgba(225,29,72,0.4)] cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                {isSavingPackage ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>{isSavingPackage ? 'در حال حذف...' : 'تایید غیرفعال‌سازی'}</span>
              </button>
            </div>
          </motion.div>
        </div>,
        document.body
      )}



      {/* Coach Submitted Lineup & Tactics Inspection Modal */}
      <MatchLineupDetailModal
        isOpen={Boolean(lineupModalMatch)}
        onClose={() => setLineupModalMatch(null)}
        match={lineupModalMatch}
        defaultSide={lineupModalDefaultSide}
      />

      {/* Smart Real-Time Knockout Penalty Shootout Modal */}
      {showPenaltyModal && selectedLiveMatch && (
        <PenaltyShootoutModal
          isOpen={showPenaltyModal}
          onClose={() => setShowPenaltyModal(false)}
          match={selectedLiveMatch}
          onSave={async (homePen, awayPen) => {
            try {
              await adminApi.recordCupPenaltyShootout(selectedLiveMatch.id, {
                home_penalties: homePen,
                away_penalties: awayPen,
              });
              showNotification(`ضربات پنالتی (${homePen} - ${awayPen}) با موفقیت ذخیره شد.`);
              fetchLiveMatchState(selectedLiveMatch.id);
              loadCupMatches(selectedCupTournamentId);
            } catch (err) {
              showNotification(err.response?.data?.error || 'خطا در ذخیره پنالتی‌ها', 'error');
            }
          }}
          onConclude={async (homePen, awayPen) => {
            try {
              await adminApi.recordCupPenaltyShootout(selectedLiveMatch.id, {
                home_penalties: homePen,
                away_penalties: awayPen,
              });
              await handleRefereeControlAction('CONCLUDE_FULL_TIME');
              showNotification('مسابقه با ثبت رسمی نتیجه پنالتی به پایان رسید و برنده صعود کرد 🏆', 'success');
              setShowPenaltyModal(false);
              fetchLiveMatchState(selectedLiveMatch.id);
              loadCupMatches(selectedCupTournamentId);
              if (selectedCupTournamentId) fetchCupBracket(selectedCupTournamentId);
            } catch (err) {
              showNotification(err.response?.data?.error || 'خطا در ثبت پایان بازی با پنالتی', 'error');
            }
          }}
        />
      )}

      {/* Smart Real-Time PES 2021 Match Stats & Player Ratings Modal */}
      {showPesStatsModal && selectedLiveMatch && (
        <PesMatchStatsModal
          isOpen={showPesStatsModal}
          onClose={() => setShowPesStatsModal(false)}
          match={selectedLiveMatch}
          homePlayers={deskRatingsHome}
          awayPlayers={deskRatingsAway}
          onSaved={(updatedPlayers) => {
            const updatedMap = new Map((updatedPlayers || []).map((p) => [p.player_id, p]));
            setDeskRatingsHome((prev) =>
              (prev || []).map((p) => {
                const u = updatedMap.get(p.player_id);
                return u ? { ...p, rating: u.rating, minutes_played: u.minutes_played, detailed_stats: u.detailed_stats } : p;
              })
            );
            setDeskRatingsAway((prev) =>
              (prev || []).map((p) => {
                const u = updatedMap.get(p.player_id);
                return u ? { ...p, rating: u.rating, minutes_played: u.minutes_played, detailed_stats: u.detailed_stats } : p;
              })
            );
            showNotification('آمار و نمرات بازیکنان با الگوریتم هوشمند PES بروزرسانی شد ⭐');
            if (selectedLiveMatch?.id) {
              fetchLiveMatchState(selectedLiveMatch.id);
            }
          }}
        />
      )}
    </div>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
