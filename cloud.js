const SUPABASE_URL = 'https://kskqaftztokbffmrrzmh.' + 'supabase.co';
const SUPABASE_KEY = 'sb_publishable_Xc9jQKSjExhjXf5azFaquw_jKXUC0KN';
const AUTH_STORAGE_KEY = 'bq_sb_session_v1';

let sbSession = null;
let cloudProfile = null;
let forumState = { view: 'index', category: null, threadId: null, page: 1 };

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

async function refreshSupabaseSession() {
	if (!sbSession || !sbSession.refresh_token) return false;
	try {
		const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
			method: 'POST',
			headers: sbHeaders(false),
			body: JSON.stringify({ refresh_token: sbSession.refresh_token })
		});
		if (!res.ok) return false;
		const data = await res.json();
		if (data && data.access_token) {
			sbSession = data;
			localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sbSession));
			return true;
		}
	} catch (e) {}
	return false;
}

async function initSupabase() {
	try {
		const saved = localStorage.getItem(AUTH_STORAGE_KEY);
		if (saved) sbSession = JSON.parse(saved);
	} catch (e) { sbSession = null; }

	if (sbSession && sbSession.user) {
		await refreshSupabaseSession();
		await loadMyCloudProfile();
		await syncCloudToLocal(true);
	}
	updateCloudAuthUI();
}

async function loadMyCloudProfile(fallbackHandle = '') {
	if (!sbSession || !sbSession.user) { cloudProfile = null; return; }
	try {
		let res = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + sbSession.user.id + '&select=*', {
			headers: sbHeaders(true)
		});
		if (res.status === 401 && await refreshSupabaseSession()) {
			res = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + sbSession.user.id + '&select=*', {
				headers: sbHeaders(true)
			});
		}
		const rows = await res.json();
		if (Array.isArray(rows) && rows.length > 0) {
			cloudProfile = rows[0];
			return;
		}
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
			if (errMsg.includes('23503') || cRes.status === 401) { cloudSignOut(); return; }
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
		const left = document.createElement('div');
		left.style.cssText = 'display:flex;align-items:center;gap:10px;cursor:pointer;';
		left.title = 'Click to edit your Avatar & Bio';
		left.onclick = openEditProfileModal;
		left.innerHTML = renderAvatarHTML(cloudProfile, 40);

		const infoWrap = document.createElement('div');
		const badge = document.createElement('div');
		badge.style.cssText = 'color:var(--ok);font-family:var(--font-mono);font-size:12px;font-weight:700;';
		badge.textContent = 'ONLINE: ' + cloudProfile.username + ' (' + (cloudProfile.total_runs || 0) + ' Cloud Runs)';
		const hint = document.createElement('div');
		hint.style.cssText = 'color:var(--sub);font-size:11px;';
		hint.textContent = cloudProfile.bio ? cloudProfile.bio : 'Click avatar or "Edit Avatar & Bio" to customize your profile';
		infoWrap.appendChild(badge);
		infoWrap.appendChild(hint);
		left.appendChild(infoWrap);

		const right = document.createElement('div');
		right.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';

		const btnForum = document.createElement('button');
		btnForum.className = 'primary';
		btnForum.textContent = '💬 Forum';
		btnForum.onclick = openForumDirect;

		const btnEdit = document.createElement('button');
		btnEdit.className = 'secondary';
		btnEdit.textContent = '✎ Edit Avatar & Bio';
		btnEdit.onclick = openEditProfileModal;

		const btnUp = document.createElement('button');
		btnUp.className = 'primary';
		btnUp.textContent = '☁ Upload to Cloud';
		btnUp.title = 'Save your handheld runs from this device up to the cloud';
		btnUp.onclick = syncLocalToCloud;

		const btnDown = document.createElement('button');
		btnDown.className = 'ghost';
		btnDown.textContent = '☁ Download from Cloud';
		btnDown.title = 'Restore saved cloud runs onto a new or cleared device';
		btnDown.onclick = () => syncCloudToLocal(false);

		const btnPub = document.createElement('button');
		btnPub.className = 'ghost';
		btnPub.textContent = 'My Profile';
		btnPub.onclick = () => openPublicProfile(cloudProfile.username);

		const btnOut = document.createElement('button');
		btnOut.className = 'ghost';
		btnOut.textContent = 'Sign Out';
		btnOut.onclick = cloudSignOut;

		right.appendChild(btnForum);
		right.appendChild(btnEdit);
		right.appendChild(btnUp);
		right.appendChild(btnDown);
		right.appendChild(btnPub);
		right.appendChild(btnOut);

		box.appendChild(left);
		box.appendChild(right);
	} else {
		const label = document.createElement('span');
		label.style.cssText = 'font-size:12px;color:var(--txt);font-family:var(--font-mono);font-weight:700;';
		label.textContent = 'BIO-QUANTUM CLOUD & FORUM:';

		const right = document.createElement('div');
		right.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';

		const btnForum = document.createElement('button');
		btnForum.className = 'secondary';
		btnForum.textContent = '💬 Browse Research Forum';
		btnForum.onclick = openForumDirect;

		const btnIn = document.createElement('button');
		btnIn.className = 'primary';
		btnIn.textContent = 'Sign In / Create Account';
		btnIn.onclick = openAuthModal;

		right.appendChild(btnForum);
		right.appendChild(btnIn);
		box.appendChild(label);
		box.appendChild(right);
	}
function renderMyProfilePreviewCard() {
	const box = document.getElementById('myProfilePreviewCard');
	if (!box) return;
	if (sbSession && sbSession.user && cloudProfile) {
		const contTag = cloudProfile.continuous_verified ? ' <span class="mini-pill">100% CONTINUOUS LOG</span>' : '';
		const bioHtml = cloudProfile.bio
			? escapeHtml(cloudProfile.bio)
			: '<span style="color:var(--sub);font-style:italic;">No researcher bio set yet — tap "Edit Avatar &amp; Bio" above to introduce yourself.</span>';
		box.innerHTML =
			'<div style="display:flex;align-items:flex-start;gap:14px;background:var(--bg-bot);padding:14px;border-radius:12px;border:1px solid rgba(255,255,255,0.12);">' +
				renderAvatarHTML(cloudProfile, 68) +
				'<div style="flex:1;min-width:0;">' +
					'<div style="font-size:17px;font-weight:800;color:var(--accent);">' + escapeHtml(cloudProfile.username) + contTag + '</div>' +
					'<div style="font-size:11px;font-family:var(--font-mono);color:var(--accent2);margin:2px 0 6px;">' + getRankTitle(cloudProfile.total_runs || 0) + ' • ' + (cloudProfile.total_runs || 0) + ' Cloud Runs</div>' +
					'<div style="font-size:13px;color:var(--txt);line-height:1.45;">' + bioHtml + '</div>' +
				'</div>' +
			'</div>';
	} else {
		box.innerHTML =
			'<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;background:var(--bg-bot);padding:14px;border-radius:12px;border:1px dashed var(--accent);">' +
				'<div style="font-size:13px;color:var(--txt);line-height:1.45;flex:1;min-width:200px;">' +
					'<strong style="color:var(--accent);">Sign in or create a Researcher Account</strong> to customize your avatar &amp; bio, sync runs across devices, and join the ZenPsi Lab community.' +
				'</div>' +
				'<button class="primary" onclick="openAuthModal()">Sign In / Create Account</button>' +
			'</div>';
	}
}
	
}

function isStaffModerator() {
	return !!(cloudProfile && (cloudProfile.role === 'admin' || cloudProfile.role === 'moderator'));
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
	passIn.placeholder = 'Password (min 8 characters)';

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

	if (!email || password.length < 8) {
		showToast('Enter valid email & 8+ char password');
		return;
	}

	const endpoint = isSignUp ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
	const payload = isSignUp
		? { email, password, data: { username: handle } }
		: { email, password };

	try {
		const res = await fetch(SUPABASE_URL + endpoint, {
			method: 'POST',
			headers: sbHeaders(false),
			body: JSON.stringify(payload)
		});
		const data = await res.json();
		if (!res.ok) {
			showToast(data.msg || data.error_description || 'Authentication failed');
			return;
		}
		sbSession = data;
		localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sbSession));

		await loadMyCloudProfile(handle);
		await syncCloudToLocal(true);
		updateCloudAuthUI();
		closeSyncModal();
		showToast(isSignUp ? 'Researcher Account Created!' : 'Signed In & Cloud Synced!');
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

async function syncCloudToLocal(silent = false) {
	if (!sbSession || !sbSession.user || !cloudProfile) {
		if (!silent) openAuthModal();
		return;
	}
	try {
		const prevProfile = appState.profiles[appState.activeProfile] || { runs: 0, zenerBest: 0, pearBest: 0, binBest: 0, diary: [] };
		let res = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?user_id=eq.' + sbSession.user.id + '&order=device_run_id.asc&limit=500', {
			headers: sbHeaders(true)
		});
		if (res.status === 401 && await refreshSupabaseSession()) {
			res = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?user_id=eq.' + sbSession.user.id + '&order=device_run_id.asc&limit=500', {
				headers: sbHeaders(true)
			});
		}
		if (!res.ok) {
			if (!silent) showToast('Download failed (' + res.status + ')');
			return;
		}
		const cloudRuns = await res.json();
		if (!Array.isArray(cloudRuns)) return;

		const profName = ensureProfile(cloudProfile.username);
		if (appState.profiles['SUBJECT 1'] && appState.profiles['SUBJECT 1'].runs === 0 && Object.keys(appState.profiles).length > 1) {
			delete appState.profiles['SUBJECT 1'];
		}
		appState.activeProfile = profName;
		const p = appState.profiles[profName];
		if (!p.syncedRunIds) p.syncedRunIds = [];

		p.zenerBest = Math.max(p.zenerBest, prevProfile.zenerBest || 0);
		p.pearBest = Math.max(p.pearBest, prevProfile.pearBest || 0);
		p.binBest = Math.max(p.binBest, prevProfile.binBest || 0);

		let addedCount = 0;
		cloudRuns.forEach(r => {
			const rid = Number(r.device_run_id);
			const rawStr = String(r.raw_score || '');
			const zVal = Number(r.z_score) || 0;

			if (r.exp_type === 'Zener Precognition') {
				const hits = parseInt(rawStr.split('/')[0], 10);
				if (!isNaN(hits)) p.zenerBest = Math.max(p.zenerBest, hits);
			} else if (r.exp_type === 'Binary Psi Field') {
				const hits = parseInt(rawStr.split('/')[0], 10);
				if (!isNaN(hits)) p.binBest = Math.max(p.binBest, hits);
			} else if (r.exp_type === 'PEAR Candle / Wave') {
				p.pearBest = Math.max(p.pearBest, zVal);
			}

			if (!p.syncedRunIds.includes(rid)) {
				p.syncedRunIds.push(rid);
				addedCount++;
				const tags = Array.isArray(r.tags) ? [...r.tags] : [];
				if (!tags.includes('Cloud Sync')) tags.push('Cloud Sync');
				if (r.hw_verified && !tags.includes('HW Verified')) tags.push('HW Verified');

				p.diary.unshift({
					id: 'CLOUD-' + rid,
					runId: rid,
					ts: r.recorded_at || new Date().toISOString(),
					syncRef: 'Cloud Run #' + rid,
					exp: r.exp_type,
					rawScore: rawStr,
					zScore: zVal,
					tags,
					notes: r.notes || ('Cloud Run #' + rid + ' pulled from researcher archive.')
				});
			}
		});

		const maxRunId = cloudRuns.length ? Math.max(...cloudRuns.map(r => Number(r.device_run_id) || 0)) : 0;
		p.runs = Math.max(p.runs, prevProfile.runs || 0, Number(cloudProfile.total_runs) || 0, maxRunId, p.diary.length);
		p.diary.sort((a, b) => (b.runId || 0) - (a.runId || 0));

		saveState();
		renderAll();
		if (!silent) {
			showToast('Downloaded ' + addedCount + ' new run(s) • Total: ' + p.runs);
		}
	} catch (e) {
		if (!silent) showToast('Download error');
	}
}

async function syncLocalToCloud() {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	const allProfiles = Object.values(appState.profiles || {});
	const activeP = appState.profiles[appState.activeProfile] || { runs: 0, diary: [] };

	const byRunId = new Map();
	allProfiles.forEach(prof => {
		(prof.diary || []).forEach(d => {
			if (d.runId && d.exp !== 'Handheld QR Sync') {
				byRunId.set(Number(d.runId), d);
			}
		});
	});

	const highestLocalRuns = Math.max(
		Number(activeP.runs) || 0,
		...allProfiles.map(prof => Number(prof.runs) || 0),
		byRunId.size
	);

	for (let rid = 1; rid <= highestLocalRuns; rid++) {
		if (!byRunId.has(rid)) {
			const fallbackEntry = (activeP.diary || []).find(d => !d.runId) || {};
			const zVal = Number(fallbackEntry.zScore) || Number(activeP.pearBest) || Number(((activeP.zenerBest - 5) / 2).toFixed(2)) || 0;
			const expType = (fallbackEntry.exp && fallbackEntry.exp !== 'Handheld QR Sync')
				? fallbackEntry.exp
				: (activeP.pearBest !== 0 ? 'PEAR Candle / Wave' : (activeP.zenerBest > 0 ? 'Zener Precognition' : 'Binary Psi Field'));
			const rawStr = fallbackEntry.rawScore || ((zVal >= 0 ? '+' : '') + zVal.toFixed(2) + 'σ');

			byRunId.set(rid, {
				runId: rid,
				exp: expType,
				rawScore: rawStr,
				zScore: zVal,
				tags: fallbackEntry.tags || [],
				notes: fallbackEntry.notes || ('Hardware Run #' + rid + ' synced from handheld.')
			});
		}
	}

	const validRuns = Array.from(byRunId.values());
	if (!validRuns.length) {
		showToast('Scan a handheld QR page with runs first');
		return;
	}

	const rows = validRuns.map(r => ({
		user_id: sbSession.user.id,
		device_run_id: Number(r.runId),
		exp_type: r.exp,
		raw_score: r.rawScore || String(r.zScore),
		z_score: Number(r.zScore) || 0,
		tags: (r.tags || []).filter(t => t !== 'QR Sync' && t !== 'HW Verified' && t !== 'Cloud Sync'),
		notes: r.notes || '',
		hw_verified: false
	}));

	let res = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?on_conflict=user_id,device_run_id', {
		method: 'POST',
		headers: Object.assign({}, sbHeaders(true), { 'Prefer': 'resolution=merge-duplicates' }),
		body: JSON.stringify(rows)
	});
	if (res.status === 401 && await refreshSupabaseSession()) {
		res = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?on_conflict=user_id,device_run_id', {
			method: 'POST',
			headers: Object.assign({}, sbHeaders(true), { 'Prefer': 'resolution=merge-duplicates' }),
			body: JSON.stringify(rows)
		});
	}
	if (!res.ok) {
		showToast('Upload failed (' + res.status + ') — try signing in again');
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
	const rawPayloads = [];
	allProfiles.forEach(prof => {
		(prof.rawQrStrings || []).forEach(qr => {
			if (!rawPayloads.includes(qr)) rawPayloads.push(qr);
		});
	});
	for (const qrPayload of rawPayloads) {
		try {
			await fetch(SUPABASE_URL + '/functions/v1/verify-qr-batch', {
				method: 'POST',
				headers: sbHeaders(true),
				body: JSON.stringify({ qrPayload })
			});
		} catch (e) {}
	}
	await loadMyCloudProfile();
	updateCloudAuthUI();
	showToast('Uploaded ' + rows.length + ' run(s) to Cloud!');
}

let editAvatarDraft = { type: 'preset', val: 'zener_eye', color: '#e6b828' };

function openEditProfileModal() {
	if (!sbSession || !sbSession.user || !cloudProfile) { openAuthModal(); return; }
	editAvatarDraft = {
		type: cloudProfile.avatar_type || 'preset',
		val: cloudProfile.avatar_val || 'zener_eye',
		color: cloudProfile.avatar_color || '#e6b828'
	};

	document.getElementById('syncModalTitle').textContent = 'Edit Researcher Avatar & Bio';
	const body = document.getElementById('syncModalBody');
	body.innerHTML = `
		<div style="display:flex;align-items:center;gap:12px;background:var(--bg-bot);padding:10px;border-radius:10px;">
			<div id="avatarEditPreview">${renderAvatarHTML(editAvatarDraft, 64)}</div>
			<div style="font-size:12px;color:var(--sub);">
				<strong style="color:var(--txt);display:block;">${cloudProfile.username}</strong>
				Choose a lab emblem + tint color, or upload a square portrait (auto-scaled to 128×128 px).
			</div>
		</div>
		<div style="font-size:11px;font-family:var(--font-mono);color:var(--accent);">1. BUILT-IN LAB EMBLEMS:</div>
		<div class="avatar-preset-grid" id="avatarPresetGrid"></div>
		<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--bg-bot);padding:8px 10px;border-radius:10px;">
			<label style="font-size:12px;color:var(--sub);">Emblem / Frame Accent Color:</label>
			<input type="color" id="avatarColorInput" value="${editAvatarDraft.color}" style="width:46px;height:32px;padding:2px;cursor:pointer;" />
		</div>
		<div style="font-size:11px;font-family:var(--font-mono);color:var(--accent);">2. OR UPLOAD CUSTOM IMAGE (128×128 MAX):</div>
		<input type="file" id="avatarUploadInput" accept="image/png,image/jpeg,image/webp" />
		<div style="font-size:11px;font-family:var(--font-mono);color:var(--accent);">3. RESEARCHER BIO (MAX 160 CHARS):</div>
		<textarea id="profileBioInput" rows="3" maxlength="160" placeholder="Describe your psi focus protocols, meditation background, or hardware setup...">${cloudProfile.bio || ''}</textarea>
		<button class="primary" onclick="saveProfileCustomization()">Save Avatar &amp; Bio</button>
	`;

	const grid = document.getElementById('avatarPresetGrid');
	Object.entries(AVATAR_PRESETS).forEach(([key, item]) => {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'avatar-preset-btn' + (editAvatarDraft.type === 'preset' && editAvatarDraft.val === key ? ' selected' : '');
		btn.innerHTML = item.svg(editAvatarDraft.color) + '<span>' + item.label + '</span>';
		btn.querySelector('svg').style.cssText = 'width:40px;height:40px;border-radius:8px;';
		btn.onclick = () => {
			editAvatarDraft.type = 'preset';
			editAvatarDraft.val = key;
			refreshAvatarEditorPreview();
		};
		grid.appendChild(btn);
	});

	document.getElementById('avatarColorInput').oninput = (e) => {
		editAvatarDraft.color = e.target.value;
		refreshAvatarEditorPreview();
	};

	document.getElementById('avatarUploadInput').onchange = (e) => {
		const file = e.target.files[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = (ev) => {
			const img = new Image();
			img.onload = () => {
				const canvas = document.createElement('canvas');
				canvas.width = 128;
				canvas.height = 128;
				const ctx = canvas.getContext('2d');
				const side = Math.min(img.width, img.height);
				const sx = (img.width - side) / 2;
				const sy = (img.height - side) / 2;
				ctx.drawImage(img, sx, sy, side, side, 0, 0, 128, 128);
				editAvatarDraft.type = 'upload';
				editAvatarDraft.val = canvas.toDataURL('image/webp', 0.82);
				refreshAvatarEditorPreview();
				showToast('Portrait scaled to 128×128 px');
			};
			img.src = ev.target.result;
		};
		reader.readAsDataURL(file);
	};

	document.getElementById('syncModal').classList.add('open');
}

function refreshAvatarEditorPreview() {
	const prev = document.getElementById('avatarEditPreview');
	if (prev) prev.innerHTML = renderAvatarHTML(editAvatarDraft, 64);
	document.querySelectorAll('#avatarPresetGrid .avatar-preset-btn').forEach((btn, idx) => {
		const key = Object.keys(AVATAR_PRESETS)[idx];
		btn.classList.toggle('selected', editAvatarDraft.type === 'preset' && editAvatarDraft.val === key);
		const svgEl = btn.querySelector('svg');
		if (svgEl) {
			const tmp = document.createElement('div');
			tmp.innerHTML = AVATAR_PRESETS[key].svg(editAvatarDraft.color);
			tmp.firstChild.style.cssText = 'width:40px;height:40px;border-radius:8px;';
			svgEl.replaceWith(tmp.firstChild);
		}
	});
}

async function saveProfileCustomization() {
	if (!sbSession || !sbSession.user) return;
	const bio = document.getElementById('profileBioInput').value.trim().slice(0, 160);
	const payload = {
		avatar_type: editAvatarDraft.type,
		avatar_val: editAvatarDraft.val,
		avatar_color: editAvatarDraft.color,
		bio
	};
	const res = await fetch(SUPABASE_URL + '/rest/v1/profiles?id=eq.' + sbSession.user.id, {
		method: 'PATCH',
		headers: sbHeaders(true),
		body: JSON.stringify(payload)
	});
	if (!res.ok) {
		showToast('Could not save profile (' + res.status + ')');
		return;
	}
	await loadMyCloudProfile();
	updateCloudAuthUI();
	closeSyncModal();
	showToast('Researcher Avatar & Bio Updated!');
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
	const runCount = Array.isArray(runs) ? runs.length : 0;
	const contTag = prof.continuous_verified ? ' <span class="mini-pill">100% CONTINUOUS LOG</span>' : '';
	const bioHtml = prof.bio ? escapeHtml(prof.bio) : '<span style="color:var(--sub);font-style:italic;">No researcher bio set yet.</span>';
	const isMe = (cloudProfile && cloudProfile.username === prof.username);

	box.innerHTML =
		'<div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:14px;background:var(--bg-bot);padding:14px;border-radius:12px;border:1px solid rgba(255,255,255,0.12);margin-bottom:12px;">' +
			'<div style="display:flex;align-items:flex-start;gap:14px;flex:1;min-width:220px;">' +
				renderAvatarHTML(prof, 72) +
				'<div style="flex:1;">' +
					'<div style="font-size:18px;font-weight:800;color:var(--accent);">' + escapeHtml(prof.username) + contTag + '</div>' +
					'<div style="font-size:11px;font-family:var(--font-mono);color:var(--accent2);margin:2px 0 6px;">' + getRankTitle(prof.total_runs || 0) + ' • ' + (prof.total_runs || 0) + ' Total Runs • ' + runCount + ' Cloud Runs</div>' +
					'<div style="font-size:13px;color:var(--txt);line-height:1.45;">' + bioHtml + '</div>' +
				'</div>' +
			'</div>' +
			(isMe ? '<button class="secondary" onclick="openEditProfileModal()">✎ Edit Avatar &amp; Bio</button>' : '') +
		'</div>';

	(Array.isArray(runs) ? runs : []).forEach(r => {
		const entry = document.createElement('div');
		entry.className = 'diary-entry';
		entry.textContent = 'Run #' + r.device_run_id + ' • ' + r.exp_type + ' • ' + r.raw_score + (r.notes ? ' — ' + r.notes : '');
		box.appendChild(entry);
	});
}

async function fetchAllForumPosts() {
	const url = SUPABASE_URL + '/rest/v1/forum_posts?select=*,profiles!forum_posts_user_id_fkey(username,total_runs,avatar_type,avatar_val,avatar_color,bio)&order=created_at.asc&limit=500';
	const res = await fetch(url, { headers: sbHeaders(false) });
	if (!res.ok) {
		console.warn('Forum fetch status:', res.status, await res.text());
		return [];
	}
	const rows = await res.json();
	return Array.isArray(rows) ? rows : [];
}

function escapeHtml(str) {
	return String(str || '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

async function renderForumIndex() {
	forumState = { view: 'index', category: null, threadId: null, page: 1 };
	const container = document.getElementById('forumContainer');
	if (!container) return;
	container.innerHTML = '<div class="stat-box" style="font-family:var(--font-mono);font-size:12px;">Loading Bio-Quantum Research Boards...</div>';

	const allPosts = await fetchAllForumPosts();
	const threads = allPosts.filter(p => !p.parent_id);
	const replies = allPosts.filter(p => p.parent_id);

	const replyCountByThread = {};
	const latestActivityByThread = {};
	threads.forEach(t => {
		replyCountByThread[t.id] = 0;
		latestActivityByThread[t.id] = t;
	});
	replies.forEach(r => {
		if (replyCountByThread[r.parent_id] !== undefined) {
			replyCountByThread[r.parent_id]++;
			latestActivityByThread[r.parent_id] = r;
		}
	});

	container.innerHTML = '';

	const topBar = document.createElement('div');
	topBar.className = 'forum-breadcrumb';
	topBar.innerHTML = '<span><strong>FORUM INDEX</strong> • 5 Research Boards</span>';
	const btnNew = document.createElement('button');
	btnNew.className = 'primary';
	btnNew.textContent = '+ New Topic';
	btnNew.onclick = () => openNewTopicModal(FORUM_BOARDS[0].id);
	topBar.appendChild(btnNew);
	container.appendChild(topBar);

	const sections = ['Research & Field Data', 'Engineering & Lab Commons'];
	sections.forEach(secName => {
		const secBox = document.createElement('div');
		secBox.className = 'forum-section-box';

		const secHead = document.createElement('div');
		secHead.className = 'forum-section-title';
		secHead.textContent = secName;
		secBox.appendChild(secHead);

		FORUM_BOARDS.filter(b => b.section === secName).forEach(board => {
			const bThreads = threads.filter(t => t.category === board.id);
			const bPostsTotal = bThreads.reduce((acc, t) => acc + 1 + (replyCountByThread[t.id] || 0), 0);

			let latestThread = null;
			let latestItem = null;
			bThreads.forEach(t => {
				const act = latestActivityByThread[t.id] || t;
				if (!latestItem || new Date(act.created_at) > new Date(latestItem.created_at)) {
					latestItem = act;
					latestThread = t;
				}
			});

			const card = document.createElement('div');
			card.className = 'board-card';
			card.onclick = () => renderForumCategory(board.id, 1);

			let latestHtml = '<div style="color:var(--sub);">No topics yet</div>';
			if (latestThread && latestItem) {
				const uName = latestItem.is_deleted ? '[Deleted Researcher]' : (latestItem.profiles ? latestItem.profiles.username : 'RESEARCHER');
				const dtStr = new Date(latestItem.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
				latestHtml =
					'<div style="font-weight:700;color:var(--accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(latestThread.title) + '</div>' +
					'<div style="color:var(--sub);margin-top:2px;">by <strong>' + escapeHtml(uName) + '</strong> • ' + dtStr + '</div>';
			}

			card.innerHTML =
				'<div class="board-main">' +
					'<div class="board-icon-box">' + board.icon + '</div>' +
					'<div>' +
						'<div style="font-weight:800;font-size:15px;color:var(--txt);">' + escapeHtml(board.title) + '</div>' +
						'<div style="font-size:12px;color:var(--sub);margin-top:3px;line-height:1.4;">' + escapeHtml(board.desc) + '</div>' +
					'</div>' +
				'</div>' +
				'<div class="board-stats-group">' +
					'<div class="board-stat-pill"><strong>' + bThreads.length + '</strong><span>Topics</span></div>' +
					'<div class="board-stat-pill"><strong>' + bPostsTotal + '</strong><span>Posts</span></div>' +
					'<div class="board-latest-box">' + latestHtml + '</div>' +
				'</div>';

			secBox.appendChild(card);
		});

		container.appendChild(secBox);
	});

	const recentBox = document.createElement('div');
	recentBox.className = 'forum-section-box';
	const rHead = document.createElement('div');
	rHead.className = 'forum-section-title';
	rHead.textContent = 'Latest Lab Activity Across All Boards';
	recentBox.appendChild(rHead);

	const recentItems = allPosts.slice().reverse().slice(0, 5);
	if (!recentItems.length) {
		const empty = document.createElement('div');
		empty.style.cssText = 'font-size:12px;color:var(--sub);';
		empty.textContent = 'No transmissions recorded yet. Click "+ New Topic" to start the first thread.';
		recentBox.appendChild(empty);
	} else {
		recentItems.forEach(item => {
			const parentThread = item.parent_id ? threads.find(t => t.id === item.parent_id) : item;
			if (!parentThread) return;
			const uName = item.is_deleted ? '[Deleted Researcher]' : (item.profiles ? item.profiles.username : 'RESEARCHER');
			const dt = new Date(item.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
			const row = document.createElement('div');
			row.className = 'diary-entry';
			row.style.cssText = 'margin-bottom:0;cursor:pointer;';
			row.onclick = () => renderForumThread(parentThread.id);
			row.innerHTML =
				'<div class="diary-meta">' +
					'<span>' + (item.parent_id ? 'REPLY' : 'TOPIC') + ' in <strong>' + escapeHtml(parentThread.category) + '</strong></span>' +
					'<span>' + escapeHtml(uName) + ' • ' + dt + '</span>' +
				'</div>' +
				'<div style="font-size:13px;font-weight:700;color:var(--accent);">' + escapeHtml(parentThread.title) + '</div>';
			recentBox.appendChild(row);
		});
	}
	container.appendChild(recentBox);
}
async function renderForumCategory(categoryId, page = 1) {
	forumState = { view: 'category', category: categoryId, threadId: null, page };
	const container = document.getElementById('forumContainer');
	if (!container) return;
	container.innerHTML = '<div class="stat-box" style="font-family:var(--font-mono);font-size:12px;">Loading Board Topics...</div>';

	const board = FORUM_BOARDS.find(b => b.id === categoryId) || { id: categoryId, title: categoryId, desc: '' };
	const allPosts = await fetchAllForumPosts();
	const catThreads = allPosts.filter(p => !p.parent_id && p.category === categoryId);
	const replies = allPosts.filter(p => p.parent_id);

	const replyMap = {};
	const lastPostMap = {};
	catThreads.forEach(t => {
		replyMap[t.id] = 0;
		lastPostMap[t.id] = t;
	});
	replies.forEach(r => {
		if (replyMap[r.parent_id] !== undefined) {
			replyMap[r.parent_id]++;
			lastPostMap[r.parent_id] = r;
		}
	});

	catThreads.sort((a, b) => {
		if (!!b.is_pinned !== !!a.is_pinned) return b.is_pinned ? 1 : -1;
		return new Date(lastPostMap[b.id].created_at) - new Date(lastPostMap[a.id].created_at);
	});

	const perPage = 10;
	const totalPages = Math.max(1, Math.ceil(catThreads.length / perPage));
	const safePage = Math.min(Math.max(1, page), totalPages);
	const pageItems = catThreads.slice((safePage - 1) * perPage, safePage * perPage);

	container.innerHTML = '';

	const nav = document.createElement('div');
	nav.className = 'forum-breadcrumb';
	const crumbLeft = document.createElement('div');
	const backLink = document.createElement('a');
	backLink.href = '#';
	backLink.style.cssText = 'color:var(--accent);text-decoration:underline;';
	backLink.textContent = 'Forum Index';
	backLink.onclick = (e) => { e.preventDefault(); renderForumIndex(); };
	crumbLeft.appendChild(backLink);
	crumbLeft.appendChild(document.createTextNode(' > ' + board.title));

	const btnNew = document.createElement('button');
	btnNew.className = 'primary';
	btnNew.textContent = '+ New Topic';
	btnNew.onclick = () => openNewTopicModal(categoryId);

	nav.appendChild(crumbLeft);
	nav.appendChild(btnNew);
	container.appendChild(nav);

	const box = document.createElement('div');
	box.className = 'forum-section-box';
	const head = document.createElement('div');
	head.className = 'forum-section-title';
	head.textContent = board.title + ' (' + catThreads.length + ' Topics)';
	box.appendChild(head);

	if (!pageItems.length) {
		const empty = document.createElement('div');
		empty.style.cssText = 'font-size:13px;color:var(--sub);padding:10px 0;';
		empty.textContent = 'No topics in this board yet. Click "+ New Topic" to start the first discussion!';
		box.appendChild(empty);
	} else {
		pageItems.forEach(t => {
			const isDel = !!t.is_deleted;
			const prof = isDel
				? { username: '[Deleted Researcher]', total_runs: 0, avatar_type: 'preset', avatar_val: 'scrying_orb', avatar_color: '#666666' }
				: (t.profiles || {});
			const uName = prof.username || 'RESEARCHER';
			const byline = isDel
				? 'Started by <span style="font-style:italic;">[Deleted Researcher]</span>'
				: 'Started by <strong>' + escapeHtml(uName) + '</strong> (' + getRankTitle(prof.total_runs || 0) + ')';

			const lastP = lastPostMap[t.id] || t;
			const lastUser = lastP.is_deleted
				? '[Deleted Researcher]'
				: ((lastP.profiles && lastP.profiles.username) ? lastP.profiles.username : uName);
			const lastDt = new Date(lastP.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
			const preview = isDel ? '[Original post removed by author]' : (t.body || '').replace(/\s+/g, ' ').slice(0, 95);
			const pinBadge = t.is_pinned ? '<span class="mini-pill" style="border-color:var(--accent);color:var(--accent);margin-right:6px;">📌 PINNED</span>' : '';
			const runBadge = (!isDel && t.attached_run) ? '<span class="mini-pill" style="margin-left:6px;">VERIFIED RUN #' + t.attached_run.device_run_id + '</span>' : '';
			const card = document.createElement('div');
			card.className = 'thread-card';
			card.onclick = () => renderForumThread(t.id);

			card.innerHTML =
				renderAvatarHTML(prof, 44) +
				'<div style="min-width:0;">' +
					'<div style="font-weight:800;font-size:14px;color:var(--accent);">' + pinBadge + escapeHtml(t.title) + runBadge + '</div>' +
					'<div style="font-size:12px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">' + escapeHtml(preview) + '</div>' +
					'<div style="font-size:11px;font-family:var(--font-mono);color:var(--sub);margin-top:4px;">' + byline + '</div>' +
				'</div>' +
				'<div class="board-stats-group">' +
					'<div class="board-stat-pill"><strong>' + (replyMap[t.id] || 0) + '</strong><span>Replies</span></div>' +
					'<div class="board-latest-box">' +
						'<div style="color:var(--sub);">Last reply by</div>' +
						'<div style="font-weight:700;color:var(--txt);">' + escapeHtml(lastUser) + ' • ' + lastDt + '</div>' +
					'</div>' +
				'</div>';

			box.appendChild(card);
		});

	}
	container.appendChild(box);

	if (totalPages > 1) {
		const pag = document.createElement('div');
		pag.className = 'forum-breadcrumb';
		pag.innerHTML = '<span>Page ' + safePage + ' of ' + totalPages + '</span>';
		const btns = document.createElement('div');
		btns.style.cssText = 'display:flex;gap:6px;';
		if (safePage > 1) {
			const bPrev = document.createElement('button');
			bPrev.className = 'secondary';
			bPrev.textContent = '< Prev';
			bPrev.onclick = () => renderForumCategory(categoryId, safePage - 1);
			btns.appendChild(bPrev);
		}
		if (safePage < totalPages) {
			const bNext = document.createElement('button');
			bNext.className = 'secondary';
			bNext.textContent = 'Next >';
			bNext.onclick = () => renderForumCategory(categoryId, safePage + 1);
			btns.appendChild(bNext);
		}
		pag.appendChild(btns);
		container.appendChild(pag);
	}
}

async function renderForumThread(threadId) {
	forumState.view = 'thread';
	forumState.threadId = threadId;
	const container = document.getElementById('forumContainer');
	if (!container) return;
	container.innerHTML = '<div class="stat-box" style="font-family:var(--font-mono);font-size:12px;">Loading Transmission Thread...</div>';

	const allPosts = await fetchAllForumPosts();
	const topic = allPosts.find(p => p.id === threadId);
	if (!topic) {
		renderForumIndex();
		return;
	}
	const threadReplies = allPosts.filter(p => p.parent_id === threadId);
	const posts = [topic, ...threadReplies];
	const upvoteCounts = {};
	const myUpvotedIds = new Set();
	try {
		const postIds = posts.map(p => p.id).join(',');
		const uRes = await fetch(SUPABASE_URL + '/rest/v1/post_upvotes?post_id=in.(' + postIds + ')&select=post_id,user_id', { headers: sbHeaders(false) });
		const uRows = await uRes.json();
		if (Array.isArray(uRows)) {
			uRows.forEach(u => {
				upvoteCounts[u.post_id] = (upvoteCounts[u.post_id] || 0) + 1;
				if (sbSession && sbSession.user && u.user_id === sbSession.user.id) myUpvotedIds.add(u.post_id);
			});
		}
	} catch (e) {}

	container.innerHTML = '';

	const nav = document.createElement('div');
	nav.className = 'forum-breadcrumb';
	const left = document.createElement('div');

	const idxLink = document.createElement('a');
	idxLink.href = '#';
	idxLink.style.cssText = 'color:var(--accent);text-decoration:underline;';
	idxLink.textContent = 'Forum Index';
	idxLink.onclick = (e) => { e.preventDefault(); renderForumIndex(); };

	const catLink = document.createElement('a');
	catLink.href = '#';
	catLink.style.cssText = 'color:var(--accent);text-decoration:underline;';
	catLink.textContent = topic.category;
	catLink.onclick = (e) => { e.preventDefault(); renderForumCategory(topic.category, 1); };

	left.appendChild(idxLink);
	left.appendChild(document.createTextNode(' > '));
	left.appendChild(catLink);
	left.appendChild(document.createTextNode(' > ' + topic.title));
	nav.appendChild(left);
	container.appendChild(nav);

	const titleBox = document.createElement('div');
	titleBox.className = 'stat-box';
	titleBox.innerHTML =
		'<div class="stat-label">' + escapeHtml(topic.category) + ' • ' + posts.length + ' POST(S)</div>' +
		'<div style="font-size:18px;font-weight:800;color:var(--accent);margin-top:2px;">' + escapeHtml(topic.title) + '</div>';
	container.appendChild(titleBox);

	posts.forEach((post, idx) => {
		const isTombstoned = !!post.is_deleted;
		const prof = isTombstoned
			? { username: '[Deleted Researcher]', total_runs: 0, avatar_type: 'preset', avatar_val: 'scrying_orb', avatar_color: '#666666', bio: '' }
			: (post.profiles || {});
		const uName = prof.username || 'RESEARCHER';
		const dt = new Date(post.created_at).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

		let runCardHtml = '';
		if (!isTombstoned && post.attached_run) {
			const ar = post.attached_run;
			runCardHtml =
				'<div class="stat-box" style="border-color:var(--accent);margin-bottom:8px;">' +
					'<div class="stat-label">ATTACHED TELEMETRY • RUN #' + ar.device_run_id + (ar.hw_verified ? ' • HW VERIFIED' : '') + '</div>' +
					'<div style="font-size:13px;font-weight:700;color:var(--accent2);">' + escapeHtml(ar.exp_type) + ' — ' + escapeHtml(ar.raw_score) + '</div>' +
				'</div>';
		}

		const card = document.createElement('div');
		card.className = 'postbit-card';

		const sidebar = document.createElement('div');
		sidebar.className = 'postbit-sidebar';
		if (isTombstoned) {
			sidebar.innerHTML =
				renderAvatarHTML(prof, 64) +
				'<div>' +
					'<span style="font-weight:700;font-size:13px;color:var(--sub);font-style:italic;">[Deleted Researcher]</span>' +
					'<div style="font-size:10px;font-family:var(--font-mono);color:var(--sub);margin-top:2px;">ARCHIVED POST</div>' +
				'</div>';
		} else {
			sidebar.innerHTML =
				renderAvatarHTML(prof, 64) +
				'<div>' +
					'<a href="#" class="pb-user-link" style="font-weight:800;font-size:14px;color:var(--accent);text-decoration:underline;">' + escapeHtml(uName) + '</a>' +
					'<div style="font-size:10px;font-family:var(--font-mono);color:var(--accent2);margin-top:2px;">' + getRankTitle(prof.total_runs || 0) + '</div>' +
					'<div style="font-size:10px;font-family:var(--font-mono);color:var(--sub);">' + (prof.total_runs || 0) + ' Runs</div>' +
					(prof.bio ? '<div style="font-size:11px;color:var(--sub);margin-top:6px;line-height:1.35;">' + escapeHtml(prof.bio) + '</div>' : '') +
				'</div>';

			sidebar.querySelector('.pb-user-link').onclick = (e) => {
				e.preventDefault();
				openPublicProfile(uName);
			};
		}

		const bodyCol = document.createElement('div');
		bodyCol.className = 'postbit-body';

		const pHead = document.createElement('div');
		pHead.className = 'postbit-header';
		pHead.innerHTML = '<span>Posted ' + dt + '</span><span>#' + (idx + 1) + '</span>';

		const pText = document.createElement('div');
		pText.style.cssText = isTombstoned
			? 'font-size:13px;font-style:italic;color:var(--sub);'
			: 'font-size:13.5px;line-height:1.55;white-space:pre-wrap;color:var(--txt);';
		pText.textContent = isTombstoned ? '[Original post removed by author]' : post.body;

		const pFoot = document.createElement('div');
		pFoot.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;';
		const isAuthor = (!isTombstoned && sbSession && sbSession.user && sbSession.user.id === post.user_id);

		if (!isTombstoned) {
			const count = upvoteCounts[post.id] || 0;
			const hasVoted = myUpvotedIds.has(post.id);
			const upBtn = document.createElement('button');
			upBtn.className = hasVoted ? 'secondary' : 'ghost';
			upBtn.style.cssText = hasVoted ? 'border-color:var(--accent);color:var(--accent);font-weight:700;' : '';
			upBtn.textContent = 'Ψ+ ' + count;
			upBtn.title = hasVoted ? 'Remove Resonance' : 'Resonate / Upvote';
			upBtn.onclick = () => togglePostUpvote(post.id, topic.id);
			pFoot.appendChild(upBtn);
		}

		if (idx === 0 && isStaffModerator()) {
			const pinBtn = document.createElement('button');
			pinBtn.className = 'ghost';
			pinBtn.style.color = 'var(--accent)';
			pinBtn.textContent = topic.is_pinned ? '📌 Unpin Thread' : '📌 Pin Thread';
			pinBtn.onclick = () => togglePinThread(topic.id, !topic.is_pinned);
			pFoot.appendChild(pinBtn);
		}

		if (isAuthor) {
			const eBtn = document.createElement('button');
			eBtn.className = 'ghost';
			eBtn.textContent = '✎ Edit';
			eBtn.onclick = () => openEditForumPostModal(post, topic.id, topic.category);
			pFoot.appendChild(eBtn);

			const dBtn = document.createElement('button');
			dBtn.className = 'ghost';
			dBtn.style.color = 'var(--danger)';
			dBtn.textContent = idx === 0 ? '✕ Delete Thread' : '✕ Delete';
			dBtn.onclick = () => deleteForumPost(post.id, idx === 0, topic.id, topic.category, threadReplies.length);
			pFoot.appendChild(dBtn);
		}

		if (!isTombstoned) {
			const qBtn = document.createElement('button');
			qBtn.className = 'ghost';
			qBtn.textContent = 'Quote Reply';
			qBtn.onclick = () => {
				const boxEl = document.getElementById('threadReplyBody');
				if (boxEl) {
					const snippet = (post.body || '').slice(0, 180);
					boxEl.value += '> ' + uName + ' wrote:\n> ' + snippet.replace(/\n/g, '\n> ') + '\n\n';
					boxEl.focus();
				}
			};
			pFoot.appendChild(qBtn);
		}

		const topWrap = document.createElement('div');
		topWrap.appendChild(pHead);
		if (runCardHtml) {
			const runDiv = document.createElement('div');
			runDiv.style.marginTop = '8px';
			runDiv.innerHTML = runCardHtml;
			topWrap.appendChild(runDiv);
		}
		const textWrap = document.createElement('div');
		textWrap.style.marginTop = '8px';
		textWrap.appendChild(pText);
		topWrap.appendChild(textWrap);

		bodyCol.appendChild(topWrap);
		bodyCol.appendChild(pFoot);

		card.appendChild(sidebar);
		card.appendChild(bodyCol);
		container.appendChild(card);
	});

	const replyBox = document.createElement('div');
	replyBox.className = 'forum-section-box';
	replyBox.innerHTML =
		'<div class="forum-section-title">Post Reply to Thread</div>' +
		'<textarea id="threadReplyBody" rows="4" placeholder="Write your reply, analysis, or observation..."></textarea>' +
		'<div style="display:flex;justify-content:flex-end;">' +
			'<button class="primary" id="btnSubmitThreadReply">Submit Reply</button>' +
		'</div>';
	container.appendChild(replyBox);

	document.getElementById('btnSubmitThreadReply').onclick = () => submitThreadReply(topic.id, topic.category);
}

async function openNewTopicModal(defaultCat) {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	document.getElementById('syncModalTitle').textContent = 'Create New Forum Topic';
	const body = document.getElementById('syncModalBody');

	let catOptions = '';
	FORUM_BOARDS.forEach(b => {
		const sel = (b.id === defaultCat) ? ' selected' : '';
		catOptions += '<option value="' + escapeHtml(b.id) + '"' + sel + '>' + escapeHtml(b.title) + '</option>';
	});

	let runOptions = '<option value="">-- Optional: Attach Verified Cloud Run --</option>';
	try {
		const rRes = await fetch(SUPABASE_URL + '/rest/v1/quantum_runs?user_id=eq.' + sbSession.user.id + '&order=device_run_id.desc&limit=30', {
			headers: sbHeaders(true)
		});
		const myRuns = await rRes.json();
		if (Array.isArray(myRuns)) {
			myRuns.forEach(r => {
				const encoded = encodeURIComponent(JSON.stringify({
					device_run_id: r.device_run_id,
					exp_type: r.exp_type,
					raw_score: r.raw_score,
					z_score: r.z_score,
					hw_verified: r.hw_verified
				}));
				runOptions += '<option value="' + encoded + '">Run #' + r.device_run_id + ' • ' + escapeHtml(r.exp_type) + ' (' + escapeHtml(r.raw_score) + ')</option>';
			});
		}
	} catch (e) {}

	body.innerHTML =
		'<select id="modalTopicCat">' + catOptions + '</select>' +
		'<input type="text" id="modalTopicTitle" placeholder="Thread subject / title..." />' +
		'<select id="modalTopicRun">' + runOptions + '</select>' +
		'<textarea id="modalTopicBody" rows="5" placeholder="Write your full post, experimental notes, or hardware details..."></textarea>' +
		'<button class="primary" onclick="submitNewTopicFromModal()">Publish New Topic</button>';

	document.getElementById('syncModal').classList.add('open');
}

async function submitNewTopicFromModal() {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	const category = document.getElementById('modalTopicCat').value;
	const title = document.getElementById('modalTopicTitle').value.trim();
	const bodyText = document.getElementById('modalTopicBody').value.trim();
	const runRaw = document.getElementById('modalTopicRun').value;

	if (!title || !bodyText) {
		showToast('Enter both a topic title and message');
		return;
	}

	let attachedRun = null;
	if (runRaw) {
		try { attachedRun = JSON.parse(decodeURIComponent(runRaw)); } catch (e) {}
	}

	const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts', {
		method: 'POST',
		headers: sbHeaders(true),
		body: JSON.stringify({
			user_id: sbSession.user.id,
			category,
			title,
			body: bodyText,
			parent_id: null,
			attached_run: attachedRun
		})
	});

	if (!res.ok) {
		showToast('Failed to publish topic (' + res.status + ')');
		return;
	}

	closeSyncModal();
	showToast('Topic published!');
	renderForumCategory(category, 1);
}

async function submitThreadReply(parentId, category) {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	const bodyText = document.getElementById('threadReplyBody').value.trim();
	if (!bodyText) {
		showToast('Write a reply message first');
		return;
	}

	const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts', {
		method: 'POST',
		headers: sbHeaders(true),
		body: JSON.stringify({
			user_id: sbSession.user.id,
			category,
			title: 'RE: Thread',
			body: bodyText,
			parent_id: parentId
		})
	});

	if (!res.ok) {
		showToast('Failed to post reply (' + res.status + ')');
		return;
	}

	showToast('Reply posted!');
	renderForumThread(parentId);
}
function openEditForumPostModal(post, threadId, category) {
	document.getElementById('syncModalTitle').textContent = post.parent_id ? 'Edit Reply' : 'Edit Topic';
	const body = document.getElementById('syncModalBody');
	body.innerHTML = '';

	let titleIn = null;
	if (!post.parent_id) {
		titleIn = document.createElement('input');
		titleIn.id = 'editPostTitle';
		titleIn.value = post.title || '';
		titleIn.maxLength = 140;
		body.appendChild(titleIn);
	}

	const textIn = document.createElement('textarea');
	textIn.id = 'editPostBody';
	textIn.rows = 6;
	textIn.maxLength = 5000;
	textIn.value = post.body || '';
	body.appendChild(textIn);

	const saveBtn = document.createElement('button');
	saveBtn.className = 'primary';
	saveBtn.textContent = 'Save Changes';
	saveBtn.onclick = async () => {
		const newBody = textIn.value.trim();
		const newTitle = titleIn ? titleIn.value.trim() : post.title;
		if (!newBody || !newTitle) { showToast('Title and message cannot be empty'); return; }

		const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts?id=eq.' + post.id, {
			method: 'PATCH',
			headers: sbHeaders(true),
			body: JSON.stringify({ title: newTitle, body: newBody })
		});
		if (!res.ok) { showToast('Update failed (' + res.status + ')'); return; }
		closeSyncModal();
		showToast('Post updated!');
		renderForumThread(threadId);
	};
	body.appendChild(saveBtn);
	document.getElementById('syncModal').classList.add('open');
}

async function deleteForumPost(postId, isTopic, threadId, category, replyCount = 0) {
	if (isTopic && replyCount > 0) {
		if (!confirm('This thread has ' + replyCount + ' community reply(s). Your post text, attached run, and author name will be removed and anonymized, while the replies remain. Continue?')) return;

		const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts?id=eq.' + postId, {
			method: 'PATCH',
			headers: sbHeaders(true),
			body: JSON.stringify({
				body: '[Original post removed by author]',
				attached_run: null,
				is_deleted: true
			})
		});
		if (!res.ok) { showToast('Removal failed (' + res.status + ')'); return; }
		showToast('Post removed & anonymized; community replies preserved');
		renderForumThread(threadId);
		return;
	}

	const msg = isTopic ? 'No one has replied yet. Permanently delete this thread?' : 'Delete this reply?';
	if (!confirm(msg)) return;

	const res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts?id=eq.' + postId, {
		method: 'DELETE',
		headers: sbHeaders(true)
	});
	if (!res.ok) { showToast('Delete failed (' + res.status + ')'); return; }
	showToast(isTopic ? 'Thread deleted' : 'Reply deleted');
	if (isTopic) {
		renderForumCategory(category, 1);
	} else {
		renderForumThread(threadId);
	}
}
async function togglePostUpvote(postId, threadId) {
	if (!sbSession || !sbSession.user) { openAuthModal(); return; }
	let checkRes = await fetch(SUPABASE_URL + '/rest/v1/post_upvotes?post_id=eq.' + postId + '&user_id=eq.' + sbSession.user.id, {
		headers: sbHeaders(true)
	});
	if (checkRes.status === 401 && await refreshSupabaseSession()) {
		checkRes = await fetch(SUPABASE_URL + '/rest/v1/post_upvotes?post_id=eq.' + postId + '&user_id=eq.' + sbSession.user.id, {
			headers: sbHeaders(true)
		});
	}
	const existing = await checkRes.json();
	let opRes;
	if (Array.isArray(existing) && existing.length > 0) {
		opRes = await fetch(SUPABASE_URL + '/rest/v1/post_upvotes?post_id=eq.' + postId + '&user_id=eq.' + sbSession.user.id, {
			method: 'DELETE',
			headers: sbHeaders(true)
		});
	} else {
		opRes = await fetch(SUPABASE_URL + '/rest/v1/post_upvotes', {
			method: 'POST',
			headers: sbHeaders(true),
			body: JSON.stringify({ post_id: postId, user_id: sbSession.user.id })
		});
	}
	if (!opRes.ok) {
		showToast('Upvote failed (' + opRes.status + ')');
		return;
	}
	renderForumThread(threadId);
}

async function togglePinThread(threadId, shouldPin) {
	if (!isStaffModerator()) { showToast('Moderator access required'); return; }
	let res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts?id=eq.' + threadId, {
		method: 'PATCH',
		headers: sbHeaders(true),
		body: JSON.stringify({ is_pinned: shouldPin })
	});
	if (res.status === 401 && await refreshSupabaseSession()) {
		res = await fetch(SUPABASE_URL + '/rest/v1/forum_posts?id=eq.' + threadId, {
			method: 'PATCH',
			headers: sbHeaders(true),
			body: JSON.stringify({ is_pinned: shouldPin })
		});
	}
	if (!res.ok) { showToast('Pin failed (' + res.status + ')'); return; }
	showToast(shouldPin ? 'Thread pinned to top of board!' : 'Thread unpinned');
	renderForumThread(threadId);
}
async function submitKitWaitlist() {
	const tier = document.getElementById('waitlistTier').value;
	const color = document.getElementById('waitlistColor').value;
	const email = document.getElementById('waitlistEmail').value.trim();
	const notes = document.getElementById('waitlistNotes').value.trim();

	if (!email || !email.includes('@')) {
		showToast('Please enter a valid email address');
		return;
	}
	const res = await fetch(SUPABASE_URL + '/rest/v1/kit_waitlist', {
		method: 'POST',
		headers: sbHeaders(false),
		body: JSON.stringify({ email, kit_tier: tier, shell_color: color, notes })
	});
	if (!res.ok) {
		showToast('Waitlist signup failed (' + res.status + ')');
		return;
	}
	document.getElementById('waitlistEmail').value = '';
	document.getElementById('waitlistNotes').value = '';
	showToast('You are on the ZenPsi Batch #1 Waitlist!');
	loadAdminWaitlist();
}

async function loadAdminWaitlist() {
	const box = document.getElementById('adminWaitlistPanel');
	if (!box) return;
	if (!isStaffModerator() || !cloudProfile || cloudProfile.role !== 'admin') {
		box.innerHTML = '';
		return;
	}
	const res = await fetch(SUPABASE_URL + '/rest/v1/kit_waitlist?select=*&order=created_at.desc&limit=100', {
		headers: sbHeaders(true)
	});
	if (!res.ok) return;
	const rows = await res.json();
	if (!Array.isArray(rows)) return;

	box.innerHTML = '<div class="stat-label" style="margin-bottom:6px;color:var(--accent);">ADMIN VIEW • BATCH #1 SIGNUPS (' + rows.length + ')</div>';
	rows.forEach(r => {
		const dt = new Date(r.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' });
		const row = document.createElement('div');
		row.className = 'diary-entry';
		row.style.marginBottom = '6px';
		row.textContent = dt + ' • ' + r.email + ' — ' + r.kit_tier + ' (' + r.shell_color + ')' + (r.notes ? ' [' + r.notes + ']' : '');
		box.appendChild(row);
	});
}

function getLiveZenPsiUrl() {
	return window.location.origin + window.location.pathname;
}

function getZenPsiInviteText() {
	return 'Join me on ZenPsi Lab — a stigma-free, hardware-verified community exploring precognition, ESP, and remote viewing with true quantum entropy:\n' + getLiveZenPsiUrl();
}

async function shareZenPsiLab() {
	const shareData = {
		title: 'ZenPsi Lab',
		text: 'Explore precognition, ESP, and remote viewing in an open, hardware-verified parapsychology research community:',
		url: getLiveZenPsiUrl()
	};
	if (navigator.share) {
		try {
			await navigator.share(shareData);
			return;
		} catch (e) {}
	}
	copyZenPsiInvite();
}
async function copyZenPsiInvite() {
	try {
		await navigator.clipboard.writeText(getZenPsiInviteText());
		showToast('Invite link & preview message copied!');
	} catch (e) {
		prompt('Copy this invite link to share ZenPsi:', getZenPsiInviteText());
	}
}
