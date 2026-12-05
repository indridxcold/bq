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
	{ code:'7/d', icon:'✡', title:'DEEP IMMERSION', desc:'Complete 7 runs in 1 day' },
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
			sig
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
	} else {
		p.diary.unshift({
			id: 'LOG-' + Date.now(),
			ts: nowIso,
			syncRef: syncId + ' (Run #' + p.runs + ')',
			exp: 'Handheld QR Sync',
			rawScore: 'Zen ' + p.zenerBest + '/25 | PEAR ' + (p.pearBest >= 0 ? '+' : '') + p.pearBest.toFixed(2) + 'σ | Bin ' + p.binBest + '/24',
			zScore: Number(bestZ.toFixed(2)),
			tags: data.verified ? ['QR Sync', 'HW Verified'] : ['QR Sync'],
			notes: noteText.trim() || 'Synced telemetry snapshot from ESP32-S3 console.'
		});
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
