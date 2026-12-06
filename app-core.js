const THEMES = [
	{ bgTop:'#321808', bgBot:'#180800', card:'#42240c', cardHi:'#5a3414', accent:'#e6b828', accent2:'#ff7400', glow:'#947c14', txt:'#fff6e0', sub:'#c4a680' },
	{ bgTop:'#100830', bgBot:'#080018', card:'#201050', cardHi:'#302080', accent:'#3ad6ff', accent2:'#d81eff', glow:'#6030c0', txt:'#ffffff', sub:'#9c9ac8' },
	{ bgTop:'#003810', bgBot:'#001c08', card:'#085420', cardHi:'#107430', accent:'#28fc48', accent2:'#ffdc00', glow:'#109c28', txt:'#e0ffff', sub:'#88bc88' },
	{ bgTop:'#080810', bgBot:'#000000', card:'#101420', cardHi:'#182838', accent:'#00ffff', accent2:'#ffd400', glow:'#007480', txt:'#ffffff', sub:'#888e88' },
	{ bgTop:'#200000', bgBot:'#000000', card:'#500000', cardHi:'#900000', accent:'#ff0000', accent2:'#ff4c00', glow:'#e00000', txt:'#ffece8', sub:'#a80000' },
	{ bgTop:'#084810', bgBot:'#002438', card:'#085028', cardHi:'#107840', accent:'#88fc00', accent2:'#00ffff', glow:'#009a90', txt:'#e0ffff', sub:'#7ad2b0' },
	{ bgTop:'#200010', bgBot:'#000000', card:'#300020', cardHi:'#500038', accent:'#b800ff', accent2:'#ff00d8', glow:'#6000a0', txt:'#f4ffff', sub:'#a082c8' }
];

const BADGES = [
	{ code:'1st', icon:'✦', title:'FIRST SPARK', desc:'Complete 1st quantum run' },
	{ code:'10x', icon:'◈', title:'LAB INITIATE', desc:'Complete 10 total runs' },
	{ code:'25x', icon:'❖', title:'ADEPT RESEARCHER', desc:'Complete 25 total runs' },
	{ code:'50x', icon:'✺', title:'QUANTUM VETERAN', desc:'Complete 50 total runs' },
	{ code:'100', icon:'♕', title:'GRAND ORACLE', desc:'Complete 100 total runs' },
	{ code:'3/d', icon:'△', title:'FOCUSED TRIO', desc:'Complete 3 runs in 1 day' },
	{ code:'7/d', icon:'⬡', title:'DEEP IMMERSION', desc:'Complete 7 runs in 1 day' },
	{ code:'30d', icon:'☾', title:'LUNAR CYCLE', desc:'Log 30 runs in 30 days' },
	{ code:'365', icon:'☀', title:'SOLAR YEAR', desc:'Use daily for 365 days' },
	{ code:'Z+1', icon:'👁', title:'INTUITION LIFT', desc:'Score 7/25+ on Zener Cards' },
	{ code:'Z+2', icon:'☥', title:'PRECOG LOCK', desc:'Score 9/25+ on Zener (Top 5%)' },
	{ code:'Z+3', icon:'✧', title:'THIRD EYE OPEN', desc:'Score 11/25+ on Zener (Z +3.0)' },
	{ code:'P+1', icon:'🔥', title:'GENTLE PULL', desc:'Reach +1.00 Sigma on PEAR' },
	{ code:'P+2', icon:'⚡', title:'FIELD LOCK', desc:'Reach +1.96 Sigma on PEAR' },
	{ code:'B15', icon:'❀', title:'LOTUS BLOOM', desc:'Score 15/24+ on Binary Psi' },
	{ code:'B17', icon:'❂', title:'SOLAR SOVEREIGN', desc:'Score 17/24+ on Binary Psi' },
	{ code:'INV', icon:'☯', title:'SHADOW SHIFT', desc:'Hit Inverse Polarity (Z -1.65)' },
	{ code:'TRI', icon:'▲', title:'TRIAD SEEKER', desc:'Complete all 3 experiment labs' }
];

const FORUM_BOARDS = [
	{
		section: 'Research & Field Data',
		id: 'Psy Technique & Discussions',
		icon: '👁',
		title: 'Psy Technique & Discussions',
		desc: 'Mental states, focus protocols, Ganzfeld & meditation prep, and subjective experiences.'
	},
	{
		section: 'Research & Field Data',
		id: 'Verified Telemetry & Run Logs',
		icon: '◈',
		title: 'Verified Telemetry & Run Logs',
		desc: 'Share QR-verified Zener, PEAR drift, and Binary Psi sessions with full state tags.'
	},
	{
		section: 'Research & Field Data',
		id: 'Science, Protocols & Research',
		icon: '⚛',
		title: 'Science, Protocols & Research',
		desc: 'Statistical methodology, quantum foundations, experimental controls, and peer review.'
	},
	{
		section: 'Engineering & Lab Commons',
		id: 'Hardware & DIY Builds',
		icon: '⚡',
		title: 'Hardware & DIY Builds',
		desc: 'ESP32-S3 handhelds, Zener avalanche noise circuits, custom enclosures, and firmware.'
	},
	{
		section: 'Engineering & Lab Commons',
		id: 'Lab Updates & Researcher Lounge',
		icon: '✦',
		title: 'Lab Updates & Researcher Lounge',
		desc: 'Pinned app releases, researcher introductions, bug reports, and general discussion.'
	}
];

const AVATAR_PRESETS = {
	void_cat: {
		label: 'Void Cat',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#080510"/><circle cx="50" cy="50" r="44" fill="none" stroke="${c}" stroke-opacity="0.28" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M36 28 L33 12 L44 22 Q50 20 56 22 L67 12 L64 28 Q70 35 66 44 Q74 58 70 84 L30 84 Q26 58 34 44 Q30 35 36 28 Z" fill="#050408" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><path d="M70 80 Q89 74 86 52 Q84 42 78 46" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="42" cy="34" rx="4.2" ry="2.6" transform="rotate(14 42 34)" fill="${c}"/><ellipse cx="58" cy="34" rx="4.2" ry="2.6" transform="rotate(-14 58 34)" fill="${c}"/><ellipse cx="50" cy="25" rx="2.4" ry="4.5" fill="${c}"/><circle cx="50" cy="25" r="1" fill="#050408"/><path d="M46 53 A6 6 0 1 0 54 53 A4.5 4.5 0 1 1 46 53 Z" fill="${c}"/><line x1="50" y1="62" x2="50" y2="76" stroke="${c}" stroke-width="1.8"/><line x1="44" y1="67" x2="56" y2="67" stroke="${c}" stroke-width="1.8"/><circle cx="50" cy="67" r="4" fill="none" stroke="${c}" stroke-width="1.4"/></svg>`
	},
	planchette: {
		label: 'Planchette',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#160c06"/><path d="M50 12 C74 34 84 56 76 74 C69 88 31 88 24 74 C16 56 26 34 50 12 Z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="3.2" stroke-linejoin="round"/><circle cx="50" cy="54" r="14" fill="#090604" stroke="${c}" stroke-width="2.8"/><line x1="50" y1="36" x2="50" y2="44" stroke="${c}" stroke-width="2"/><line x1="50" y1="64" x2="50" y2="72" stroke="${c}" stroke-width="2"/><line x1="32" y1="54" x2="40" y2="54" stroke="${c}" stroke-width="2"/><line x1="60" y1="54" x2="68" y2="54" stroke="${c}" stroke-width="2"/><circle cx="50" cy="22" r="2.5" fill="${c}"/></svg>`
	},
	pendulum: {
		label: 'Pendulum',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#081214"/><line x1="34" y1="10" x2="66" y2="10" stroke="${c}" stroke-width="3" stroke-linecap="round"/><line x1="50" y1="10" x2="50" y2="44" stroke="${c}" stroke-width="2.2" stroke-dasharray="3 2"/><polygon points="50,44 63,62 50,86 37,62" fill="${c}" fill-opacity="0.26" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><line x1="37" y1="62" x2="63" y2="62" stroke="${c}" stroke-width="2"/><path d="M22 68 A32 32 0 0 0 32 82" fill="none" stroke="${c}" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/><path d="M78 68 A32 32 0 0 1 68 82" fill="none" stroke="${c}" stroke-opacity="0.55" stroke-width="2" stroke-linecap="round"/></svg>`
	},
	scrying_orb: {
		label: 'Scrying Orb',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#10081c"/><circle cx="50" cy="44" r="30" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="3.2"/><path d="M32 36 Q44 24 58 30" fill="none" stroke="#ffffff" stroke-opacity="0.65" stroke-width="2.5" stroke-linecap="round"/><path d="M30 50 Q50 38 70 50 Q50 62 30 50 Z" fill="none" stroke="${c}" stroke-width="2"/><circle cx="50" cy="50" r="5" fill="${c}"/><polygon points="30,86 70,86 62,73 38,73" fill="${c}" fill-opacity="0.3" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/></svg>`
	},
	zener_eye: {
		label: 'Oracle Eye',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#120a04"/><circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M12 50 Q50 18 88 50 Q50 82 12 50 Z" fill="none" stroke="${c}" stroke-width="3.5"/><circle cx="50" cy="50" r="14" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="3"/><circle cx="50" cy="50" r="6" fill="${c}"/></svg>`
	},
	zener_star: {
		label: 'Zener Star',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#0d0b1a"/><polygon points="50,10 61,38 91,38 67,56 76,85 50,67 24,85 33,56 9,38 39,38" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="50" cy="50" r="8" fill="${c}"/></svg>`
	},
	wave_scope: {
		label: 'PEAR Scope',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#06140c"/><rect x="10" y="10" width="80" height="80" rx="12" fill="none" stroke="${c}" stroke-width="3"/><path d="M14 50 Q28 16 42 50 T70 50 T86 32" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cx="86" cy="32" r="4.5" fill="#ffffff"/></svg>`
	},
	quantum_atom: {
		label: 'Qubit Core',
		svg: (c) => `<svg viewBox="0 0 100 100" xmlns="http://w3.org"><rect width="100" height="100" fill="#080c18"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(30 50 50)" fill="none" stroke="${c}" stroke-width="2.8"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(-30 50 50)" fill="none" stroke="${c}" stroke-width="2.8"/><ellipse cx="50" cy="50" rx="40" ry="15" transform="rotate(90 50 50)" fill="none" stroke="${c}" stroke-width="2.8"/><circle cx="50" cy="50" r="9" fill="${c}"/></svg>`
	}
};
function sanitizeHexColor(hex) {
	return /^#[0-9a-fA-F]{6}$/.test(String(hex || '').trim()) ? String(hex).trim() : '#e6b828';
}

function renderAvatarHTML(prof, sizePx = 44) {
	const p = prof || {};
	const color = sanitizeHexColor(p.avatar_color);
	if (p.avatar_type === 'upload' && typeof p.avatar_val === 'string' && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(p.avatar_val) && p.avatar_val.length <= 35000) {
		return `<div class="avatar-frame" style="width:${sizePx}px;height:${sizePx}px;border-color:${color};"><img src="${p.avatar_val}" alt="Avatar" /></div>`;
	}
	const key = (p.avatar_val && AVATAR_PRESETS[p.avatar_val]) ? p.avatar_val : 'void_cat';
	return `<div class="avatar-frame" style="width:${sizePx}px;height:${sizePx}px;border-color:${color};">${AVATAR_PRESETS[key].svg(color)}</div>`;
}

const STORAGE_KEY = 'bq_lab_state_v2';
let appState = {
	theme: 0,
	activeProfile: 'SUBJECT 1',
	profiles: {
		'SUBJECT 1': { runs: 0, zenerBest: 0, pearBest: 0.0, binBest: 0, syncs: [], diary: [] }
	}
};

function loadState() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('bq_lab_state_v1');
		if (raw) {
			appState = Object.assign(appState, JSON.parse(raw));
		}
	} catch (e) {}
}

function saveState() {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function showToast(msg) {
	const el = document.getElementById('toast');
	el.textContent = msg;
	el.style.display = 'block';
	clearTimeout(window._toastTimer);
	window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 3400);
}

function applyTheme(idx) {
	appState.theme = Number(idx) || 0;
	const t = THEMES[appState.theme];
	const r = document.documentElement.style;
	r.setProperty('--bg-top', t.bgTop);
	r.setProperty('--bg-bot', t.bgBot);
	r.setProperty('--card', t.card);
	r.setProperty('--card-hi', t.cardHi);
	r.setProperty('--accent', t.accent);
	r.setProperty('--accent2', t.accent2);
	r.setProperty('--glow', t.glow);
	r.setProperty('--txt', t.txt);
	r.setProperty('--sub', t.sub);
	document.getElementById('themeSelect').value = String(appState.theme);
	saveState();
}

function ensureProfile(name) {
	const clean = (name || 'SUBJECT 1').trim().toUpperCase().slice(0, 12);
	if (!appState.profiles[clean]) {
		appState.profiles[clean] = { runs: 0, zenerBest: 0, pearBest: 0.0, binBest: 0, syncs: [], diary: [] };
	}
	return clean;
}

function createManualProfile() {
	const name = prompt('Enter Researcher / Subject Name (max 12 chars):');
	if (!name || !name.trim()) return;
	const clean = ensureProfile(name);
	appState.activeProfile = clean;
	saveState();
	renderAll();
	showToast(`Switched to ${clean}`);
}
function computeSipTag6(msg) {
	const MASK = 0xFFFFFFFFFFFFFFFFn;
	let v0 = 0x42515F5A454E4552n ^ 0x736f6d6570736575n;
	let v1 = 0x5F48575F4B455936n ^ 0x646f72616e646f6dn;
	let v2 = 0x42515F5A454E4552n ^ 0x6c7967656e657261n;
	let v3 = 0x5F48575F4B455936n ^ 0x7465646279746573n;

	const rotl = (x, b) => ((x << b) | (x >> (64n - b))) & MASK;
	const sipRound = () => {
		v0 = (v0 + v1) & MASK; v1 = rotl(v1, 13n) ^ v0; v0 = rotl(v0, 32n);
		v2 = (v2 + v3) & MASK; v3 = rotl(v3, 16n) ^ v2;
		v0 = (v0 + v3) & MASK; v3 = rotl(v3, 21n) ^ v0;
		v2 = (v2 + v1) & MASK; v1 = rotl(v1, 17n) ^ v2; v2 = rotl(v2, 32n);
	};

	const bytes = new TextEncoder().encode(msg);
	const blocks = Math.floor(bytes.length / 8);
	for (let i = 0; i < blocks; i++) {
		let m = 0n;
		for (let j = 0; j < 8; j++) m |= BigInt(bytes[i * 8 + j]) << BigInt(j * 8);
		v3 ^= m;
		sipRound(); sipRound();
		v0 ^= m;
	}
	let last = BigInt(bytes.length & 0xff) << 56n;
	for (let i = blocks * 8; i < bytes.length; i++) last |= BigInt(bytes[i]) << BigInt((i & 7) * 8);
	v3 ^= last;
	sipRound(); sipRound();
	v0 ^= last;
	v2 ^= 0xffn;
	sipRound(); sipRound(); sipRound(); sipRound();

	const tag = Number((v0 ^ v1 ^ v2 ^ v3) & 0xFFFFFFn);
	return tag.toString(16).toUpperCase().padStart(6, '0');
}

function parseBatchRuns(batchStr) {
	if (!batchStr) return [];
	return batchStr.split(',').map(token => {
		const m = token.trim().match(/^(\d+):([ZPB])([+-]?\d+(?:\.\d+)?)$/);
		if (!m) return null;
		const runId = parseInt(m[1], 10);
		const typeCh = m[2];
		const val = parseFloat(m[3]);
		if (typeCh === 'Z') {
			return {
				runId,
				exp: 'Zener Precognition',
				rawScore: val + '/25 (' + (((val - 5) / 2) >= 0 ? '+' : '') + ((val - 5) / 2).toFixed(2) + 'σ)',
				zScore: Number(((val - 5) / 2).toFixed(2))
			};
		}
		if (typeCh === 'P') {
			return {
				runId,
				exp: 'PEAR Candle / Wave',
				rawScore: (val >= 0 ? '+' : '') + val.toFixed(2) + 'σ',
				zScore: Number(val.toFixed(2))
			};
		}
		return {
			runId,
			exp: 'Binary Psi Field',
			rawScore: val + '/24 (' + (((val - 12) / 2.4495) >= 0 ? '+' : '') + ((val - 12) / 2.4495).toFixed(2) + 'σ)',
			zScore: Number(((val - 12) / 2.4495).toFixed(2))
		};
	}).filter(Boolean);
}

function parsePayloadString(raw) {
	if (!raw) return null;
	let str = raw.trim();
	if (str.includes('?d=')) {
		str = decodeURIComponent(str.split('?d=')[1].split('&')[0]);
	}
	if (str.startsWith('BQLAB|')) {
		const parts = str.split('|');
		if (parts.length < 6) return null;
		return {
			name: parts[1],
			runs: parseInt(parts[2].replace(/\D/g, ''), 10) || 0,
			zenerBest: parseInt(parts[3].split(':')[1], 10) || 0,
			pearBest: parseFloat(parts[4].split(':')[1]) || 0,
			binBest: parseInt(parts[5].split(':')[1], 10) || 0,
			batchRuns: [],
			verified: false
		};
	}
	const parts = str.split('|');
	if (parts.length >= 7) {
		const coreData = parts.slice(0, 6).join('|');
		const sig = (parts[6] || '').trim().toUpperCase();
		const verified = (sig.length === 6 && computeSipTag6(coreData) === sig);
		return {
			name: parts[0],
			runs: parseInt(parts[1], 10) || 0,
			zenerBest: parseInt(parts[2], 10) || 0,
			pearBest: parseFloat(parts[3]) || 0,
			binBest: parseInt(parts[4], 10) || 0,
			batchRuns: parseBatchRuns(parts[5]),
			verified,
			sig,
			rawPayload: str
		};
	}
	if (parts.length >= 5) {
		return {
			name: parts[0],
			runs: parseInt(parts[1], 10) || 0,
			zenerBest: parseInt(parts[2], 10) || 0,
			pearBest: parseFloat(parts[3]) || 0,
			binBest: parseInt(parts[4], 10) || 0,
			batchRuns: [],
			verified: false
		};
	}
	return null;
}

function applyParsedSync(data, noteText = '') {
	const name = ensureProfile(data.name);
	if (appState.profiles['SUBJECT 1'] && appState.profiles['SUBJECT 1'].runs === 0 && Object.keys(appState.profiles).length > 1) {
		delete appState.profiles['SUBJECT 1'];
	}
	appState.activeProfile = name;
	const p = appState.profiles[name];
	if (!p.syncedRunIds) p.syncedRunIds = [];
	if (!p.rawQrStrings) p.rawQrStrings = [];
	if (data.verified && data.rawPayload && !p.rawQrStrings.includes(data.rawPayload)) {
		p.rawQrStrings.push(data.rawPayload);
	}	
	const prevRuns = p.runs;

	const hasAnyScore = (data.zenerBest > 0 || data.pearBest !== 0 || data.binBest > 0 || (data.batchRuns && data.batchRuns.length > 0));
	const incomingRuns = hasAnyScore ? Math.max(1, data.runs) : data.runs;

	p.runs = Math.max(p.runs, incomingRuns);
	p.zenerBest = Math.max(p.zenerBest, data.zenerBest);
	p.pearBest = Math.max(p.pearBest, data.pearBest);
	p.binBest = Math.max(p.binBest, data.binBest);

	const bestZ = Math.max((p.zenerBest - 5) / 2, p.pearBest, (p.binBest - 12) / 2.4495);
	const syncId = 'SYNC-' + (p.syncs.length + 1);
	const nowIso = new Date().toISOString();

	p.syncs.unshift({
		id: syncId,
		ts: nowIso,
		runs: p.runs,
		deltaRuns: Math.max(0, incomingRuns - prevRuns),
		zenerBest: p.zenerBest,
		pearBest: p.pearBest,
		binBest: p.binBest,
		peakZ: Number(bestZ.toFixed(2)),
		verified: !!data.verified
	});

	let addedBatchCount = 0;
	if (data.batchRuns && data.batchRuns.length > 0) {
		data.batchRuns.slice().reverse().forEach(r => {
			if (p.syncedRunIds.includes(r.runId)) return;
			p.syncedRunIds.push(r.runId);
			addedBatchCount++;
			const tags = ['QR Sync'];
			if (data.verified) tags.push('HW Verified');
			p.diary.unshift({
				id: 'RUN-' + r.runId + '-' + Date.now(),
				runId: r.runId,
				ts: nowIso,
				syncRef: 'Run #' + r.runId + ' (' + syncId + ')',
				exp: r.exp,
				rawScore: r.rawScore,
				zScore: r.zScore,
				tags,
				notes: noteText.trim() || ('Hardware Run #' + r.runId + ' synced from ESP32-S3.')
			});
		});
		p.diary.sort((a, b) => (b.runId || 0) - (a.runId || 0));
	}

	if (addedBatchCount === 0 && incomingRuns > prevRuns) {
		for (let rid = prevRuns + 1; rid <= incomingRuns; rid++) {
			if (p.syncedRunIds.includes(rid)) continue;
			p.syncedRunIds.push(rid);
			addedBatchCount++;
			const tags = ['QR Sync'];
			if (data.verified) tags.push('HW Verified');
			p.diary.unshift({
				id: 'RUN-' + rid + '-' + Date.now(),
				runId: rid,
				ts: nowIso,
				syncRef: 'Run #' + rid + ' (' + syncId + ')',
				exp: 'Handheld QR Sync',
				rawScore: 'Zen ' + p.zenerBest + '/25 | PEAR ' + (p.pearBest >= 0 ? '+' : '') + p.pearBest.toFixed(2) + 'σ | Bin ' + p.binBest + '/24',
				zScore: Number(bestZ.toFixed(2)),
				tags,
				notes: noteText.trim() || ('Hardware Run #' + rid + ' synced from ESP32-S3.')
			});
		}
		p.diary.sort((a, b) => (b.runId || 0) - (a.runId || 0));
	}

	saveState();
	renderAll();
	const vBadge = data.verified ? ' [HW VERIFIED]' : '';
	showToast('Synced ' + name + ' • +' + addedBatchCount + ' New Runs' + vBadge);
}

function getRankTitle(runs) {
	if (runs >= 100) return 'LV.5 SAGE';
	if (runs >= 50) return 'LV.4 ORACLE';
	if (runs >= 20) return 'LV.3 ADEPT';
	if (runs >= 5) return 'LV.2 SEEKER';
	return 'LV.1 NOVICE';
}

function evaluateUnlockedBadges(p) {
	const unlocked = new Set();
	const effectiveRuns = (p.zenerBest > 0 || p.pearBest !== 0 || p.binBest > 0) ? Math.max(1, p.runs) : p.runs;

	if (effectiveRuns >= 1) unlocked.add(0);
	if (effectiveRuns >= 10) unlocked.add(1);
	if (effectiveRuns >= 25) unlocked.add(2);
	if (effectiveRuns >= 50) unlocked.add(3);
	if (effectiveRuns >= 100) unlocked.add(4);

	const dayCounts = {};
	[...p.syncs, ...p.diary].forEach(item => {
		const day = (item.ts || '').slice(0, 10);
		if (day) dayCounts[day] = (dayCounts[day] || 0) + 1;
	});
	const maxPerDay = Math.max(0, ...Object.values(dayCounts));
	const uniqueDays = Object.keys(dayCounts).length;
	if (maxPerDay >= 3 || effectiveRuns >= 3) unlocked.add(5);
	if (maxPerDay >= 7) unlocked.add(6);
	if (effectiveRuns >= 30 && uniqueDays >= 1) unlocked.add(7);
	if (uniqueDays >= 365) unlocked.add(8);

	if (p.zenerBest >= 7) unlocked.add(9);
	if (p.zenerBest >= 9) unlocked.add(10);
	if (p.zenerBest >= 11) unlocked.add(11);
	if (p.pearBest >= 1.0) unlocked.add(12);
	if (p.pearBest >= 1.96) unlocked.add(13);
	if (p.binBest >= 15) unlocked.add(14);
	if (p.binBest >= 17) unlocked.add(15);

	p.diary.forEach(d => {
		if (d.zScore <= -1.65) unlocked.add(16);
	});
	if (p.zenerBest > 0 && p.pearBest !== 0 && p.binBest > 0) unlocked.add(17);

	return unlocked;
}
