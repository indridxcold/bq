function checkIncomingURL() {
	const params = new URLSearchParams(window.location.search);
	const d = params.get('d');
	if (!d) return;
	const parsed = parsePayloadString(d);
	if (parsed) {
		window.history.replaceState({}, document.title, window.location.pathname);
		openConfirmSyncModal(parsed);
	}
}

function openConfirmSyncModal(parsed) {
	document.getElementById('syncModalTitle').textContent = 'Incoming Handheld QR Sync';
	document.getElementById('syncModalBody').innerHTML = `
		<div class="stat-box">
			<div class="stat-label">SUBJECT PROFILE</div>
			<div class="stat-val" style="font-size:18px;">${parsed.name}</div>
			<div class="stat-sub">Runs: ${parsed.runs} • Zener: ${parsed.zenerBest}/25 • PEAR: ${parsed.pearBest >= 0 ? '+' : ''}${parsed.pearBest.toFixed(2)}σ • Bin: ${parsed.binBest}/24</div>
		</div>
		<textarea id="quickSyncNote" rows="3" placeholder="Optional diary reflection for this session (e.g., focus technique, mood, time of day)..."></textarea>
		<button class="primary" id="confirmSyncBtn">Import to Profile &amp; Unlock Trophies</button>
	`;
	document.getElementById('confirmSyncBtn').onclick = () => {
		const note = document.getElementById('quickSyncNote').value;
		applyParsedSync(parsed, note);
		closeSyncModal();
	};
	document.getElementById('syncModal').classList.add('open');
}

let qrStream = null;
function openManualSyncModal() {
	document.getElementById('syncModalTitle').textContent = 'Scan or Paste Handheld QR';
	document.getElementById('syncModalBody').innerHTML = `
		<button class="secondary" id="btnStartCam" onclick="startInAppQRScanner()">Open Camera QR Scanner</button>
		<video id="qrVideo" playsinline style="display:none;"></video>
		<p style="font-size:12px;color:var(--sub);">Or paste a scanned QR URL / payload string (e.g. <code>SUBJECT1|14|9|2.10|16</code>):</p>
		<input type="text" id="manualQrInput" placeholder="SUBJECT1|14|9|2.10|16" />
		<textarea id="manualSyncNote" rows="2" placeholder="Optional reflection note..."></textarea>
		<button class="primary" onclick="submitManualSync()">Import Data</button>
	`;
	document.getElementById('syncModal').classList.add('open');
}

async function startInAppQRScanner() {
	if (!('BarcodeDetector' in window)) {
		showToast('Use your phone Camera app to scan directly');
		return;
	}
	try {
		const video = document.getElementById('qrVideo');
		video.style.display = 'block';
		qrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
		video.srcObject = qrStream;
		await video.play();
		const detector = new BarcodeDetector({ formats: ['qr_code'] });
		const scanTick = async () => {
			if (!qrStream) return;
			try {
				const codes = await detector.detect(video);
				if (codes.length) {
					const parsed = parsePayloadString(codes[0].rawValue);
					if (parsed) {
						stopQRScanner();
						closeSyncModal();
						openConfirmSyncModal(parsed);
						return;
					}
				}
			} catch (e) {}
			requestAnimationFrame(scanTick);
		};
		requestAnimationFrame(scanTick);
	} catch (err) {
		showToast('Camera permission denied');
	}
}

function stopQRScanner() {
	if (qrStream) {
		qrStream.getTracks().forEach(t => t.stop());
		qrStream = null;
	}
}

function submitManualSync() {
	const raw = document.getElementById('manualQrInput').value;
	const note = document.getElementById('manualSyncNote').value;
	const parsed = parsePayloadString(raw);
	if (!parsed) {
		showToast('Invalid QR format');
		return;
	}
	applyParsedSync(parsed, note);
	closeSyncModal();
}

function closeSyncModal() {
	stopQRScanner();
	document.getElementById('syncModal').classList.remove('open');
}

function updateScorePreview() {
	const exp = document.getElementById('logExp').value;
	const rawInput = document.getElementById('logRawVal').value.trim();
	const preview = document.getElementById('calcZPreview');
	if (!rawInput) {
		preview.textContent = 'Calculated Z: 0.00σ';
		return 0;
	}
	const val = parseFloat(rawInput);
	if (isNaN(val)) return 0;

	let z = val;
	if (exp === 'Zener Precognition' && val >= 0 && val <= 25 && !rawInput.includes('.')) {
		z = (val - 5) / 2.0;
	} else if (exp === 'Binary Psi Field' && val >= 0 && val <= 24 && !rawInput.includes('.')) {
		z = (val - 12) / 2.4495;
	}
	preview.textContent = `Calculated Z: ${z >= 0 ? '+' : ''}${z.toFixed(2)}σ`;
	return Number(z.toFixed(2));
}
function prefillDiaryFromRun(itemId) {
	const p = appState.profiles[appState.activeProfile];
	const item = p.diary.find(d => d.id === itemId);
	if (!item) return;

	const refSel = document.getElementById('logSyncRef');
	const label = (item.syncRef || ('Run #' + (item.runId || ''))) + ' • ' + item.exp;
	let opt = Array.from(refSel.options).find(o => o.value === label);
	if (!opt) {
		opt = document.createElement('option');
		opt.value = label;
		opt.textContent = label;
		refSel.insertBefore(opt, refSel.firstChild);
	}
	refSel.value = label;

	const expSel = document.getElementById('logExp');
	if (Array.from(expSel.options).some(o => o.value === item.exp)) {
		expSel.value = item.exp;
	}
	document.getElementById('logRawVal').value = String(item.zScore);
	updateScorePreview();

	const existingNotes = (item.notes && !item.notes.startsWith('Hardware Run #') && !item.notes.startsWith('Cloud Run #')) ? item.notes : '';
	document.getElementById('logNotes').value = existingNotes;

	document.querySelectorAll('#tagSelector .tag-chip').forEach(chip => {
		chip.classList.toggle('selected', (item.tags || []).includes(chip.dataset.tag));
	});

	window._editingRunItemId = item.id;
	document.getElementById('logNotes').scrollIntoView({ behavior: 'smooth', block: 'center' });
	document.getElementById('logNotes').focus();
	showToast('Logging reflection for ' + (item.syncRef || item.exp));
}

function saveDiaryEntry() {
	const exp = document.getElementById('logExp').value;
	const syncRef = document.getElementById('logSyncRef').value;
	const dateVal = document.getElementById('logDate').value;
	const rawVal = document.getElementById('logRawVal').value.trim();
	const zScore = updateScorePreview();
	const notes = document.getElementById('logNotes').value.trim();
	const tags = Array.from(document.querySelectorAll('#tagSelector .tag-chip.selected')).map(el => el.dataset.tag);

	const p = appState.profiles[appState.activeProfile];
	const ts = dateVal ? new Date(dateVal).toISOString() : new Date().toISOString();

	if (window._editingRunItemId) {
		const target = p.diary.find(d => d.id === window._editingRunItemId);
		if (target) {
			const preservedFlags = (target.tags || []).filter(t => t === 'QR Sync' || t === 'HW Verified' || t === 'Cloud Sync');
			target.tags = Array.from(new Set([...preservedFlags, ...tags]));
			target.notes = notes || target.notes;
		}
		window._editingRunItemId = null;
	} else {
		if (exp === 'Zener Precognition' && rawVal && !rawVal.includes('.')) {
			p.zenerBest = Math.max(p.zenerBest, parseInt(rawVal, 10) || 0);
		} else if (exp === 'Binary Psi Field' && rawVal && !rawVal.includes('.')) {
			p.binBest = Math.max(p.binBest, parseInt(rawVal, 10) || 0);
		} else if (exp === 'PEAR Candle / Wave' && rawVal) {
			p.pearBest = Math.max(p.pearBest, zScore);
		}
		p.runs = Math.max(p.runs, p.diary.length + 1);

		p.diary.unshift({
			id: `LOG-${Date.now()}`,
			ts,
			syncRef,
			exp,
			rawScore: rawVal ? `${rawVal} (${zScore >= 0 ? '+' : ''}${zScore.toFixed(2)}σ)` : `${zScore >= 0 ? '+' : ''}${zScore.toFixed(2)}σ`,
			zScore,
			tags,
			notes: notes || '(No written note)'
		});
	}

	document.getElementById('logRawVal').value = '';
	document.getElementById('logNotes').value = '';
	document.querySelectorAll('#tagSelector .tag-chip.selected').forEach(el => el.classList.remove('selected'));
	updateScorePreview();

	saveState();
	renderAll();
	if (typeof syncLocalToCloud === 'function' && typeof sbSession !== 'undefined' && sbSession && sbSession.user) {
		syncLocalToCloud();
	}
	showToast('Diary entry linked & saved');
}

function deleteDiaryEntry(id) {
	const p = appState.profiles[appState.activeProfile];
	p.diary = p.diary.filter(item => item.id !== id);
	saveState();
	renderAll();
	showToast('Entry removed');
}

function renderAll() {
	const sel = document.getElementById('profileSelect');
	sel.innerHTML = '';
	Object.keys(appState.profiles).forEach(name => {
		const opt = document.createElement('option');
		opt.value = name;
		opt.textContent = name;
		if (name === appState.activeProfile) opt.selected = true;
		sel.appendChild(opt);
	});

	const p = appState.profiles[appState.activeProfile];
	const displayRuns = (p.zenerBest > 0 || p.pearBest !== 0 || p.binBest > 0) ? Math.max(1, p.runs) : p.runs;
	const rank = getRankTitle(displayRuns);

	document.getElementById('rankSubtitle').textContent = `${rank} • ${appState.activeProfile}`;
	document.getElementById('statRuns').textContent = displayRuns;
	document.getElementById('statRank').textContent = rank;

	const zenZ = ((p.zenerBest - 5) / 2).toFixed(2);
	document.getElementById('statZener').textContent = `${p.zenerBest}/25`;
	document.getElementById('statZenerZ').textContent = `Best Z: ${zenZ >= 0 ? '+' : ''}${zenZ}σ`;
	document.getElementById('statPear').textContent = `${p.pearBest >= 0 ? '+' : ''}${p.pearBest.toFixed(2)}σ`;

	const binZ = ((p.binBest - 12) / 2.4495).toFixed(2);
	document.getElementById('statBin').textContent = `${p.binBest}/24`;
	document.getElementById('statBinZ').textContent = `Best Z: ${binZ >= 0 ? '+' : ''}${binZ}σ`;

	const refSel = document.getElementById('logSyncRef');
	refSel.innerHTML = `<option value="Standalone Run #${displayRuns + 1}">Standalone Run #${displayRuns + 1}</option>`;
	p.syncs.forEach(s => {
		const dt = new Date(s.ts).toLocaleDateString([], { month:'short', day:'numeric' });
		const opt = document.createElement('option');
		opt.value = `${s.id} • Run #${s.runs} (${dt})`;
		opt.textContent = `${s.id} • Runs: ${s.runs} • Zener ${s.zenerBest}/25 (${dt})`;
		refSel.appendChild(opt);
	});

	const dateInput = document.getElementById('logDate');
	if (!dateInput.value) {
		const now = new Date();
		now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
		dateInput.value = now.toISOString().slice(0, 16);
	}

	renderChart(p);
	renderDiary(p);
	renderTrophies(p);
	renderCorrelations(p);
}
function renderChart(p) {
	const svg = document.getElementById('driftChart');
	const points = p.diary.slice().reverse().map(d => d.zScore);
	document.getElementById('syncCountLabel').textContent = `${p.syncs.length} QR Syncs • ${p.diary.length} Logs`;

	const midY = 95;
	const gateY = midY - 1.96 * 22;
	let html = `
		<line x1="20" y1="${gateY}" x2="580" y2="${gateY}" stroke="var(--accent2)" stroke-dasharray="4 4" stroke-width="1" />
		<text x="515" y="${gateY - 4}" fill="var(--accent2)" font-size="10" font-family="monospace">+1.96σ (95%)</text>
		<line x1="20" y1="${midY}" x2="580" y2="${midY}" stroke="var(--sub)" stroke-opacity="0.45" stroke-width="1" />
		<text x="24" y="${midY - 4}" fill="var(--sub)" font-size="10" font-family="monospace">0.00σ Baseline</text>
	`;

	if (points.length >= 2) {
		const coords = points.map((z, i) => {
			const x = 25 + (i * 550) / (points.length - 1);
			const y = Math.max(16, Math.min(168, midY - z * 22));
			return `${x},${y}`;
		});
		html += `<polyline fill="none" stroke="var(--accent)" stroke-width="3" points="${coords.join(' ')}" />`;
		coords.forEach(pt => {
			const [cx, cy] = pt.split(',');
			html += `<circle cx="${cx}" cy="${cy}" r="4" fill="var(--accent2)" />`;
		});
	} else {
		html += `<text x="165" y="135" fill="var(--sub)" font-size="12" font-family="monospace">Log or sync 2+ runs to plot longitudinal Z-curve</text>`;
	}
	svg.innerHTML = html;
}

function renderDiary(p) {
	const list = document.getElementById('diaryList');
	if (!p.diary.length) {
		list.innerHTML = `<p style="font-size:13px;color:var(--sub);">No entries logged yet for ${appState.activeProfile}.</p>`;
		return;
	}
	list.innerHTML = '';
	p.diary.forEach(item => {
		const dt = new Date(item.ts).toLocaleString([], { month:'short', day:'numeric', year:'numeric', hour:'2-digit', minute:'2-digit' });
		const card = document.createElement('div');
		card.className = 'diary-entry';

		const meta = document.createElement('div');
		meta.className = 'diary-meta';

		const leftSpan = document.createElement('span');
		leftSpan.textContent = item.exp + ' • ' + (item.rawScore || (item.zScore.toFixed(2) + 'σ'));

		const rightSpan = document.createElement('span');
		rightSpan.textContent = dt + ' ';

		const logBtn = document.createElement('button');
		logBtn.className = 'secondary';
		logBtn.style.cssText = 'margin-left:6px;padding:2px 8px;font-size:11px;';
		logBtn.textContent = '+ Log Diary';
		logBtn.onclick = () => prefillDiaryFromRun(item.id);
		rightSpan.appendChild(logBtn);

		const delBtn = document.createElement('button');
		delBtn.className = 'ghost';
		delBtn.style.cssText = 'margin-left:6px;padding:1px 6px;';
		delBtn.textContent = '✕';
		delBtn.onclick = () => deleteDiaryEntry(item.id);
		rightSpan.appendChild(delBtn);

		meta.appendChild(leftSpan);
		meta.appendChild(rightSpan);

		const noteDiv = document.createElement('div');
		noteDiv.style.cssText = 'font-size:13px;line-height:1.45;';
		noteDiv.textContent = item.notes;

		const tagsDiv = document.createElement('div');
		tagsDiv.className = 'diary-tags';
		if (item.syncRef) {
			const refPill = document.createElement('span');
			refPill.className = 'mini-pill';
			refPill.style.color = 'var(--accent)';
			refPill.textContent = item.syncRef;
			tagsDiv.appendChild(refPill);
		}
		(item.tags || []).forEach(t => {
			const pill = document.createElement('span');
			pill.className = 'mini-pill';
			pill.textContent = t;
			tagsDiv.appendChild(pill);
		});

		card.appendChild(meta);
		card.appendChild(noteDiv);
		card.appendChild(tagsDiv);
		list.appendChild(card);
	});
}

function renderCorrelations(p) {
	const el = document.getElementById('correlationInsight');
	const tagStats = {};
	p.diary.forEach(entry => {
		(entry.tags || []).forEach(tag => {
			if (tag === 'QR Sync' || tag === 'HW Verified' || tag === 'Cloud Sync') return;
			if (!tagStats[tag]) tagStats[tag] = { sum: 0, count: 0 };
			tagStats[tag].sum += entry.zScore;
			tagStats[tag].count += 1;
		});
	});
	const ranked = Object.entries(tagStats)
		.map(([tag, s]) => ({ tag, avg: s.sum / s.count, count: s.count }))
		.sort((a, b) => b.avg - a.avg);

	if (!ranked.length) {
		el.textContent = 'Select subjective state tags (Well Rested, Calm, Meditated, Night, etc.) when saving Diary entries to reveal your strongest resonant conditions.';
		return;
	}
	const top = ranked[0];
	el.textContent = 'Top Resonant State: ' + top.tag + ' across ' + top.count + ' session(s) with an average deviation of ' + (top.avg >= 0 ? '+' : '') + top.avg.toFixed(2) + 'σ.';
}

function renderTrophies(p) {
	const unlocked = evaluateUnlockedBadges(p);
	document.getElementById('trophyProgress').textContent = unlocked.size + ' / 18 Unlocked';
	const cabinet = document.getElementById('trophyCabinet');
	cabinet.innerHTML = '';

	const BADGE_COLORS = [
		'#4cc9f0', '#48bfe3', '#ff9f1c', '#ff595e', '#f72585', '#ffca3a',
		'#06d6a0', '#118ab2', '#ef476f', '#ffd166', '#9b5de5', '#00f5d4',
		'#f15bb5', '#fee440', '#00bbf9', '#8ac926', '#ff7b00', '#e0aaff'
	];

	for (let s = 0; s < 6; s++) {
		const shelf = document.createElement('div');
		shelf.className = 'trophy-shelf';
		for (let c = 0; c < 3; c++) {
			const idx = s * 3 + c;
			const b = BADGES[idx];
			const isOpen = unlocked.has(idx);
			const hue = BADGE_COLORS[idx % BADGE_COLORS.length];

			const ped = document.createElement('div');
			ped.className = 'trophy-pedestal ' + (isOpen ? 'unlocked' : 'locked');
			if (isOpen) {
				ped.style.borderColor = hue;
				ped.style.background = `radial-gradient(circle at 50% 25%, ${hue}2e 0%, var(--card) 75%)`;
				ped.style.boxShadow = `0 0 18px ${hue}33, inset 0 1px 0 rgba(255,255,255,0.15)`;
			}

			const orb = document.createElement('div');
			orb.className = 'medal-orb';
			if (isOpen) {
				orb.style.borderColor = hue;
				orb.style.background = `radial-gradient(circle at 35% 30%, ${hue}55, #14101c 85%)`;
				orb.style.boxShadow = `0 0 14px ${hue}66`;
			}
			const iconSpan = document.createElement('span');
			iconSpan.style.cssText = 'font-size:24px;' + (isOpen ? 'filter:drop-shadow(0 0 6px ' + hue + ');' : 'color:#666675;opacity:0.45;');
			iconSpan.textContent = b.icon;
			orb.appendChild(iconSpan);

			const plaque = document.createElement('div');
			plaque.className = 'brass-plaque';
			if (isOpen) plaque.style.borderColor = hue;
			const titleDiv = document.createElement('div');
			titleDiv.className = 'plaque-title';
			if (isOpen) titleDiv.style.color = hue;
			titleDiv.textContent = b.title;
			const descDiv = document.createElement('div');
			descDiv.className = 'plaque-desc';
			descDiv.textContent = b.desc;
			plaque.appendChild(titleDiv);
			plaque.appendChild(descDiv);

			ped.appendChild(orb);
			ped.appendChild(plaque);
			shelf.appendChild(ped);
		}
		cabinet.appendChild(shelf);
	}
}

function switchTab(name, btn) {
	document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
	document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
	document.getElementById('view-' + name).classList.add('active');
	if (btn) btn.classList.add('active');
}

let serialPort = null, serialWriter = null;
async function connectWebSerial() {
	if (!('serial' in navigator)) {
		showToast('Web Serial requires desktop Chrome or Edge');
		return;
	}
	try {
		serialPort = await navigator.serial.requestPort();
		await serialPort.open({ baudRate: 115200 });
		serialWriter = serialPort.writable.getWriter();
		document.getElementById('btnSerialConnect').textContent = 'Connected (115200)';
		document.getElementById('btnRequestFrame').disabled = false;
		showToast('ESP32-S3 Connected via USB');
		readSerialLoop();
	} catch (e) {
		showToast('Serial connection canceled');
	}
}

async function sendSerialCmd(ch) {
	if (!serialWriter) return;
	await serialWriter.write(new TextEncoder().encode(ch));
}

async function readSerialLoop() {
	const reader = serialPort.readable.getReader();
	let buffer = new Uint8Array(0);
	const FRAME_BYTES = 320 * 240 * 2;
	const startMarker = new TextEncoder().encode('FRAME_START\r\n');

	while (true) {
		const { value, done } = await reader.read();
		if (done) break;
		const merged = new Uint8Array(buffer.length + value.length);
		merged.set(buffer);
		merged.set(value, buffer.length);
		buffer = merged;

		const textPreview = new TextDecoder().decode(buffer);
		if (textPreview.includes('CSV_EXPORT,')) {
			const lines = textPreview.split('\n');
			lines.forEach(line => {
				if (line.startsWith('CSV_EXPORT,')) {
					const parts = line.trim().split(',');
					if (parts.length >= 6) {
						applyParsedSync({
							name: parts[1],
							runs: parseInt(parts[2].split(':')[1], 10) || 0,
							zenerBest: parseInt(parts[3].split(':')[1], 10) || 0,
							pearBest: parseFloat(parts[4].split(':')[1]) || 0,
							binBest: parseInt(parts[5].split(':')[1], 10) || 0
						}, 'Imported via USB Serial CSV');
					}
				}
			});
			buffer = new Uint8Array(0);
		}

		const idx = findSubarray(buffer, startMarker);
		if (idx !== -1 && buffer.length >= idx + startMarker.length + FRAME_BYTES) {
			const frameData = buffer.slice(idx + startMarker.length, idx + startMarker.length + FRAME_BYTES);
			renderRGB565Frame(frameData);
			buffer = buffer.slice(idx + startMarker.length + FRAME_BYTES);
		}
	}
}

function findSubarray(haystack, needle) {
	for (let i = 0; i <= haystack.length - needle.length; i++) {
		let ok = true;
		for (let j = 0; j < needle.length; j++) {
			if (haystack[i + j] !== needle[j]) { ok = false; break; }
		}
		if (ok) return i;
	}
	return -1;
}

function renderRGB565Frame(bytes) {
	const canvas = document.getElementById('mirrorCanvas');
	const ctx = canvas.getContext('2d');
	const img = ctx.createImageData(320, 240);
	for (let i = 0; i < 320 * 240; i++) {
		const lo = bytes[i * 2];
		const hi = bytes[i * 2 + 1];
		const c = (hi << 8) | lo;
		img.data[i * 4]     = ((c >> 11) & 0x1F) * 255 / 31;
		img.data[i * 4 + 1] = ((c >> 5) & 0x3F) * 255 / 63;
		img.data[i * 4 + 2] = (c & 0x1F) * 255 / 31;
		img.data[i * 4 + 3] = 255;
	}
	ctx.putImageData(img, 0, 0);
	showToast('2x Live Frame Captured');
}

function exportJSON() {
	const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = 'bioquantum-diary-' + appState.activeProfile.toLowerCase() + '.json';
	a.click();
}

function exportCSV() {
	const p = appState.profiles[appState.activeProfile];
	const rows = [['Timestamp', 'Profile', 'LinkedRun', 'Experiment', 'Score', 'ZScore', 'Tags', 'Notes']];
	p.diary.forEach(d => {
		rows.push([d.ts, appState.activeProfile, '"' + (d.syncRef || '') + '"', d.exp, '"' + (d.rawScore || '') + '"', d.zScore, (d.tags || []).join(';'), '"' + (d.notes || '').replace(/"/g, '""') + '"']);
	});
	const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = 'bioquantum-diary-' + appState.activeProfile.toLowerCase() + '.csv';
	a.click();
}

function importJSON(e) {
	const file = e.target.files[0];
	if (!file) return;
	const reader = new FileReader();
	reader.onload = () => {
		try {
			appState = JSON.parse(reader.result);
			saveState();
			applyTheme(appState.theme);
			renderAll();
			showToast('Backup restored');
		} catch (err) {
			showToast('Invalid JSON file');
		}
	};
	reader.readAsText(file);
}

document.getElementById('themeSelect').addEventListener('change', e => applyTheme(e.target.value));
document.getElementById('profileSelect').addEventListener('change', e => {
	appState.activeProfile = e.target.value;
	saveState();
	renderAll();
});
document.getElementById('logExp').addEventListener('change', updateScorePreview);
document.getElementById('logRawVal').addEventListener('input', updateScorePreview);
document.querySelectorAll('#tagSelector .tag-chip').forEach(chip => {
	chip.addEventListener('click', () => chip.classList.toggle('selected'));
});

loadState();
applyTheme(appState.theme);
renderAll();
checkIncomingURL();
