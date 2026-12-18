import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  ShieldCheck, 
  Smartphone, 
  Send, 
  MessageCircle, 
  Flame, 
  Clock, 
  ChevronRight, 
  Gift, 
  CreditCard, 
  BookOpen, 
  Menu, 
  X, 
  Wifi, 
  WifiOff, 
  DownloadCloud,
  Star,
  Zap,
  Play,
  Youtube,
  Loader2,
  PlusCircle,
  Settings
} from 'lucide-react';

interface Match {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  time: string;
  status: 'LIVE' | 'HT' | 'FT' | 'UPCOMING';
  minute?: string;
  league: string;
  odds: { home: string; draw: string; away: string };
}

interface AdminMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  matchTime: string;
  prediction: string;
  confidence: number;
  matchDate: string; // YYYY-MM-DD
}

const OFFICIAL_LINK = "https://reffpa.com/L?tag=d_1563989m_97c_&site=1563989&ad=97";
const WEBSITE_LINK = "https://kicknight.netlify.app/";
const PROMO_CODE = "CNC92";
const APK_URL = "https://github.com/hsatnaing43-code/KickNight7/releases/download/v1.0.3/app-debug.apk";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('All Live');
  const [moreLeaguesOpen, setMoreLeaguesOpen] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin Mode & PIN State
  const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('kicknight_is_admin') === 'true');
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [showAdminMenu, setShowAdminMenu] = useState(false);
  const [titleTapCount, setTitleTapCount] = useState(0);

  // Admin Match State & LocalStorage
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingMatch, setEditingMatch] = useState<AdminMatch | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [adminMatches, setAdminMatches] = useState<AdminMatch[]>(() => {
    try {
      const saved = localStorage.getItem('kicknight_admin_matches');
      const todayStr = new Date().toISOString().split('T')[0];
      return saved ? JSON.parse(saved) : [
        { id: '1', homeTeam: 'Manchester United', awayTeam: 'Chelsea', league: 'EPL', matchTime: '22:00', prediction: 'Man Utd အနိုင် & Over 2.5', confidence: 95, matchDate: todayStr },
        { id: '2', homeTeam: 'Real Madrid', awayTeam: 'Barcelona', league: 'La Liga', matchTime: '01:30', prediction: 'Both Teams to Score (BTTS)', confidence: 92, matchDate: todayStr },
        { id: '3', homeTeam: 'AC Milan', awayTeam: 'Inter Milan', league: 'Serie A', matchTime: '02:45', prediction: 'Inter Milan အနိုင်', confidence: 90, matchDate: todayStr },
      ];
    } catch {
      return [];
    }
  });

  // Form state
  const [formHome, setFormHome] = useState('');
  const [formAway, setFormAway] = useState('');
  const [formLeague, setFormLeague] = useState('EPL');
  const [formTime, setFormTime] = useState('21:30');
  const [formPrediction, setFormPrediction] = useState('');
  const [formConfidence, setFormConfidence] = useState('95');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const moreLeaguesList = [
    'Serie A', 'Bundesliga', 'Ligue 1', 
    'J1 League', 'K League 1', 'Thai League 1', 
    'Chinese Super League', 'UAE Pro League', 
    'Malaysia Super League', 'A-League', 
    'Championship', 'Eredivisie'
  ];

  useEffect(() => {
    try {
      localStorage.setItem('kicknight_admin_matches', JSON.stringify(adminMatches));
    } catch (e) {
      console.error(e);
    }
  }, [adminMatches]);

  // Check secret URL param or hash on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1' || window.location.hash === '#admin') {
      setShowPinModal(true);
    }
  }, []);

  // Fetch ESPN Public API for real live scores with strict validation and no mock fallback
  const fetchScores = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent('https://site.api.espn.com/apis/site/v2/sports/soccer/scoreboard'));
      const text = await res.text();
      if (!text || text.trim().startsWith('<')) {
        throw new Error('Invalid JSON response');
      }
      const data = JSON.parse(text);
      if (data && data.events && data.events.length > 0) {
        const parsed: Match[] = data.events.map((ev: any) => {
          const comp = ev.competitions[0];
          const home = comp.competitors.find((c: any) => c.homeAway === 'home') || comp.competitors[0];
          const away = comp.competitors.find((c: any) => c.homeAway === 'away') || comp.competitors[1];
          const statusType = ev.status.type.state; // 'pre', 'in', 'post'
          let status: 'LIVE' | 'HT' | 'FT' | 'UPCOMING' = 'UPCOMING';
          if (statusType === 'in') {
            status = ev.status.type.detail?.includes('Half') || ev.status.type.description?.includes('Half') ? 'HT' : 'LIVE';
          } else if (statusType === 'post') {
            status = 'FT';
          }

          let leagueName = ev.league?.name || comp.league?.name || 'International';
          if (leagueName.includes('Premier League') && !leagueName.includes('Scottish') && !leagueName.includes('Malaysia')) leagueName = 'EPL';
          else if (leagueName.includes('La Liga') || leagueName.includes('Primera')) leagueName = 'La Liga';
          else if (leagueName.includes('Champions League') && !leagueName.includes('AFC')) leagueName = 'UCL';
          else if (leagueName.includes('AFC')) leagueName = 'AFC CL';
          else if (leagueName.includes('Saudi')) leagueName = 'Saudi Pro League';
          else if (leagueName.includes('Serie A')) leagueName = 'Serie A';
          else if (leagueName.includes('Bundesliga')) leagueName = 'Bundesliga';
          else if (leagueName.includes('Ligue 1')) leagueName = 'Ligue 1';
          else if (leagueName.includes('J1')) leagueName = 'J1 League';
          else if (leagueName.includes('K League')) leagueName = 'K League 1';
          else if (leagueName.includes('Thai')) leagueName = 'Thai League 1';
          else if (leagueName.includes('Chinese')) leagueName = 'Chinese Super League';
          else if (leagueName.includes('UAE')) leagueName = 'UAE Pro League';
          else if (leagueName.includes('Malaysia')) leagueName = 'Malaysia Super League';
          else if (leagueName.includes('A-League')) leagueName = 'A-League';
          else if (leagueName.includes('Championship')) leagueName = 'Championship';
          else if (leagueName.includes('Eredivisie')) leagueName = 'Eredivisie';

          return {
            id: ev.id,
            homeTeam: home.team.displayName || home.team.name,
            awayTeam: away.team.displayName || away.team.name,
            homeScore: parseInt(home.score || '0', 10),
            awayScore: parseInt(away.score || '0', 10),
            time: ev.status.displayClock || ev.status.type.shortDetail || '00\'',
            status,
            minute: ev.status.displayClock || ev.status.type.detail,
            league: leagueName,
            odds: { home: (1.5 + Math.random() * 1.5).toFixed(2), draw: (3.0 + Math.random() * 1.0).toFixed(2), away: (1.8 + Math.random() * 2.0).toFixed(2) }
          };
        });
        setMatches(parsed);
      } else {
        setMatches([]);
      }
    } catch (_err) {
      setMatches([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    setIsInstalled(isStandalone);

    fetchScores();
    const interval = setInterval(fetchScores, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      clearInterval(interval);
    };
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    triggerToast(`Copy ကူးပြီးပါပြီ ✓ (${label})`);
  };

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      triggerToast('ဘရောက်ဇာ မီနူးမှ "Add to Home Screen" ဖြင့် တင်သွင်းနိုင်ပါသည်။');
    }
  };

  const handleTitleTap = () => {
    setTitleTapCount(prev => {
      const next = prev + 1;
      if (next >= 5) {
        setShowPinModal(true);
        return 0;
      }
      return next;
    });
  };

  const handleAdminClick = () => {
    if (isAdmin) {
      setShowAdminMenu(true);
    } else {
      setShowPinModal(true);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '9966') {
      setIsAdmin(true);
      sessionStorage.setItem('kicknight_is_admin', 'true');
      setShowPinModal(false);
      setPinInput('');
      triggerToast('Admin Mode activated ✓');
    } else {
      triggerToast('PIN နံပါတ် မှားယွင်းနေပါသည်။ (PIN: 9966)');
      setPinInput('');
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    sessionStorage.removeItem('kicknight_is_admin');
    setShowAdminMenu(false);
    setShowAdminModal(false);
    triggerToast('Admin Mode logged out successfully.');
  };

  const handleOpenEdit = (match: AdminMatch) => {
    setEditingMatch(match);
    setFormHome(match.homeTeam);
    setFormAway(match.awayTeam);
    setFormLeague(match.league);
    setFormTime(match.matchTime);
    setFormPrediction(match.prediction);
    setFormConfidence(match.confidence.toString());
    setFormDate(match.matchDate);
    setShowAdminModal(true);
  };

  const handleDeleteMatch = (id: string) => {
    if (confirm('ဤပွဲစဥ်ကို ဖျက်ရန် သေချာပါသလား?')) {
      setAdminMatches(prev => prev.filter(m => m.id !== id));
      triggerToast('ပွဲစဥ်ကို ဖျက်ပြီးပါပြီ ✓');
    }
  };

  const handleSaveAdminMatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formHome || !formAway || !formPrediction) {
      triggerToast('အချက်အလက်များ အပြည့်အစုံ ဖြည့်သွင်းပါ။');
      return;
    }
    if (editingMatch) {
      setAdminMatches(prev => prev.map(m => m.id === editingMatch.id ? {
        ...m,
        homeTeam: formHome,
        awayTeam: formAway,
        league: formLeague,
        matchTime: formTime,
        prediction: formPrediction,
        confidence: parseInt(formConfidence, 10) || 90,
        matchDate: formDate,
      } : m));
      setEditingMatch(null);
      triggerToast('ပွဲစဥ်ကို ပြင်ဆင်ပြီးပါပြီ ✓');
    } else {
      const newMatch: AdminMatch = {
        id: Date.now().toString(),
        homeTeam: formHome,
        awayTeam: formAway,
        league: formLeague,
        matchTime: formTime,
        prediction: formPrediction,
        confidence: parseInt(formConfidence, 10) || 90,
        matchDate: formDate,
      };
      setAdminMatches(prev => [newMatch, ...prev]);
      triggerToast('ပွဲစဉ် အောင်မြင်စွာ ထည့်သွင်းပြီးပါပြီ ✓');
    }
    setFormHome('');
    setFormAway('');
    setFormPrediction('');
    setShowAdminModal(false);
  };

  const filteredMatches = matches.filter(m => {
    const isGenuinelyLive = m.status === 'LIVE' || m.status === 'HT';
    if (!isGenuinelyLive) return false;

    if (activeTab === 'All Live') return true;
    return m.league === activeTab;
  });

  const todayMatches = adminMatches.filter(m => m.matchDate === selectedDate);

  return (
    <div className="min-h-screen bg-[#060d1f] text-[#eef3ff] flex flex-col items-center">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 z-50 bg-[#86d9ff] text-[#060d1f] px-5 py-3 rounded-xl font-bold shadow-2xl flex items-center gap-2 animate-bounce">
          <Check className="w-5 h-5" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="w-full bg-amber-600 text-white text-center py-1.5 text-xs font-semibold flex items-center justify-center gap-2 sticky top-0 z-50">
          <WifiOff className="w-4 h-4 animate-pulse" />
          <span>အင်တာနက်ချိတ်ဆက်မှု ပြတ်တောက်နေပါသည် (Offline Mode)</span>
        </div>
      )}

      {/* Main Container max-w-[820px] */}
      <div className="w-full max-w-[820px] flex flex-col min-h-screen border-x border-[#a6c7ff15] shadow-2xl relative">

        {/* Sticky Header */}
        <header className="sticky top-0 z-40 bg-[#060d1f]/90 backdrop-blur-md border-b border-[#a6c7ff26] px-4 py-3 flex items-center justify-between">
          <div 
            onClick={handleTitleTap}
            className="flex items-center gap-2.5 cursor-pointer select-none"
            title="KICK NIGHT (Tap 5 times for secret admin)"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-[#86d9ff] flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Trophy className="w-5 h-5 text-[#060d1f]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-[#eef3ff]">
                KICK <span className="text-[#86d9ff]">NIGHT</span>
              </span>
              <div className="text-[10px] text-[#ffd578] font-semibold uppercase tracking-wider">x 1xBet Myanmar</div>
            </div>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-3">
            {isAdmin && (
              <button 
                onClick={handleAdminClick}
                className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition shadow"
              >
                <PlusCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>+ Admin</span>
              </button>
            )}
            <a href="#scores" className="text-xs text-[#acbdd9] hover:text-[#86d9ff] transition">Live Scores</a>
            <a href="#promo" className="text-xs text-[#acbdd9] hover:text-[#86d9ff] transition">Promo Code</a>
            <a href="#apk" className="text-xs text-[#acbdd9] hover:text-[#86d9ff] transition">APK ဒေါင်းလုပ်</a>
            <a 
              href={OFFICIAL_LINK} 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#060d1f] px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-md transition flex items-center gap-1"
            >
              <span>1xBet ဝင်မည်</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center gap-2 md:hidden">
            {isAdmin && (
              <button 
                onClick={handleAdminClick}
                className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1"
                title="+ Admin"
              >
                <PlusCircle className="w-4 h-4 text-emerald-400" />
                <span>+ Admin</span>
              </button>
            )}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-[#acbdd9] hover:text-white p-1.5"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </header>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0a162e] border-b border-[#a6c7ff26] px-4 py-4 flex flex-col gap-3 z-30">
            {isAdmin && (
              <button 
                onClick={() => { handleAdminClick(); setMobileMenuOpen(false); }}
                className="bg-emerald-600 text-white font-bold py-2 rounded-xl text-center shadow-lg flex items-center justify-center gap-2 text-sm"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Admin Panel</span>
              </button>
            )}
            <a href="#scores" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium py-1.5 border-b border-[#a6c7ff10] text-[#acbdd9] hover:text-[#86d9ff]">Live Scores</a>
            <a href="#promo" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium py-1.5 border-b border-[#a6c7ff10] text-[#acbdd9] hover:text-[#86d9ff]">Promo Code (CNC92)</a>
            <a href="#apk" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium py-1.5 border-b border-[#a6c7ff10] text-[#acbdd9] hover:text-[#86d9ff]">VPN မလိုတဲ့ 1xBet Apk</a>
            <a href="#tips" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium py-1.5 text-[#acbdd9] hover:text-[#86d9ff]">VIP Tips & Telegram</a>
            <a 
              href={OFFICIAL_LINK} 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-2 bg-amber-500 text-[#060d1f] font-bold py-2 rounded-xl text-center shadow-lg flex items-center justify-center gap-2"
            >
              <span>1xBet သို့ ဝင်ရောက်ရန်</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {/* Sticky Warning Banner */}
        <div className="sticky top-[61px] md:top-[65px] z-35 warning-pulse-banner border-y-2 px-4 py-3 text-center shadow-2xl backdrop-blur-md">
          <p className="text-xs md:text-sm font-black text-[#ffd578] flex items-center justify-center gap-2 drop-shadow-md">
            <span className="text-base animate-bounce">⚠️</span>
            <span>အထူးသတိပြုချက်။ အကောင့်အသစ်ဖွင့်သူများအတွက် Promo Code နေရာတွင် <strong className="text-white underline decoration-amber-300 font-black tracking-wider px-1 bg-black/30 rounded">CNC92</strong> ကို မဖြစ်မနေ ထည့်သွင်းပေးပါ။</span>
          </p>
        </div>

        {/* Main Content Area */}
        <main className="flex-1 px-4 py-6 flex flex-col gap-8">

          {/* Top 3 Picks & Daily 3 Matches Section (Admin Data) */}
          <section className="rounded-2xl glass-card p-6 border border-[#a6c7ff30] space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ffd578] uppercase tracking-wider">
                  <Star className="w-4 h-4 fill-[#ffd578]" />
                  <span>VIP DAILY SELECTIONS</span>
                </div>
                <h2 className="text-xl font-black text-white">VIP DAILY SELECTIONS - ယနေ့ အကြိုက်ဆုံး ၃ ပွဲနှင့် နေ့စဉ် တစ်ရက်သုံးပွဲ</h2>
              </div>

              {/* Date Selector & + ပွဲထည့်ရန် Button (Admin Only) */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#acbdd9]">ရက်စွဲ:</span>
                <input 
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-[#0a162e] border border-[#a6c7ff30] text-xs text-white px-3 py-1.5 rounded-lg outline-none focus:border-[#86d9ff]"
                />
                {isAdmin && (
                  <button
                    onClick={() => { setEditingMatch(null); setFormHome(''); setFormAway(''); setFormPrediction(''); setShowAdminModal(true); }}
                    className="bg-amber-500 hover:bg-amber-400 text-[#060d1f] font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 shadow transition"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ ပွဲထည့်ရန်</span>
                  </button>
                )}
              </div>
            </div>

            {/* Top 3 Cards ("ယနေ့ အကြိုက်ဆုံး ၃ ပွဲ") */}
            <div className="space-y-4">
              <div className="text-sm font-black text-[#86d9ff] flex items-center gap-2 border-b border-[#a6c7ff15] pb-2">
                <Flame className="w-4 h-4 text-red-500 animate-pulse" />
                <span>🔥 ယနေ့ အကြိုက်ဆုံး ၃ ပွဲ (Top 3 Picks)</span>
              </div>

              {todayMatches.length === 0 ? (
                <div className="text-center py-10 bg-[#0a162e]/40 rounded-xl border border-[#a6c7ff10] space-y-3">
                  <p className="text-xs text-[#acbdd9]">ရွေးချယ်ထားသော ရက်စွဲ ({selectedDate}) အတွက် ပွဲစဉ်များ မရှိသေးပါ။</p>
                  {isAdmin && (
                    <button
                      onClick={() => { setEditingMatch(null); setFormHome(''); setFormAway(''); setFormPrediction(''); setShowAdminModal(true); }}
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#060d1f] font-bold rounded-lg text-xs transition shadow"
                    >
                      + ပွဲထည့်ရန်
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {todayMatches.slice(0, 3).map((match, idx) => (
                    <div 
                      key={match.id}
                      className="bg-[#0a162e]/90 border border-amber-500/30 hover:border-amber-500/60 p-4 rounded-xl shadow-lg flex flex-col justify-between gap-3 relative overflow-hidden group"
                    >
                      <div className="absolute top-0 right-0 bg-amber-500 text-[#060d1f] text-[10px] font-black px-2.5 py-0.5 rounded-bl-lg">
                        TOP #{idx + 1}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs text-[#acbdd9]">
                          <span className="bg-[#152540] text-[#86d9ff] px-2 py-0.5 rounded font-bold">{match.league}</span>
                          <span className="flex items-center gap-1 text-amber-300 font-semibold">
                            <Clock className="w-3.5 h-3.5" />
                            {match.matchTime}
                          </span>
                        </div>

                        <div className="text-center py-2 font-black text-sm text-white">
                          {match.homeTeam} vs {match.awayTeam}
                        </div>

                        <div className="bg-[#121f38] p-2.5 rounded-lg border border-[#a6c7ff15] space-y-1">
                          <div className="text-[10px] text-[#ffd578] font-bold uppercase tracking-wider">ခန့်မှန်းချက် (Prediction):</div>
                          <div className="text-xs font-bold text-white">{match.prediction}</div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#a6c7ff10]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#acbdd9]">ယုံကြည်မှု ရာခိုင်နှုန်း:</span>
                          <span className="font-black text-emerald-400">{match.confidence}%</span>
                        </div>
                        <div className="w-full bg-[#152540] h-2 rounded-full overflow-hidden">
                          <div 
                            className="bg-gradient-to-r from-emerald-500 to-[#86d9ff] h-full rounded-full transition-all duration-500" 
                            style={{ width: `${match.confidence}%` }}
                          />
                        </div>

                        {isAdmin && (
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              onClick={() => handleOpenEdit(match)}
                              className="flex-1 py-1.5 bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1"
                            >
                              <span>✏️ ပြင်ရန်</span>
                            </button>
                            <button
                              onClick={() => handleDeleteMatch(match.id)}
                              className="flex-1 py-1.5 bg-red-500/20 text-red-300 hover:bg-red-500/30 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1"
                            >
                              <span>🗑️ ဖျက်ရန်</span>
                            </button>
                          </div>
                        )}

                        <a 
                          href={OFFICIAL_LINK}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full mt-1 bg-amber-500 hover:bg-amber-400 text-[#060d1f] font-bold py-2 rounded-lg text-xs flex items-center justify-center gap-1 shadow transition"
                        >
                          <span>1xBet တွင် လောင်းမည်</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Daily 3 Matches ("နေ့စဉ် တစ်ရက်သုံးပွဲ") */}
            {todayMatches.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#a6c7ff15]">
                <div className="text-sm font-black text-[#ffd578] flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#ffd578]" />
                  <span>⭐ နေ့စဉ် တစ်ရက်သုံးပွဲ (Daily VIP Match List)</span>
                </div>

                <div className="space-y-2.5">
                  {todayMatches.map((match, idx) => (
                    <div 
                      key={match.id}
                      className="bg-[#0a162e]/70 border border-[#a6c7ff20] hover:border-[#86d9ff]/40 p-3.5 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3 transition"
                    >
                      <div className="flex items-center gap-3 w-full md:w-auto">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-[#ffd578] font-black text-xs flex items-center justify-center">
                          #{idx + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{match.homeTeam} vs {match.awayTeam}</span>
                            <span className="text-[10px] bg-[#152540] text-[#86d9ff] px-2 py-0.5 rounded font-bold">{match.league}</span>
                          </div>
                          <div className="text-xs text-[#ffd578] font-semibold mt-0.5">
                            🎯 ခန့်မှန်းချက်: {match.prediction} ({match.confidence}% ယုံကြည်မှု)
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                        <span className="text-xs text-[#acbdd9] flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {match.matchTime}
                        </span>
                        {isAdmin && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleOpenEdit(match)}
                              className="px-2 py-1 bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 rounded text-[10px] font-bold transition"
                              title="ပြင်ရန်"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeleteMatch(match.id)}
                              className="px-2 py-1 bg-red-500/20 text-red-300 hover:bg-red-500/30 rounded text-[10px] font-bold transition"
                              title="ဖျက်ရန်"
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                        <a 
                          href={OFFICIAL_LINK}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-amber-500 hover:bg-amber-400 text-[#060d1f] font-bold px-3 py-1.5 rounded-lg text-xs transition shadow flex items-center gap-1"
                        >
                          <span>လောင်းမည်</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 1. Hero + Promo Section */}
          <section id="promo" className="relative overflow-hidden rounded-2xl glass-card p-6 md:p-8 flex flex-col items-center text-center gap-5 border border-[#a6c7ff30]">
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#86d9ff]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[#ffd578] text-xs font-semibold">
              <Star className="w-3.5 h-3.5 fill-[#ffd578]" />
              <span>100% Welcome Bonus</span>
            </div>

            <h1 className="text-2xl md:text-4xl font-black tracking-tight text-[#eef3ff] leading-tight">
              တိုက်ရိုက်ဘောလုံးပွဲများ၊ ဂိုးရလဒ်များနှင့် <span className="text-[#86d9ff]">1xBet မြန်မာ</span>
            </h1>

            <p className="text-sm md:text-base text-[#acbdd9] max-w-xl leading-relaxed">
              အကောင့်သစ်ဖွင့်ရာတွင် အောက်ပါ ပရိုမိုကုဒ်နှင့် တရားဝင်လင့်ခ်ကို အသုံးပြုပြီး ပထမဆုံး ငွေသွင်းမှုအတွက် ၁၀၀% အပိုဘောနပ်စ် (၁၃၀,၀၀၀ ကျပ်အထိ) ရယူနိုင်ပါသည်။
            </p>

            {/* Promo Code Box */}
            <div className="w-full max-w-md bg-[#0a162e] border border-amber-500/40 p-4 rounded-xl shadow-inner flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="text-left">
                  <div className="text-[10px] text-[#acbdd9] uppercase tracking-wider font-semibold">Promo Code</div>
                  <div className="text-2xl md:text-3xl font-black font-mono text-[#ffd578] tracking-wider">{PROMO_CODE}</div>
                </div>
                <button
                  onClick={() => copyToClipboard(PROMO_CODE, 'Promo Code')}
                  className="px-4 py-2.5 rounded-lg font-bold text-xs flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-[#060d1f] shadow transition active:scale-95"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </button>
              </div>

              {/* Official Link Row */}
              <div className="bg-[#152540] p-2.5 rounded-lg flex items-center justify-between gap-2 border border-[#a6c7ff15]">
                <div className="text-left truncate">
                  <div className="text-[10px] text-[#86d9ff] font-semibold">Official Link:</div>
                  <div className="text-xs text-[#acbdd9] font-mono truncate">{OFFICIAL_LINK}</div>
                </div>
                <button
                  onClick={() => copyToClipboard(OFFICIAL_LINK, 'Official Link')}
                  className="px-3 py-1.5 rounded bg-[#253c62] hover:bg-[#324f80] text-white text-xs font-bold flex items-center gap-1 shrink-0 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>

              {/* Website Link Row */}
              <div className="bg-[#152540] p-2.5 rounded-lg flex items-center justify-between gap-2 border border-[#a6c7ff15]">
                <div className="text-left truncate">
                  <div className="text-[10px] text-[#86d9ff] font-semibold">Website Link:</div>
                  <div className="text-xs text-[#acbdd9] font-mono truncate">{WEBSITE_LINK}</div>
                </div>
                <button
                  onClick={() => copyToClipboard(WEBSITE_LINK, 'Website Link')}
                  className="px-3 py-1.5 rounded bg-[#253c62] hover:bg-[#324f80] text-white text-xs font-bold flex items-center gap-1 shrink-0 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 w-full max-w-md">
              <a 
                href={OFFICIAL_LINK} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex-1 min-w-[170px] bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#060d1f] font-bold py-3.5 px-5 rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2 text-sm"
              >
                <span>တိုက်ရိုက် အကောင့်ဖွင့်ရန်</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <a 
                href={OFFICIAL_LINK}
                target="_blank" 
                rel="noopener noreferrer"
                className="flex-1 min-w-[170px] bg-[#253c62]/90 hover:bg-[#324f80] text-[#eef3ff] border border-[#a6c7ff30] font-bold py-3.5 px-5 rounded-xl transition flex items-center justify-center gap-2 text-sm shadow"
              >
                <Smartphone className="w-4 h-4 text-[#86d9ff]" />
                <span>iOS / Android App ဒေါင်းရန်</span>
              </a>
            </div>
          </section>

          {/* 2. APK Download Section */}
          <section id="apk" className="rounded-2xl glass-card p-6 border border-[#a6c7ff30] space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#86d9ff] uppercase tracking-wider">
                  <Smartphone className="w-4 h-4" />
                  <span>Official Application (v1.0.3)</span>
                </div>
                <h2 className="text-xl font-black text-white">VPN မလိုတဲ့ 1xBet Apk Download Link</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-500/20 text-amber-300 text-xs font-bold px-2.5 py-1 rounded-full border border-amber-500/30">
                  v1.0.3
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full border border-emerald-500/30">
                  Secure & Fast
                </span>
              </div>
            </div>

            <p className="text-xs md:text-sm text-[#acbdd9] leading-relaxed">
              မြန်မာနိုင်ငံတွင် VPN အသုံးပြုစရာမလိုဘဲ တိုက်ရိုက်ချိတ်ဆက်၍ Live ပွဲများကြည့်ရှုရန်နှင့် လောင်းကစားရန် တရားဝင် 1xBet APK (v1.0.3) ကို အောက်ပါခလုတ်မှတစ်ဆင့် ဒေါင်းလုပ်ဆွဲပါ။
            </p>

            <div className="text-xs text-[#ffd578] bg-[#121f38] px-3 py-2 rounded-lg border border-amber-500/20">
              <span className="font-bold">Update Note:</span> VIP picks, contact info & UI update
            </div>

            <a 
              href={APK_URL} 
              target="_blank" 
              rel="noopener noreferrer"
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white p-4 rounded-xl flex items-center justify-between shadow-xl transition group"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-white font-bold">
                  <Download className="w-6 h-6 text-[#86d9ff] animate-bounce" />
                </div>
                <div>
                  <div className="text-xs text-[#86d9ff] font-semibold">GitHub Release v1.0.3</div>
                  <div className="text-base md:text-lg font-black">1xBet Apk (v1.0.3) ဒေါင်းလုဒ်ဆွဲရန် နှိပ်ပါ</div>
                </div>
              </div>
              <ExternalLink className="w-5 h-5 group-hover:translate-x-1 transition" />
            </a>
          </section>

          {/* 3. Live Scores Section */}
          <section id="scores" className="rounded-2xl glass-card p-6 border border-[#a6c7ff30] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#86d9ff] uppercase tracking-wider">
                  <Flame className="w-4 h-4 text-red-500 animate-pulse" />
                  <span>Live Scores (ESPN API)</span>
                </div>
                <h2 className="text-xl font-black text-white">တိုက်ရိုက် Live ရမှတ်များနှင့် ပွဲများ</h2>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 relative">
                {(['All Live', 'EPL', 'La Liga', 'UCL', 'AFC CL', 'Saudi Pro League'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => { setActiveTab(tab); setMoreLeaguesOpen(false); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                      activeTab === tab
                        ? 'bg-[#86d9ff] text-[#060d1f] shadow-md'
                        : 'bg-[#101d36] text-[#acbdd9] hover:text-white border border-[#a6c7ff15]'
                    }`}
                  >
                    {tab === 'All Live' ? '🔴 All Live' : tab}
                  </button>
                ))}

                {/* More Leagues Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setMoreLeaguesOpen(!moreLeaguesOpen)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap flex items-center gap-1 ${
                      moreLeaguesList.includes(activeTab)
                        ? 'bg-[#86d9ff] text-[#060d1f] shadow-md'
                        : 'bg-[#101d36] text-[#acbdd9] hover:text-white border border-[#a6c7ff15]'
                    }`}
                  >
                    <span>{moreLeaguesList.includes(activeTab) ? activeTab : 'More Leagues ▼'}</span>
                  </button>

                  {moreLeaguesOpen && (
                    <div className="absolute right-0 mt-2 w-48 bg-[#0a162e] border border-[#a6c7ff30] rounded-xl shadow-2xl py-2 z-50 max-h-60 overflow-y-auto">
                      {moreLeaguesList.map(league => (
                        <button
                          key={league}
                          onClick={() => { setActiveTab(league); setMoreLeaguesOpen(false); }}
                          className={`w-full text-left px-4 py-2 text-xs font-medium hover:bg-[#152540] transition ${
                            activeTab === league ? 'text-[#86d9ff] font-bold bg-[#152540]/60' : 'text-[#acbdd9]'
                          }`}
                        >
                          {league}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Matches List */}
            <div className="space-y-3 pt-2">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="w-8 h-8 text-[#86d9ff] animate-spin" />
                  <span className="text-xs text-[#acbdd9]">Live ပွဲစဥ်များကို ချိတ်ဆက်နေပါသည်...</span>
                </div>
              ) : filteredMatches.length === 0 ? (
                <div className="text-center py-10 bg-[#0a162e]/50 rounded-xl border border-[#a6c7ff10] space-y-3">
                  <p className="text-sm font-bold text-[#acbdd9]">လက်ရှိ တိုက်ရိုက်ပွဲ မရှိသေးပါ။</p>
                  <button
                    onClick={fetchScores}
                    className="px-4 py-2 bg-[#86d9ff] text-[#060d1f] rounded-lg text-xs font-bold hover:bg-[#70c9ef] transition shadow"
                  >
                    Refresh / Retry
                  </button>
                </div>
              ) : (
                filteredMatches.map(match => {
                  const isLive = match.status === 'LIVE' || match.status === 'HT';
                  return (
                    <div 
                      key={match.id}
                      className={`p-4 rounded-xl transition flex flex-col gap-3 shadow ${
                        isLive 
                          ? 'bg-[#120808] border-2 border-red-500/80 shadow-lg shadow-red-500/20' 
                          : 'bg-[#0a162e]/80 border border-[#a6c7ff20] hover:border-[#86d9ff]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-[#acbdd9]">
                        <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${isLive ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'text-[#86d9ff] bg-[#152540]'}`}>
                          {match.league}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {match.status === 'LIVE' && (
                            <span className="flex items-center gap-1 text-red-400 font-bold animate-pulse">
                              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                              {match.minute || 'LIVE'}
                            </span>
                          )}
                          {match.status === 'HT' && (
                            <span className="flex items-center gap-1 text-amber-300 font-bold">
                              <span className="w-2 h-2 rounded-full bg-amber-400" />
                              HT (ပထမပိုင်း)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex-1 text-right font-bold text-sm md:text-base text-white pr-3 truncate">
                          {match.homeTeam}
                        </div>
                        <div className="bg-[#182848] px-3.5 py-1.5 rounded-lg border border-[#a6c7ff20] font-black text-base text-[#ffd578] min-w-[75px] text-center tracking-widest">
                          {match.homeScore} - {match.awayScore}
                        </div>
                        <div className="flex-1 text-left font-bold text-sm md:text-base text-white pl-3 truncate">
                          {match.awayTeam}
                        </div>
                      </div>

                      {/* Odds Preview Bar */}
                      <div className="flex items-center justify-between pt-2 border-t border-[#a6c7ff10] text-xs">
                        <div className="text-[11px] text-[#acbdd9]">1xBet Odds:</div>
                        <div className="flex items-center gap-2">
                          <span className="bg-[#152540] px-2 py-0.5 rounded text-[#86d9ff] font-mono font-bold">1: {match.odds.home}</span>
                          <span className="bg-[#152540] px-2 py-0.5 rounded text-[#acbdd9] font-mono font-bold">X: {match.odds.draw}</span>
                          <span className="bg-[#152540] px-2 py-0.5 rounded text-[#86d9ff] font-mono font-bold">2: {match.odds.away}</span>
                          <a 
                            href={OFFICIAL_LINK} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="bg-amber-500 hover:bg-amber-400 text-[#060d1f] px-3 py-1 rounded font-bold transition flex items-center gap-1 shadow"
                          >
                            <span>လောင်းမည်</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* 4. How to Register & Claim Bonus */}
          <section className="rounded-2xl glass-card p-6 border border-[#a6c7ff30] space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ffd578] uppercase tracking-wider">
                <BookOpen className="w-4 h-4" />
                <span>Step by Step</span>
              </div>
              <h2 className="text-xl font-black text-white">How to Register & Claim Bonus (အကောင့်ဖွင့်နည်း)</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="bg-[#0a162e]/70 p-4 rounded-xl border border-[#a6c7ff15] space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-[#ffd578] font-bold text-xs flex items-center justify-center">1</div>
                  <h3 className="font-bold text-sm text-white">Registration သို့ ဝင်ပါ</h3>
                </div>
                <p className="text-xs text-[#acbdd9] pl-9 leading-relaxed">
                  တရားဝင်လင့်ခ်ကိုနှိပ်ပြီး 1xBet ပင်မစာမျက်နှာမှ Registration ခလုတ်ကို နှိပ်ပါ။
                </p>
              </div>

              <div className="bg-[#0a162e]/70 p-4 rounded-xl border border-[#a6c7ff15] space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-[#ffd578] font-bold text-xs flex items-center justify-center">2</div>
                  <h3 className="font-bold text-sm text-white">ပရိုမိုကုဒ် CNC92 ထည့်သွင်းပါ</h3>
                </div>
                <p className="text-xs text-[#acbdd9] pl-9 leading-relaxed">
                  Promo Code နေရာတွင် <code className="text-[#ffd578] font-mono font-bold">CNC92</code> ကို မဖြစ်မနေ ထည့်သွင်းပေးပါ။
                </p>
              </div>

              <div className="bg-[#0a162e]/70 p-4 rounded-xl border border-[#a6c7ff15] space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-[#ffd578] font-bold text-xs flex items-center justify-center">3</div>
                  <h3 className="font-bold text-sm text-white">ငွေသွင်းပြီး ဘောနပ်စ် ရယူပါ</h3>
                </div>
                <p className="text-xs text-[#acbdd9] pl-9 leading-relaxed">
                  ပထမဆုံး ငွေသွင်းမှုပြုလုပ်ပြီး ၁၀၀% အပိုဘောနပ်စ် (၁၃၀,၀၀၀ ကျပ်အထိ) ကို ရယူလိုက်ပါ။
                </p>
              </div>
            </div>
          </section>

          {/* 5. Deposit & Withdraw Guide */}
          <section className="rounded-2xl glass-card p-6 border border-[#a6c7ff30] space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#86d9ff] uppercase tracking-wider">
                <CreditCard className="w-4 h-4" />
                <span>1xBet Cash Guide</span>
              </div>
              <h2 className="text-xl font-black text-white">💳 ငွေသွင်း ငွေထုတ် ပြုလုပ်ရန်</h2>
              <p className="text-xs text-[#ffd578] font-semibold">1xBet Cash ဖြင့် ငွေထုတ်ယူရန် လိပ်စာနှင့် အဆင့်များ</p>
            </div>

            {/* Address Box */}
            <div className="bg-[#0a162e] border border-amber-500/40 p-4 rounded-xl space-y-2">
              <div className="text-xs font-bold text-[#ffd578] uppercase tracking-wider">1xBet Cash ငွေထုတ်လိပ်စာ:</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                <div className="bg-[#152540] p-2.5 rounded-lg flex items-center justify-between border border-[#a6c7ff15]">
                  <span className="text-[#acbdd9]">City :</span>
                  <span className="font-bold text-white font-mono">Bago</span>
                </div>
                <div className="bg-[#152540] p-2.5 rounded-lg flex items-center justify-between border border-[#a6c7ff15]">
                  <span className="text-[#acbdd9]">Street :</span>
                  <span className="font-bold text-[#86d9ff] font-mono">Nora DK (24/7)</span>
                </div>
              </div>
            </div>

            {/* Steps */}
            <div className="space-y-3 pt-1">
              <div className="bg-[#0a162e]/80 p-3.5 rounded-xl border border-[#a6c7ff15] space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-[#ffd578] font-bold text-xs flex items-center justify-center">1</div>
                  <h3 className="font-bold text-sm text-white">Cash (1xBet) ကို ရွေးပါ</h3>
                </div>
                <p className="text-xs text-[#acbdd9] pl-8">
                  ငွေထုတ်ရန် နည်းလမ်းများထဲမှ Cash ကို ရွေးပါ။
                </p>
              </div>

              <div className="bg-[#0a162e]/80 p-3.5 rounded-xl border border-[#a6c7ff15] space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-[#ffd578] font-bold text-xs flex items-center justify-center">2</div>
                  <h3 className="font-bold text-sm text-white">ငွေပမာဏ၊ City နှင့် Street ဖြည့်ပါ</h3>
                </div>
                <div className="text-xs text-[#acbdd9] pl-8 space-y-1 pt-0.5">
                  <div>• Amount အနည်းဆုံး 2,500 MMK</div>
                  <div>• City: <strong className="text-white">Bago</strong></div>
                  <div>• Street: <strong className="text-[#86d9ff]">Nora DK (24/7)</strong></div>
                </div>
              </div>

              <div className="bg-[#0a162e]/80 p-3.5 rounded-xl border border-[#a6c7ff15] space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-[#ffd578] font-bold text-xs flex items-center justify-center">3</div>
                  <h3 className="font-bold text-sm text-white">CONFIRM ကို နှိပ်ပါ</h3>
                </div>
                <p className="text-xs text-[#acbdd9] pl-8">
                  အတည်ပြုပြီးနောက် အောက်ပါ Telegram သို့မဟုတ် Viber မှ ဆက်သွယ်ပါ။
                </p>
              </div>
            </div>

            {/* Contact buttons */}
            <div className="pt-2">
              <div className="text-xs font-bold text-[#acbdd9] mb-2">ဆက်သွယ်ရန်:</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <a 
                  href="https://t.me/SevenWZ92" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="bg-[#0088cc] hover:bg-[#0077b5] text-white p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 text-sm shadow transition"
                >
                  <Send className="w-4 h-4" />
                  <span>Telegram</span>
                </a>
                <a 
                  href="viber://chat?number=959780817543" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="bg-[#7360f2] hover:bg-[#6450e0] text-white p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 text-sm shadow transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Viber</span>
                </a>
              </div>
            </div>
          </section>

          {/* 6. Contact / VIP Tips Section */}
          <section id="tips" className="rounded-2xl glass-card p-6 border border-[#a6c7ff30] space-y-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ffd578] uppercase tracking-wider">
                <Send className="w-4 h-4" />
                <span>VIP Tips & Community</span>
              </div>
              <h2 className="text-xl font-black text-white">1xbet အကောင့်ဖွင့်ရန်နှင့် VIP Tips ဘောပွဲပေါက်ကြေးများ အတွက် ဆက်သွယ်ပေးပါရန်</h2>
            </div>

            <p className="text-xs md:text-sm text-[#acbdd9]">
              ကျွမ်းကျင်ပညာရှင်များ၏ နေ့စဉ် တိကျသေချာသော ပွဲကြိုခန့်မှန်းချက်များနှင့် VIP Parlay များကို အောက်ပါ တရားဝင် ချန်နယ်များတွင် အခမဲ့ ဝင်ရောက် Join လိုက်ပါ။
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
              <a 
                href="https://t.me/SevenWZ92" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-[#0088cc] hover:bg-[#0077b5] text-white p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg text-sm transition"
              >
                <Send className="w-4 h-4" />
                <span>Telegram</span>
              </a>

              <a 
                href="viber://chat?number=959780817543" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-[#7360f2] hover:bg-[#6450e0] text-white p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 text-sm shadow transition"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Viber</span>
              </a>

              <a 
                href="https://www.youtube.com/@kicknight999" 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-[#ff0000] hover:bg-[#e00000] text-white p-3.5 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg text-sm transition"
              >
                <Youtube className="w-4 h-4" />
                <span>YouTube</span>
              </a>
            </div>
          </section>

        </main>

        {/* 7. Footer */}
        <footer className="bg-[#040814] border-t border-[#a6c7ff20] px-6 py-6 text-center space-y-3 mt-8">
          <div className="text-xs text-red-400 font-bold bg-red-950/30 border border-red-500/30 py-1.5 px-3 rounded-lg max-w-xs mx-auto">
            18+ အသက် ၁၈ နှစ်ပြည့်ပြီးသူများသာ ကစားရန်
          </div>
          <p className="text-[11px] text-[#acbdd9]">
            © 2026 Kick Night x 1xPartner Myanmar. All rights reserved.
          </p>
        </footer>

      </div>

      {/* PIN Verification Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xs bg-[#0a162e] border border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between border-b border-[#a6c7ff20] pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#ffd578]" />
                <span>Admin PIN လိုအပ်ပါသည်</span>
              </h3>
              <button 
                onClick={() => { setShowPinModal(false); setPinInput(''); }}
                className="text-[#acbdd9] hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#acbdd9]">Admin Mode ဝင်ရောက်ရန် PIN နံပါတ် (9966) ထည့်ပါ။</p>

            <form onSubmit={handlePinSubmit} className="space-y-3">
              <input 
                type="password" 
                maxLength={6}
                placeholder="PIN (9966)" 
                value={pinInput}
                onChange={e => setPinInput(e.target.value)}
                className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-4 py-2.5 text-center text-lg font-mono text-white outline-none focus:border-[#86d9ff]"
                autoFocus
                required
              />

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowPinModal(false); setPinInput(''); }}
                  className="flex-1 py-2 rounded-xl bg-[#152540] hover:bg-[#1f355c] text-xs font-bold text-[#acbdd9]"
                >
                  မလုပ်တော့ပါ
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#060d1f] shadow-lg"
                >
                  အတည်ပြုမည်
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Menu Modal (Logout or Add Match & JSON Export) */}
      {showAdminMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0a162e] border border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#a6c7ff20] pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#86d9ff]" />
                <span>Admin Panel & JSON Export</span>
              </h3>
              <button 
                onClick={() => setShowAdminMenu(false)}
                className="text-[#acbdd9] hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => { setShowAdminMenu(false); setEditingMatch(null); setFormHome(''); setFormAway(''); setFormPrediction(''); setShowAdminModal(true); }}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#060d1f] shadow flex items-center justify-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ ပွဲထည့်ရန် (Add Match)</span>
              </button>

              {/* Copy daily-picks.json Section */}
              <div className="space-y-2 pt-2 border-t border-[#a6c7ff15]">
                <div className="flex items-center justify-between text-xs font-bold text-[#86d9ff]">
                  <span>daily-picks.json Preview</span>
                  <button
                    onClick={() => {
                      const payload = {
                        date: selectedDate,
                        promoCode: PROMO_CODE,
                        heading: "ယနေ့ အကြိုက်ဆုံး ၃ ပွဲနှင့် နေ့စဉ် တစ်ရက်သုံးပွဲ",
                        telegram: "https://t.me/SevenWZ92",
                        viber: "viber://chat?number=959780817543",
                        vipPicks: todayMatches
                      };
                      navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
                      triggerToast('daily-picks.json copied to clipboard ✓');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#152540] hover:bg-[#1f355c] text-white flex items-center gap-1.5 transition text-xs font-bold shadow border border-[#a6c7ff30]"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#86d9ff]" />
                    <span>Copy daily-picks.json</span>
                  </button>
                </div>

                <pre className="w-full h-36 bg-[#121f38] border border-[#a6c7ff20] rounded-xl p-3 text-[11px] font-mono text-[#acbdd9] overflow-auto select-all">
                  {JSON.stringify({
                    date: selectedDate,
                    promoCode: PROMO_CODE,
                    heading: "ယနေ့ အကြိုက်ဆုံး ၃ ပွဲနှင့် နေ့စဉ် တစ်ရက်သုံးပွဲ",
                    telegram: "https://t.me/SevenWZ92",
                    viber: "viber://chat?number=959780817543",
                    vipPicks: todayMatches
                  }, null, 2)}
                </pre>
              </div>

              <button
                onClick={handleAdminLogout}
                className="w-full py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold transition flex items-center justify-center gap-2 pt-2"
              >
                <span>Logout (Admin မှထွက်မည်)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Match Entry Modal */}
      {showAdminModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-[#0a162e] border border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#a6c7ff20] pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#ffd578]" />
                <span>{editingMatch ? 'ပွဲစဥ် ပြင်ဆင်ရန်' : 'ပွဲထည့်ရန် / Admin Panel'}</span>
              </h3>
              <button 
                onClick={() => setShowAdminModal(false)}
                className="text-[#acbdd9] hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAdminMatch} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[#acbdd9]">အိမ်ရှင်အသင်း (Home)</label>
                  <input 
                    type="text" 
                    placeholder="ဥပမာ - Man Utd" 
                    value={formHome}
                    onChange={e => setFormHome(e.target.value)}
                    className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#acbdd9]">ဧည့်သည်အသင်း (Away)</label>
                  <input 
                    type="text" 
                    placeholder="ဥပမာ - Arsenal" 
                    value={formAway}
                    onChange={e => setFormAway(e.target.value)}
                    className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[#acbdd9]">လိဂ် (League)</label>
                  <select 
                    value={formLeague}
                    onChange={e => setFormLeague(e.target.value)}
                    className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                  >
                    <option value="EPL">EPL</option>
                    <option value="La Liga">La Liga</option>
                    <option value="Serie A">Serie A</option>
                    <option value="Bundesliga">Bundesliga</option>
                    <option value="UCL">UCL</option>
                    <option value="Saudi Pro League">Saudi Pro League</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#acbdd9]">ပွဲချိန် (Match Time)</label>
                  <input 
                    type="text" 
                    placeholder="ဥပမာ - 22:00" 
                    value={formTime}
                    onChange={e => setFormTime(e.target.value)}
                    className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#acbdd9]">ခန့်မှန်းချက် (Prediction)</label>
                <input 
                  type="text" 
                  placeholder="ဥပမာ - Man Utd အနိုင် & Over 2.5" 
                  value={formPrediction}
                  onChange={e => setFormPrediction(e.target.value)}
                  className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[#acbdd9]">ယုံကြည်မှု ရာခိုင်နှုန်း (%)</label>
                  <input 
                    type="number" 
                    min="50" 
                    max="100" 
                    value={formConfidence}
                    onChange={e => setFormConfidence(e.target.value)}
                    className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#acbdd9]">ရက်စွဲ (Date)</label>
                  <input 
                    type="date" 
                    value={formDate}
                    onChange={e => setFormDate(e.target.value)}
                    className="w-full bg-[#121f38] border border-[#a6c7ff30] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-[#86d9ff]"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdminModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#152540] hover:bg-[#1f355c] text-xs font-bold text-[#acbdd9]"
                >
                  ပိတ်မည်
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-bold text-[#060d1f] shadow-lg"
                >
                  {editingMatch ? 'ပြင်ဆင်မည် (Save)' : 'Save (သိမ်းမည်)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
