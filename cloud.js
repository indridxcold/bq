const SUPABASE_URL = 'https://kskqaftztokbffmrrzmh.' + 'supabase.co';
const SUPABASE_KEY = 'sb_publishable_Xc9jQKSjExhjXf5azFaquw_jKXUC0KN';
const AUTH_STORAGE_KEY = 'bq_sb_session_v1';

let sbSession = null;
let cloudProfile = null;

function sbHeaders(withAuth = false) {
	const h = {
		'apikey': SUPABASE_KEY,
		'Content-Type': 'application/json'
	};
	if (withAuth && sbSession && sbSession.access_token) {
		h['Authorization'] = 'Bearer ' + sbSession.access_token;
	}
	return h;
}

async function initSupabase() {
	try {
		const saved = localStorage.getItem(AUTH_STORAGE_KEY);
		if (saved) sbSession = JSON.parse(saved);
	} catch (e) { sbSession = null; }

	if (sbSession && sbSession.user) {
		await loadMyCloudProfile();
	}
	updateCloudAuthUI();
}

async function loadMyCloudProfile(fallbackHandle = '') {
	if (!sbSession || !sbSession.user) { cloudProfile = null; return; }
	try {
		const res = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + sbSession.user.id + '&select=*', {
			headers: sbHeaders(true)
		});
		const rows = await res.json();
		if (Array.isArray(rows) && rows.length > 0) {
			cloudProfile = rows[0];
			return;
		}
		// Auto-create missing profile row if auth user exists without a profile yet
		const baseHandle = (fallbackHandle || appState.activeProfile || 'RESEARCHER').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) || 'SUBJECT';
		const cRes = await fetch(SUPABASE_URL + '/rest/v1/profiles', {
			method: 'POST',
			headers: Object.assign({}, sbHeaders(true), { 'Prefer': 'return=representation' }),
			body: JSON.stringify({ id: sbSession.user.id, username: baseHandle })
		});
		if (cRes.ok) {
			const created = await cRes.json();
			cloudProfile = (Array.isArray(created) && created[0]) ? created[0] : null;
		} else {
			const errMsg = await cRes.text();
			showToast('Profile DB: ' + errMsg.slice(0, 70));
			const altHandle = baseHandle.slice(0, 10) + '_' + Math.floor(100 + Math.random() * 899);
			const retry = await fetch(SUPABASE_URL + '/rest/v1/profiles', {
				method: 'POST',
				headers: Object.assign({}, sbHeaders(true), { 'Prefer': 'return=representation' }),
				body: JSON.stringify({ id: sbSession.user.id, username: altHandle })
			});
			const retryRows = await retry.json();
			cloudProfile = (Array.isArray(retryRows) && retryRows[0]) ? retryRows[0] : null;
		}
	} catch (e) {
		cloudProfile = null;
	}
}

function updateCloudAuthUI() {
	const box = document.getElementById('cloudAuthStatus');
	if (!box) return;
	box.innerHTML = '';

	if (sbSession && sbSession.user && cloudProfile) {
		const badge = document.createElement('span');
		badge.style.cssText = 'color:var(--ok);font-family:var(--font-mono);font-size:12px;';
		badge.textContent = 'ONLINE: ' + cloudProfile.username + ' (' + (cloudProfile.total_runs || 0) + ' Cloud Runs)';

		const btnUp = document.createElement('button');
		btnUp.className = 'primary';
		btnUp.textContent = 'Upload Local Runs to Cloud';
		btnUp.onclick = syncLocalToCloud;

		const btnPub = document.createElement('button');
		btnPub.className = 'secondary';
		btnPub.textContent = 'View Public Profile';
		btnPub.onclick = () => openPublicProfile(cloudProfile.username);

		const btnOut = document.createElement('button');
		btnOut.className = 'ghost';
		btnOut.textContent = 'Sign Out';
		btnOut.onclick = cloudSignOut;

		box.appendChild(badge);
		box.appendChild(btnUp);
		box.appendChild(btnPub);
		box.appendChild(btnOut);
	} else {
		const label = document.createElement('span');
		label.style.cssText = 'font-size:12px;color:var(--sub);font-family:var(--font-mono);';
		label.textContent = 'CLOUD RESEARCH SYNC:';

		const btnIn = document.createElement('button');
		btnIn.className = 'primary';
		btnIn.textContent = 'Sign In / Create Account';
		btnIn.onclick = openAuthModal;

		box.appendChild(label);
		box.appendChild(btnIn);
	}
}

function openAuthModal() {
	document.getElementById('syncModalTitle').textContent = 'Researcher Cloud Account';
	const body = document.getElementById('syncModalBody');
	body.innerHTML = '';

	const userIn = document.createElement('input');
	userIn.id = 'authUser';
	userIn.placeholder = 'Public Handle (for new accounts, e.g. CALEB)';

	const emailIn = document.createElement('input');
	emailIn.id = 'authEmail';
	emailIn.type = 'email';
	emailIn.placeholder = 'Email address';

	const passIn = document.createElement('input');
	passIn.id = 'authPass';
	passIn.type = 'password';
	passIn.placeholder = 'Password (min 6 characters)';

	const row = document.createElement('div');
	row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;';

	const btnLogin = document.createElement('button');
	btnLogin.className = 'primary';
	btnLogin.textContent = 'Sign In';
	btnLogin.onclick = () => handleEmailAuth(false);

	const btnReg = document.createElement('button');
	btnReg.className = 'secondary';
	btnReg.textContent = 'Create Account';
	btnReg.onclick = () => handleEmailAuth(true);

	row.appendChild(btnLogin);
	row.appendChild(btnReg);
	body.appendChild(userIn);
	body.appendChild(emailIn);
	body.appendChild(passIn);
	body.appendChild(row);
	document.getElementById('syncModal').classList.add('open');
}

async function handleEmailAuth(isSignUp) {
	const email = document.getElementById('authEmail').value.trim();
	const password = document.getElementById('authPass').value;
	const handle = (document.getElementById('authUser').value.trim() || appState.activeProfile).toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 14);

	if (!email || password.length < 6) {
		showToast('Enter valid email & 6+ char password');
		return;
	}

	const endpoint = isSignUp ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
	try {
		const res = await fetch(SUPABASE_URL + endpoint, {
			method: 'POST',
			headers: sbHeaders(false),
			body: JSON.stringify(isSignUp ? { email, password, data: { username: handle } } : { email, password })
		});
		const data = await res.json();
		if (!res.ok) {
			showToast(data.msg || data.error_description || 'Authentication failed');
			return;
		}
		sbSession = data;
		localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sbSession));

		if (isSignUp && sbSession.user) {
			const pRes = await fetch(SUPABASE_URL + '/rest/v1/profiles', {
				method: 'POST',
				headers: Object.assign({}, sbHeaders(true), { 'Prefer': 'return=representation' }),
				body: JSON.stringify({
					id: sbSession.user.id,
					username: handle || ('SUBJECT_' + Math.floor(Math.random() * 9999))
				})
			});
			if (!pRes.ok) {
				const errTxt = await pRes.text();
				showToast('Handle error: ' + errTxt.slice(0, 60));
				return;
			}
		}

		await loadMyCloudProfile(handle);
		updateCloudAuthUI();
		closeSyncModal();
		showToast(isSignUp ? 'Researcher Account Created!' : 'Signed In!');
	} catch (err) {
		showToast('Err: ' + (err && err.message ? err.message : err));
	}
}

function cloudSignOut() {
	sbSession = null;
	cloudProfile = null;
	localStorage.removeItem(AUTH_STORAGE_KEY);
	updateCloudAuthUI();
	showToast('Signed out');
}

async function syncLocalToCloud() {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	const p = appState.profiles[appState.activeProfile];
	const validRuns = (p.diary || []).filter(d => d.runId && d.exp !== 'Handheld QR Sync');
	if (!validRuns.length) {
		showToast('Scan a handheld QR page with runs first');
		return;
	}

	const rows = validRuns.map(r => ({
		user_id: sbSession.user.id,
		device_run_id: r.runId,
		exp_type: r.exp,
		raw_score: r.rawScore || String(r.zScore),
		z_score: Number(r.zScore) || 0,
		tags: (r.tags || []).filter(t => t !== 'QR Sync' && t !== 'HW Verified'),
		notes: r.notes || '',
		hw_verified: (r.tags || []).includes('HW Verified')
	}));

	const res = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?on_conflict=user_id,device_run_id', {
		method: 'POST',
		headers: Object.assign({}, sbHeaders(true), { 'Prefer': 'resolution=merge-duplicates' }),
		body: JSON.stringify(rows)
	});
	if (!res.ok) {
		showToast('Upload failed (' + res.status + ')');
		return;
	}

	const maxId = Math.max(...rows.map(r => r.device_run_id));
	await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + sbSession.user.id, {
		method: 'PATCH',
		headers: sbHeaders(true),
		body: JSON.stringify({
			total_runs: Math.max((cloudProfile && cloudProfile.total_runs) || 0, maxId),
			continuous_verified: (rows.length >= maxId)
		})
	});

	await loadMyCloudProfile();
	updateCloudAuthUI();
	showToast('Uploaded ' + rows.length + ' run(s) to Cloud!');
}

async function loadGlobalLabData() {
	const expFilter = document.getElementById('filterExp').value;
	const tagFilter = document.getElementById('filterTag').value;
	const verOnly = document.getElementById('filterVerified').checked;

	let url = SUPABASE_URL + '/rest/v1/quantum_runs?select=*,profiles(username,continuous_verified)&order=recorded_at.desc&limit=200';
	if (expFilter !== 'ALL') url += '&exp_type=eq.' + encodeURIComponent(expFilter);
	if (verOnly) url += '&hw_verified=eq.true';
	if (tagFilter !== 'ALL') url += '&tags=cs.{' + encodeURIComponent(tagFilter) + '}';

	const list = document.getElementById('globalRunsList');
	const summary = document.getElementById('globalStatsSummary');
	const res = await fetch(url, { headers: sbHeaders(false) });
	const data = await res.json();
	if (!res.ok || !Array.isArray(data)) { list.textContent = 'Error loading global dataset.'; return; }

	const avgZ = data.length ? (data.reduce((s, r) => s + Number(r.z_score), 0) / data.length) : 0;
	const sigCount = data.filter(r => Number(r.z_score) >= 1.65).length;
	summary.textContent = 'Showing ' + data.length + ' Runs • Mean Z: ' + (avgZ >= 0 ? '+' : '') + avgZ.toFixed(3) + 'σ • Top 5% Hits (≥+1.65σ): ' + sigCount;

	list.innerHTML = '';
	if (!data.length) { list.textContent = 'No runs match these filters yet.'; return; }

	data.forEach(r => {
		const row = document.createElement('div');
		row.className = 'diary-entry';
		const uName = r.profiles ? r.profiles.username : 'UNKNOWN';
		const contBadge = (r.profiles && r.profiles.continuous_verified) ? ' • 100% CONTINUOUS' : '';
		const hwBadge = r.hw_verified ? ' • HW VERIFIED' : '';

		const meta = document.createElement('div');
		meta.className = 'diary-meta';

		const left = document.createElement('span');
		const uLink = document.createElement('a');
		uLink.href = '#';
		uLink.style.cssText = 'color:var(--accent);font-weight:700;text-decoration:underline;';
		uLink.textContent = uName;
		uLink.onclick = (e) => { e.preventDefault(); openPublicProfile(uName); };
		left.appendChild(uLink);
		left.appendChild(document.createTextNode(' • Run #' + r.device_run_id + ' • ' + r.exp_type));

		const right = document.createElement('span');
		right.textContent = r.raw_score + hwBadge + contBadge;

		meta.appendChild(left);
		meta.appendChild(right);

		const note = document.createElement('div');
		note.style.cssText = 'font-size:12px;color:var(--sub);';
		note.textContent = r.notes || '';

		row.appendChild(meta);
		row.appendChild(note);
		list.appendChild(row);
	});
}

async function loadLeaderboards() {
	const url = SUPABASE_URL + '/rest/v1/quantum_runs?select=*,profiles(username,total_runs,continuous_verified)&hw_verified=eq.true&order=z_score.desc&limit=25';
	const res = await fetch(url, { headers: sbHeaders(false) });
	const data = await res.json();
	const box = document.getElementById('leaderboardList');
	if (!Array.isArray(data) || !data.length) { box.textContent = 'No hardware-verified runs uploaded yet.'; return; }

	box.innerHTML = '';
	data.forEach((r, idx) => {
		const item = document.createElement('div');
		item.className = 'diary-entry';
		const uName = r.profiles ? r.profiles.username : 'UNKNOWN';
		const meta = document.createElement('div');
		meta.className = 'diary-meta';

		const left = document.createElement('span');
		left.textContent = '#' + (idx + 1) + ' ';
		const link = document.createElement('a');
		link.href = '#';
		link.style.cssText = 'color:var(--accent);font-weight:800;';
		link.textContent = uName;
		link.onclick = (e) => { e.preventDefault(); openPublicProfile(uName); };
		left.appendChild(link);
		left.appendChild(document.createTextNode(' • ' + r.exp_type + ' (Run #' + r.device_run_id + ')'));

		const right = document.createElement('span');
		right.style.color = 'var(--accent2)';
		right.textContent = (Number(r.z_score) >= 0 ? '+' : '') + Number(r.z_score).toFixed(2) + 'σ';

		meta.appendChild(left);
		meta.appendChild(right);
		item.appendChild(meta);
		box.appendChild(item);
	});
}

async function openPublicProfile(username) {
	switchTab('community', document.getElementById('tabCommunityBtn'));
	showCommunitySub('profile');
	const box = document.getElementById('publicProfileCard');
	box.textContent = 'Loading profile for ' + username + '...';

	const pRes = await fetch(SUPABASE_URL + '/rest/v1/profiles?username=eq.' + encodeURIComponent(username) + '&select=*', { headers: sbHeaders(false) });
	const pRows = await pRes.json();
	const prof = pRows && pRows[0];
	if (!prof) { box.textContent = 'Profile not found.'; return; }

	const rRes = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?user_id=eq.' + prof.id + '&order=device_run_id.desc&limit=50', { headers: sbHeaders(false) });
	const runs = await rRes.json();
	box.innerHTML = '';

	const title = document.createElement('div');
	title.style.cssText = 'font-size:18px;font-weight:800;color:var(--accent);margin-bottom:4px;';
	title.textContent = prof.username + (prof.continuous_verified ? ' [100% CONTINUOUS LOG]' : '');

	const sub = document.createElement('div');
	sub.style.cssText = 'font-size:12px;font-family:var(--font-mono);color:var(--sub);margin-bottom:12px;';
	sub.textContent = 'Total Recorded Runs: ' + (prof.total_runs || 0) + ' • Public Uploaded Runs: ' + (Array.isArray(runs) ? runs.length : 0);

	box.appendChild(title);
	box.appendChild(sub);

	(Array.isArray(runs) ? runs : []).forEach(r => {
		const entry = document.createElement('div');
		entry.className = 'diary-entry';
		entry.textContent = 'Run #' + r.device_run_id + ' • ' + r.exp_type + ' • ' + r.raw_score + (r.notes ? ' — ' + r.notes : '');
		box.appendChild(entry);
	});
}

async function loadForumPosts() {
	const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts?select=*,profiles(username)&order=created_at.desc&limit=40', { headers: sbHeaders(false) });
	const data = await res.json();
	const box = document.getElementById('forumList');
	if (!Array.isArray(data) || !data.length) { box.textContent = 'No discussions yet. Start the first research thread!'; return; }

	box.innerHTML = '';
	data.forEach(p => {
		const card = document.createElement('div');
		card.className = 'diary-entry';

		const meta = document.createElement('div');
		meta.className = 'diary-meta';
		meta.textContent = '[' + p.category + '] by ' + (p.profiles ? p.profiles.username : 'USER') + ' • ' + new Date(p.created_at).toLocaleDateString();

		const h = document.createElement('div');
		h.style.cssText = 'font-weight:700;font-size:14px;color:var(--accent);margin-bottom:4px;';
		h.textContent = p.title;

		const b = document.createElement('div');
		b.style.cssText = 'font-size:13px;line-height:1.45;';
		b.textContent = p.body;

		card.appendChild(meta);
		card.appendChild(h);
		card.appendChild(b);
		box.appendChild(card);
	});
}

async function submitForumPost() {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	const category = document.getElementById('forumCat').value;
	const title = document.getElementById('forumTitle').value.trim();
	const body = document.getElementById('forumBody').value.trim();
	if (!title || !body) { showToast('Enter title and message'); return; }

	const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts', {
		method: 'POST',
		headers: sbHeaders(true),
		body: JSON.stringify({ user_id: sbSession.user.id, category, title, body })
	});
	if (!res.ok) { showToast('Failed to post thread'); return; }

	document.getElementById('forumTitle').value = '';
	document.getElementById('forumBody').value = '';
	showToast('Thread published');
	loadForumPosts();
}
