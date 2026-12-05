const SUPABASE_URL = 'https://kskqaftztokbffmrrzmh.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Xc9jQKSjExhjXf5azFaquw_jKXUC0KN';

let sbClient = null;
let cloudUser = null;
let cloudProfile = null;

function initSupabase() {
	if (window.supabase && window.supabase.createClient) {
		sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
		checkCloudSession();
	}
}

async function checkCloudSession() {
	if (!sbClient) return;
	const { data } = await sbClient.auth.getSession();
	cloudUser = data && data.session ? data.session.user : null;
	if (cloudUser) {
		const { data: prof } = await sbClient.from('profiles').select('*').eq('id', cloudUser.id).single();
		cloudProfile = prof || null;
	} else {
		cloudProfile = null;
	}
	updateCloudAuthUI();
}

function updateCloudAuthUI() {
	const box = document.getElementById('cloudAuthStatus');
	if (!box) return;
	if (cloudUser && cloudProfile) {
		box.innerHTML = '';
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
		box.innerHTML = '';
		const btnIn = document.createElement('button');
		btnIn.className = 'primary';
		btnIn.textContent = 'Sign In / Create Researcher Account';
		btnIn.onclick = openAuthModal;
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
	if (!sbClient) { showToast('Cloud library loading...'); return; }
	const email = document.getElementById('authEmail').value.trim();
	const password = document.getElementById('authPass').value;
	const handle = (document.getElementById('authUser').value.trim() || appState.activeProfile).toUpperCase().replace(/[^A-Z0-9_ -]/g, '').slice(0, 14);

	if (!email || password.length < 6) {
		showToast('Enter valid email & 6+ char password');
		return;
	}

	if (isSignUp) {
		const { data, error } = await sbClient.auth.signUp({ email, password });
		if (error) { showToast(error.message); return; }
		if (data.user) {
			const { error: pErr } = await sbClient.from('profiles').insert({
				id: data.user.id,
				username: handle || 'RESEARCHER_' + Math.floor(Math.random() * 9999)
			});
			if (pErr) { showToast('Handle taken or error: ' + pErr.message); return; }
		}
		showToast('Account created!');
	} else {
		const { error } = await sbClient.auth.signInWithPassword({ email, password });
		if (error) { showToast(error.message); return; }
		showToast('Signed in');
	}
	closeSyncModal();
	await checkCloudSession();
}

async function cloudSignOut() {
	if (sbClient) await sbClient.auth.signOut();
	cloudUser = null;
	cloudProfile = null;
	updateCloudAuthUI();
	showToast('Signed out');
}

async function syncLocalToCloud() {
	if (!sbClient || !cloudUser) { openAuthModal(); return; }
	const p = appState.profiles[appState.activeProfile];
	const validRuns = (p.diary || []).filter(d => d.runId && d.exp !== 'Handheld QR Sync');
	if (!validRuns.length) {
		showToast('No individual hardware runs to upload yet');
		return;
	}

	const rows = validRuns.map(r => ({
		user_id: cloudUser.id,
		device_run_id: r.runId,
		exp_type: r.exp,
		raw_score: r.rawScore || String(r.zScore),
		z_score: Number(r.zScore) || 0,
		tags: (r.tags || []).filter(t => t !== 'QR Sync' && t !== 'HW Verified'),
		notes: r.notes || '',
		hw_verified: (r.tags || []).includes('HW Verified')
	}));

	const { error } = await sbClient.from('quantum_runs').upsert(rows, { onConflict: 'user_id,device_run_id' });
	if (error) { showToast('Upload failed: ' + error.message); return; }

	const maxId = Math.max(...rows.map(r => r.device_run_id));
	const isContinuous = (rows.length >= maxId);
	await sbClient.from('profiles').update({
		total_runs: Math.max(cloudProfile.total_runs || 0, maxId),
		continuous_verified: isContinuous
	}).eq('id', cloudUser.id);

	await checkCloudSession();
	showToast('Uploaded ' + rows.length + ' run(s) to Global Lab!');
}

async function loadGlobalLabData() {
	if (!sbClient) return;
	const expFilter = document.getElementById('filterExp').value;
	const tagFilter = document.getElementById('filterTag').value;
	const verOnly = document.getElementById('filterVerified').checked;

	let q = sbClient.from('quantum_runs').select('*, profiles(username, continuous_verified)').order('recorded_at', { ascending: false }).limit(200);
	if (expFilter !== 'ALL') q = q.eq('exp_type', expFilter);
	if (verOnly) q = q.eq('hw_verified', true);
	if (tagFilter !== 'ALL') q = q.contains('tags', [tagFilter]);

	const { data, error } = await q;
	const list = document.getElementById('globalRunsList');
	const summary = document.getElementById('globalStatsSummary');
	if (error || !data) { list.textContent = 'Error loading global dataset.'; return; }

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
	if (!sbClient) return;
	const { data } = await sbClient.from('quantum_runs').select('*, profiles(username, total_runs, continuous_verified)').eq('hw_verified', true).order('z_score', { ascending: false }).limit(25);
	const box = document.getElementById('leaderboardList');
	if (!data || !data.length) { box.textContent = 'No hardware-verified runs uploaded yet.'; return; }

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
	if (!sbClient) return;
	switchTab('community', document.getElementById('tabCommunityBtn'));
	showCommunitySub('profile');
	const box = document.getElementById('publicProfileCard');
	box.textContent = 'Loading profile for ' + username + '...';

	const { data: prof } = await sbClient.from('profiles').select('*').eq('username', username).single();
	if (!prof) { box.textContent = 'Profile not found.'; return; }

	const { data: runs } = await sbClient.from('quantum_runs').select('*').eq('user_id', prof.id).order('device_run_id', { ascending: false }).limit(50);
	box.innerHTML = '';

	const title = document.createElement('div');
	title.style.cssText = 'font-size:18px;font-weight:800;color:var(--accent);margin-bottom:4px;';
	title.textContent = prof.username + (prof.continuous_verified ? ' [100% CONTINUOUS LOG]' : '');

	const sub = document.createElement('div');
	sub.style.cssText = 'font-size:12px;font-family:var(--font-mono);color:var(--sub);margin-bottom:12px;';
	sub.textContent = 'Total Recorded Runs: ' + (prof.total_runs || 0) + ' • Public Uploaded Runs: ' + (runs ? runs.length : 0);

	box.appendChild(title);
	box.appendChild(sub);

	(runs || []).forEach(r => {
		const entry = document.createElement('div');
		entry.className = 'diary-entry';
		entry.textContent = 'Run #' + r.device_run_id + ' • ' + r.exp_type + ' • ' + r.raw_score + (r.notes ? ' — ' + r.notes : '');
		box.appendChild(entry);
	});
}

async function loadForumPosts() {
	if (!sbClient) return;
	const { data } = await sbClient.from('forum_posts').select('*, profiles(username)').order('created_at', { ascending: false }).limit(40);
	const box = document.getElementById('forumList');
	if (!data || !data.length) { box.textContent = 'No discussions yet. Start the first research thread!'; return; }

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
	if (!sbClient || !cloudUser) { openAuthModal(); return; }
	const category = document.getElementById('forumCat').value;
	const title = document.getElementById('forumTitle').value.trim();
	const body = document.getElementById('forumBody').value.trim();
	if (!title || !body) { showToast('Enter title and message'); return; }

	const { error } = await sbClient.from('forum_posts').insert({ user_id: cloudUser.id, category, title, body });
	if (error) { showToast(error.message); return; }

	document.getElementById('forumTitle').value = '';
	document.getElementById('forumBody').value = '';
	showToast('Thread published');
	loadForumPosts();
}

