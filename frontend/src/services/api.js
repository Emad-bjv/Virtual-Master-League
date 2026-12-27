import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// In-Memory SWR Cache Storage for Ultra-Fast Tab Switching
const requestCache = new Map();

export const clearApiCache = (pattern) => {
  if (!pattern) {
    requestCache.clear();
    return;
  }
  for (const key of requestCache.keys()) {
    if (key.includes(pattern)) requestCache.delete(key);
  }
};

export const cachedGet = async (url, config = {}, ttlMs = 25000) => {
  const cacheKey = `${url}?${JSON.stringify(config.params || {})}`;
  const cached = requestCache.get(cacheKey);
  const now = Date.now();

  if (cached && (now - cached.timestamp < ttlMs)) {
    return cached.promise;
  }

  const promise = api.get(url, config).then((res) => {
    if (requestCache.get(cacheKey)?.promise === promise) {
      requestCache.set(cacheKey, { timestamp: Date.now(), promise: Promise.resolve(res) });
    }
    return res;
  }).catch((err) => {
    if (requestCache.get(cacheKey)?.promise === promise) requestCache.delete(cacheKey);
    return Promise.reject(err);
  });

  requestCache.set(cacheKey, { timestamp: now, promise });
  return promise;
};

// Request Interceptor: Attach JWT Bearer token if available (skip for auth login endpoints)
api.interceptors.request.use(
  (config) => {
    const isAuthLogin = config.url && (config.url.includes('/users/auth/login'));
    if (!isAuthLogin) {
      const token = localStorage.getItem('vml_token') || localStorage.getItem('access_token');
      if (token && token !== 'null' && token !== 'undefined') {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    // Allow Axios & Browser to properly set multipart/form-data with boundary when data is FormData
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Catch HTTP 401 Unauthorized & Bust Stale Cache on Mutations
api.interceptors.response.use(
  (response) => {
    // Invalidate related cache segments whenever a write operation succeeds
    const method = response.config?.method?.toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      const url = response.config?.url || '';
      if (url.includes('/teams/')) clearApiCache('/teams/');
      if (url.includes('/players/')) clearApiCache('/players/');
      if (url.includes('/market/')) clearApiCache('/market/');
      if (url.includes('/users/')) clearApiCache('/users/');
      if (url.includes('/matches/')) clearApiCache('/matches/standings');
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('vml_token');
      localStorage.removeItem('vml_refresh_token');
      requestCache.clear();
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (username, password) => api.post('/users/auth/login/', { username, password }),
  getProfile: () => cachedGet('/users/me/', {}, 30000),
  updateProfile: (data) => api.patch('/users/me/', data),
  getLeaderboard: () => cachedGet('/users/leaderboard/', {}, 45000),
};

export const teamApi = {
  getTeams: () => cachedGet('/teams/', {}, 45000),
  getTeam: (teamId) => cachedGet(`/teams/${teamId}/`, {}, 25000),
  updateGameplan: (teamId, players) =>
    api.post(`/teams/${teamId}/update_gameplan/`, players),
  submitGameplan: (teamId, payload, matchId) =>
    api.post(`/teams/${teamId}/submit_gameplan/`, { ...payload, ...(matchId ? { match_id: matchId } : {}) }),
  getGameplan: (teamId, matchId) =>
    api.get(`/teams/${teamId}/submit_gameplan/`, { params: matchId ? { match_id: matchId } : {} }),
  upgradeFacility: (teamId, facilityName) =>
    api.post(`/teams/${teamId}/upgrade_facility/`, { facility: facilityName }),
};

export const playerApi = {
  getPlayers: (params) => api.get('/players/', { params }),
  getPlayer: (id) => api.get(`/players/${id}/`),
  recoverStamina: (id) => api.post(`/players/${id}/recover_stamina/`),
  healInjury: (id) => api.post(`/players/${id}/heal_injury/`),
  gemBoost: (id) => api.post(`/players/${id}/gem_boost/`),
  updateMarketValue: (id, marketValue) => api.post(`/players/${id}/update_market_value/`, { market_value: marketValue }),
  manualTransfer: (payload) => api.post('/players/manual_transfer/', payload),
  uploadPhoto: (id, formData) => api.post(`/players/${id}/upload_photo/`, formData),
  resetPhoto: (id) => api.post(`/players/${id}/reset_photo/`),
  fullUpdate: (id, data) => api.patch(`/players/${id}/full_update/`, data),
  getDuplicates: () => api.get('/players/duplicates/'),
  mergeDuplicates: (data) => api.post('/players/merge_duplicates/', data),
  deleteDuplicate: (playerId) => api.post('/players/delete_duplicate/', { player_id: playerId }),
  initializeBaseTeams: () => api.post('/players/initialize_base_teams/'),
  getSkills: (id, role) => api.get(`/players/${id}/skills/`, { params: { role } }),
  upgradeSkill: (id, skillKey, role) => api.post(`/players/${id}/upgrade_skill/`, { skill_key: skillKey, role }),
  getPESSkillsOverview: (teamId) => api.get('/players/pes_skills_overview/', { params: { team_id: teamId } }),
  markPESSkillApplied: (playerId, skillKey, allSkills = false) => api.post('/players/mark_pes_skill_applied/', { player_id: playerId, skill_key: skillKey, all_skills: allSkills }),
  markPESOvrApplied: (playerId, applied = true) => api.post('/players/mark_pes_ovr_applied/', { player_id: playerId, applied }),
  updatePlayerOVR: (playerId, overall) => api.post('/players/update_player_ovr/', { player_id: playerId, overall }),
  resetPlayerBoosts: (playerId, resetMode = 'ALL') => api.post(`/players/${playerId}/reset_boosts/`, { reset_mode: resetMode }),
  resetTeamBoosts: (teamId, resetMode = 'ALL') => api.post('/players/reset_team_boosts/', { team_id: teamId, reset_mode: resetMode }),
};

export const transferApi = {
  getMarketListings: () => api.get('/transfers/market/'),
  createListing: (data) => api.post('/transfers/list/', data),
  buyDirect: (data) => api.post('/transfers/buy/', data),
  placeBid: (data) => api.post('/transfers/bid/', data),
  getHistory: () => api.get('/transfers/history/'),
  // Negotiation Hub Endpoints
  getLeagueTeams: () => api.get('/transfers/league-teams/'),
  getFreeAgents: () => api.get('/transfers/free-agents/'),
  signFreeAgent: (playerId) => api.post(`/transfers/free-agents/${playerId}/sign/`),
  createOffer: (data) => api.post('/transfers/offers/', data),
  getInbox: () => api.get('/transfers/inbox/'),
  actionOffer: (offerId, action, data = {}) => api.post(`/transfers/offers/${offerId}/${action}/`, data),
  releasePlayer: (playerId) => api.post(`/transfers/players/${playerId}/release/`),
  getLogs: (params) => api.get('/transfers/logs/', { params }),
  getAudit: (teamId) => api.get('/transfers/audit/', { params: teamId ? { team_id: teamId } : {} }),
  rollbackTransfer: (data) => api.post('/transfers/rollback/', data),
  getMarketStatus: () => api.get('/transfers/market-status/'),
  updateMarketStatus: (data) => api.post('/transfers/market-status/', data),
};

export const economyApi = {
  getPackages: (params) => api.get('/economy/store/packages/', { params }),
  getCardInfo: () => api.get('/economy/payment/card-info/'),
  createPaymentRequest: (data) => api.post('/economy/payment/create/', data),
  uploadReceipt: (paymentId, formData) => api.post(`/economy/payment/${paymentId}/upload-receipt/`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMyPaymentRequests: () => api.get('/economy/payment/my-requests/'),
  getTransactionHistory: () => api.get('/economy/transactions/history/'),
  getRevenueBreakdown: (teamId) => api.get(`/economy/teams/${teamId}/revenue-breakdown/`),
  adminGetPaymentRequests: (params) => api.get('/economy/payment/admin-list/', { params }),
  adminReviewPayment: (paymentId, data) => api.post(`/economy/payment/${paymentId}/admin-review/`, data),
  adminGetAllPackages: (params) => api.get('/economy/admin/packages/', { params }),
  adminCreatePackage: (data) => api.post('/economy/admin/packages/', data),
  adminUpdatePackage: (id, data) => api.patch(`/economy/admin/packages/${id}/`, data),
  adminDeletePackage: (id) => api.delete(`/economy/admin/packages/${id}/`),
  adminTogglePackage: (id) => api.post(`/economy/admin/packages/${id}/toggle/`),
  getMassRewards: () => api.get('/economy/admin/mass-reward/'),
  sendMassReward: (payload) => api.post('/economy/admin/mass-reward/', payload),
};

export const gachaApi = {
  getPacks: (arg) => {
    const params = typeof arg === 'object' && arg !== null ? arg : (arg ? { team_id: arg } : {});
    return api.get('/gacha/packs/', { params });
  },
  openPack: (data) => api.post('/gacha/open/', data),
  pickCard: (data) => api.post('/gacha/pick/', data),
  getActiveSession: () => api.get('/gacha/active-session/'),
  expireSession: (sessionId) => api.post('/gacha/expire-session/', { session_id: sessionId }),
  getPity: (teamId) => api.get(`/gacha/pity/${teamId}/`),
  adminGetPacks: () => api.get('/gacha/admin/packs/'),
  adminSavePack: (data) => api.post('/gacha/admin/packs/', data),
  adminCreatePack: (formData) => api.post('/gacha/admin/packs/', formData),
  adminUpdatePack: (id, formData) => api.put(`/gacha/admin/packs/${id}/`, formData),
  adminDeletePack: (packId) => api.delete(`/gacha/admin/packs/${packId}/`),
  adminGetPackPlayers: (packId) => api.get(`/gacha/admin/packs/${packId}/players/`),
  adminAddPackPlayer: (packId, formData) => api.post(`/gacha/admin/packs/${packId}/players/`, formData),
  adminUpdatePackPlayer: (packId, playerId, formData) => api.patch(`/gacha/admin/packs/${packId}/players/${playerId}/`, formData),
  adminBulkUploadPackPlayers: (packId, data) => api.post(`/gacha/admin/packs/${packId}/players/bulk/`, data),
  adminDeletePackPlayer: (packId, playerId) => api.delete(`/gacha/admin/packs/${packId}/players/${playerId}/`),
  adminReturnPackPlayer: (packId, playerId) => api.post(`/gacha/admin/packs/${packId}/players/${playerId}/return/`),
  adminReturnAllPackPlayers: (packId) => api.post(`/gacha/admin/packs/${packId}/players/return-all/`),
  adminGetPackLoyaltyPity: (packId) => api.get(`/gacha/admin/packs/${packId}/loyalty-pity/`),
  adminManagePackLoyaltyPity: (packId, data) => api.post(`/gacha/admin/packs/${packId}/loyalty-pity/`, data),
  adminGetPackSessions: (params) => api.get('/gacha/admin/sessions/', { params }),
};

export const adminApi = {
  getOverviewStats: () => api.get('/admin/overview-stats/'),
  getMatches: (params) => cachedGet('/matches/admin-list/', { params }, 20000),
  createMatch: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin-create/', data); },
  updateMatch: (matchId, data) => { clearApiCache('/matches/'); return api.post(`/matches/${matchId}/admin-update/`, data); },
  updatePlayer: (data) => api.post('/teams/admin_update_player/', data),
  overrideFacility: (data) => api.post('/teams/admin_override_facility/', data),
  adjustBudget: (data) => api.post('/teams/admin_adjust_budget/', data),
  registerCoach: (data) => api.post('/teams/admin_register_coach/', data),
  getAuditLogs: () => api.get('/admin/audit-logs/'),
  // System Settings & Feature Flags Control Center
  getFeatureFlags: () => api.get('/admin/feature-flags/'),
  updateFeatureFlags: (data) => api.patch('/admin/feature-flags/', data),
  getSystemSettings: () => api.get('/admin/system-settings/'),
  updateSystemSettings: (data) => api.patch('/admin/system-settings/', data),
  executeReset: (action, confirmation) => { clearApiCache('/matches/'); return api.post(`/admin/reset/${action}/`, { confirmation }); },

  // League & Cup Tournament Management
  getLeagueInfo: () => cachedGet('/matches/admin/league/configure/', {}, 20000),
  toggleTournamentStatus: (tournamentId, isActive) => { clearApiCache('/matches/'); return api.post(`/matches/admin/tournaments/${tournamentId}/toggle-status/`, isActive !== undefined ? { is_active: isActive } : {}); },
  configureLeague: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/league/configure/', data); },
  resetLeague: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/league/reset/', data); },
  gameweekAction: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/gameweek-action/', data); },
  getCups: () => cachedGet('/matches/admin/cups/', {}, 25000),
  createCup: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/cups/', data); },
  deleteCup: (cupId) => { clearApiCache('/matches/'); return api.delete(`/matches/admin/cups/${cupId}/`); },
  resetCup: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/cups/reset/', data); },
  getCupBracket: (tournamentId) => cachedGet(`/matches/admin/cups/${tournamentId}/bracket/`, {}, 25000),
  advanceCupWinner: (matchId) => { clearApiCache('/matches/'); return api.post(`/matches/admin/cups/${matchId}/advance/`); },
  syncCupWithLeague: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/sync-cup-league/', data); },
  forfeitMatch: (matchId, data) => { clearApiCache('/matches/'); return api.post(`/matches/${matchId}/forfeit/`, data); },
  recordCupPenaltyShootout: (matchId, data) => { clearApiCache('/matches/'); return api.post(`/matches/${matchId}/control/`, { action: 'RECORD_PENALTY_SHOOTOUT', ...data }); },
  startExtraTime: (matchId, data = {}) => { clearApiCache('/matches/'); return api.post(`/matches/${matchId}/control/`, { action: 'START_EXTRA_TIME', ...data }); },
  startPenalties: (matchId, data = {}) => { clearApiCache('/matches/'); return api.post(`/matches/${matchId}/control/`, { action: 'START_PENALTIES', ...data }); },

  // Standings Management & Penalty Points
  manualEditStanding: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/standings/manual-edit/', data); },
  applyStandingPenalty: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/standings/apply-penalty/', data); },
  recalculateStandings: (data = {}) => { clearApiCache('/matches/'); return api.post('/matches/admin/standings/recalculate/', data); },

  // Battle Royale Tournament Management
  getBattleRoyaleTournaments: () => cachedGet('/matches/admin/battle-royale/', {}, 20000),
  createBattleRoyale: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/battle-royale/', data); },
  deleteBattleRoyale: (tournamentId) => { clearApiCache('/matches/'); return api.delete(`/matches/admin/battle-royale/${tournamentId}/`); },
  resetBattleRoyale: (data) => { clearApiCache('/matches/'); return api.post('/matches/admin/battle-royale/reset/', data); },
  getBattleRoyaleBracket: (tournamentId) => cachedGet(`/matches/admin/battle-royale/${tournamentId}/bracket/`, {}, 20000),
  advanceBattleRoyaleWinner: (matchId, data = {}) => { clearApiCache('/matches/'); return api.post(`/matches/admin/battle-royale/${matchId}/advance/`, data); },
};

export const battleRoyaleApi = {
  getActive: () => api.get('/matches/battle-royale/active/'),
  getBracket: (tournamentId) => cachedGet(`/matches/battle-royale/${tournamentId}/bracket/`, {}, 20000),
  getSchedule: (tournamentId) => cachedGet(`/matches/battle-royale/${tournamentId}/schedule/`, {}, 20000),
};

export const coreApi = {
  getPublicFeatureFlags: () => cachedGet('/core/feature-flags/', {}, 60000),
  getGlobalSettings: () => cachedGet('/core/settings/', {}, 60000),
};


export const matchApi = {
  getGameweeksStatus: () => cachedGet('/matches/gameweeks-status/', {}, 20000),
  getLiveMatchContext: (teamId) => api.get('/matches/live-context/', { params: teamId ? { team_id: teamId } : {} }),
  getMatchLiveState: (matchId) => api.get(`/matches/${matchId}/live-state/`),
  controlMatch: (matchId, payload) => api.post(`/matches/${matchId}/control/`, payload),
  getUpcomingMatches: () => api.get('/matches/upcoming/'),
  getMatchHistory: () => api.get('/matches/history/'),
  getLeagueStandings: (config) => cachedGet('/matches/standings/', config, 25000),
  getTournamentStandings: (tournamentId) => cachedGet(`/tournaments/${tournamentId}/standings/`, {}, 25000),
  getMatchDetail: (matchId) => api.get(`/matches/${matchId}/detail/`),
  getTeamMatchHistory: (teamId) => api.get(`/teams/${teamId}/match-history/`),
  getTeamSchedule: (teamId, params) => api.get(`/teams/${teamId}/schedule/`, { params }),
  getLeagueSchedule: (params) => api.get('/matches/schedule/', { params }),
  generateFixtures: (data) => api.post('/matches/generate-fixtures/', data),
  recordEvent: (matchId, payload) => api.post(`/matches/${matchId}/event/`, payload),
  applySubstitution: (matchId, payload) => api.post(`/matches/${matchId}/substitute/`, payload),
  updateStatus: (matchId, payload) => api.post(`/matches/${matchId}/status/`, payload),
  submitTeamStats: (matchId, payload) => api.post(`/matches/${matchId}/team-stats/`, payload),
  submitPlayerRatings: (matchId, payload) => api.post(`/matches/${matchId}/player-ratings/`, payload),
  updateLiveTactics: (payload) => api.post(`/matches/live-tactics-update/`, payload),
  deleteEvent: (matchId, eventId) => api.post(`/matches/${matchId}/control/`, { action: 'DELETE_EVENT', event_id: eventId }),
  approveSubRequest: (matchId, requestId) => api.post(`/matches/${matchId}/control/`, { action: 'APPROVE_SUB_REQUEST', request_id: requestId }),
  updateLiveTelemetryStats: (matchId, stats) => api.post(`/matches/${matchId}/control/`, { action: 'UPDATE_TEAM_STATS', stats }),
  syncMatchClock: (matchId, minute, stoppageTime, isRunning) => api.post(`/matches/${matchId}/control/`, { action: 'SYNC_CLOCK', minute, stoppage_time: stoppageTime, is_running: isRunning }),
  submitInGameChanges: (matchId, payload) => api.post(`/matches/${matchId}/in-game-changes/`, payload),
  getInGameChanges: (matchId, teamId) => api.get(`/matches/${matchId}/in-game-changes/list/`, { params: { team_id: teamId } }),
  applyInGameChange: (matchId, changeId) => api.post(`/matches/${matchId}/in-game-changes/${changeId}/apply/`),
  rejectInGameChange: (matchId, changeId) => api.post(`/matches/${matchId}/in-game-changes/${changeId}/reject/`),
  updateAttitudeLevel: (matchId, payload) => api.post(`/matches/${matchId}/attitude/`, payload),
};

export const notificationApi = {
  getInbox: (params) => api.get('/notifications/inbox/', { params }),
  markAsRead: (id) => api.post(`/notifications/${id}/read/`),
  dismissNotification: (id) => api.post(`/notifications/${id}/dismiss/`),
};

export const seasonPassApi = {
  getStatus: () => api.get('/season-pass/status/'),
  claimTask: (taskProgressId) => api.post('/season-pass/claim-task/', { task_progress_id: taskProgressId }),
  claimLevel: (level) => api.post('/season-pass/claim-level/', { level }),
  purchaseVip: () => api.post('/season-pass/purchase-vip/'),
  // Admin Methods
  getAdminOverview: () => api.get('/season-pass/admin-overview/'),
  adminSeedLevels: () => api.post('/season-pass/admin-seed-levels/'),
  adminSeedTasks: () => api.post('/season-pass/admin-seed-tasks/'),
  adminAutoAssignLegends: () => api.post('/season-pass/admin-auto-assign-legends/'),
  adminAssignLegend: (data) => api.post('/season-pass/admin-assign-legend/', data),
  adminSaveLevel: (data) => api.post('/season-pass/admin-save-level/', data),
  adminBatchConfigureLevels: (data) => api.post('/season-pass/admin-batch-configure-levels/', data),
  adminResetTeamPass: (data) => api.post('/season-pass/admin-reset-team-pass/', data),
  adminResetAllTeamPasses: () => api.post('/season-pass/admin-reset-all-team-passes/'),
};

export const pesTransferApi = {
  getOverview: () => api.get('/teams/admin/pes-transfers/overview/'),
  getClubDetail: (teamId) => api.get(`/teams/admin/pes-transfers/club/${teamId}/`),
  toggleApplied: (data) => api.post('/teams/admin/pes-transfers/toggle-applied/', data),
  syncStatus: () => api.post('/teams/admin/pes-transfers/sync-status/'),
};

export const disciplinaryApi = {
  getOverview: () => api.get('/teams/admin/disciplinary/overview/'),
  getRecords: (params) => api.get('/teams/admin/disciplinary/records/', { params }),
  issuePenalty: (data) => api.post('/teams/admin/disciplinary/issue/', data),
  revokePenalty: (penaltyId, data) => api.post(`/teams/admin/disciplinary/${penaltyId}/revoke/`, data),
  updatePenalty: (penaltyId, data) => api.post(`/teams/admin/disciplinary/${penaltyId}/update/`, data),
  getTeamPenalties: (teamId) => api.get(`/teams/${teamId}/penalties/`),
  getMyPenalties: () => api.get('/teams/my-penalties/'),
};

export const newsApi = {
  getNews: (params) => api.get('/news/', { params }),
  getNewsDetail: (id) => api.get(`/news/${id}/`),
  reactToNews: (id, reaction_type) => api.post(`/news/${id}/react/`, { reaction_type }),
  getAdminNews: (params) => api.get('/news/admin-feed/', { params }),
  createAdminNews: (data) => api.post('/news/admin-feed/', data),
  updateAdminNews: (id, data) => api.patch(`/news/admin-feed/${id}/`, data),
  deleteAdminNews: (id) => api.delete(`/news/admin-feed/${id}/`),
  backfillNews: (limit = 25) => api.post('/news/admin-feed/backfill/', { limit }),
};

export default api;


