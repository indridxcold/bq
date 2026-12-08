/* ZenPsi Lab — Project Stargate Coordinate Remote Viewing (CRV) & 1-for-1 Blind Peer Judging */

const STARGATE_TARGETS = [
	{ name: 'Mount Etna Volcanic Caldera', coords: '37.7510° N, 14.9934° E', category: 'Volcanic / Fire', cues: 'Jagged dark basalt, rising sulfurous steam, intense heat, steep conical ridge' },
	{ name: 'Golden Gate Suspension Bridge', coords: '37.8199° N, 122.4783° W', category: 'Metallic Structure / Water', cues: 'Tall vertical steel towers, sweeping cables, cold ocean fog, rushing tidal channel' },
	{ name: 'Salar de Uyuni Salt Flats', coords: '20.1338° S, 67.4891° W', category: 'Flat Salt Basin / Mirror', cues: 'Blinding white geometric crust, vast silent horizon, mirror reflection, crisp dry air' },
	{ name: 'Perito Moreno Glacier Wall', coords: '50.4957° S, 73.1376° W', category: 'Glacial Ice / Water', cues: 'Towering blue-white ice cliff, cracking thunderous echoes, freezing meltwater lake' },
	{ name: 'Great Pyramid of Giza', coords: '29.9792° N, 31.1342° E', category: 'Ancient Stone Monument', cues: 'Massive stepped limestone triangle, arid sand plateau, dry desert wind, heavy stone' },
	{ name: 'Iguazu Waterfall Cataracts', coords: '25.6953° S, 54.4367° W', category: 'Waterfall / Rainforest', cues: 'Roaring multi-tiered cascades, dense rising mist, lush green jungle canopy, rainbows' },
	{ name: 'Atacama Desert Radio Array (ALMA)', coords: '23.0234° S, 67.7538° W', category: 'Scientific Dishes / High Plateau', cues: 'Cluster of white parabolic dishes, thin high-altitude sky, red rocky desert floor' },
	{ name: 'Blue Hole Coral Atoll (Belize)', coords: '17.3160° N, 87.5351° W', category: 'Circular Ocean Sinkhole', cues: 'Deep indigo circular void surrounded by turquoise reef ring, warm tropical salt water' },
	{ name: 'Monument Valley Sandstone Buttes', coords: '36.9980° N, 110.0985° W', category: 'Red Rock Mesas / Desert', cues: 'Flat-topped red sandstone spires, rust-orange dust, wide open arid valley' },
	{ name: 'Hoover Dam Concrete Arch', coords: '36.0161° N, 114.7377° W', category: 'Hydroelectric Dam / Canyon', cues: 'Curved massive concrete wall wedged in dark canyon rock, deep reservoir on one side' },
	{ name: 'Angkor Wat Temple Complex', coords: '13.4125° N, 103.8670° E', category: 'Carved Stone Towers / Moat', cues: 'Lotus-bud stone spires, wide rectangular water moat, humid tropical stone courtyards' },
	{ name: 'Mount Fuji Snow Cone', coords: '35.3606° N, 138.7274° E', category: 'Symmetrical Mountain Peak', cues: 'Solitary snow-capped cone above cloud layer, crisp cold air, dark volcanic slopes' },
	{ name: 'Venice Grand Canal Waterway', coords: '45.4371° N, 12.3326° E', category: 'Urban Canal / Bridges', cues: 'Winding S-shaped water street, arched stone bridges, moored wooden boats, echoing water' },
	{ name: 'Arecibo / FAST Spherical Dish', coords: '25.6529° N, 106.8566° E', category: 'Giant Bowl Reflector / Karst', cues: 'Enormous metallic bowl nestled inside green limestone sinkhole hills, suspended cables' },
	{ name: 'Namib Sand Dunes (Sossusvlei)', coords: '24.7275° S, 15.3424° E', category: 'Sweeping Sand Ridges', cues: 'Sharp S-curved orange sand ridges, stark shadow line, bleached clay pan, total silence' },
	{ name: 'Niagara Horseshoe Falls', coords: '43.0799° N, 79.0747° W', category: 'Curved River Cataract', cues: 'Wide horseshoe wall of churning green-white water, heavy mist plume, constant rumble' },
	{ name: 'Stonehenge Megalith Ring', coords: '51.1789° N, 1.8262° W', category: 'Standing Stone Circle', cues: 'Vertical weathered stones with horizontal lintels on open green grass plain, brisk wind' },
	{ name: 'Burj Khalifa Spire (Dubai)', coords: '25.1972° N, 55.2744° E', category: 'Ultra-Tall Glass Needle', cues: 'Needle-sharp metallic spire piercing sky, shimmering glass reflections, desert heat' },
	{ name: 'Crater Lake Caldera Island', coords: '42.9446° N, 122.1090° W', category: 'Deep Alpine Lake / Island', cues: 'Deep sapphire circular lake inside steep rim, pine-covered cinder cone island in center' },
	{ name: 'Geysers of Strokkur (Iceland)', coords: '64.3104° N, 20.3024° W', category: 'Geothermal Eruption / Steam', cues: 'Boiling turquoise pool erupting vertical column of hot water and steam, mineral crust' },
	{ name: 'Colosseum Oval Amphitheater', coords: '41.8902° N, 12.4922° E', category: 'Tiered Stone Oval Arena', cues: 'Curved multi-tiered travertine arches, sunken maze floor, warm ancient stonework' },
	{ name: 'Mount Rushmore Granite Relief', coords: '43.8791° N, 103.4591° W', category: 'Carved Cliff Face / Pine', cues: 'Light grey granite cliff face with sculpted geometric contours, surrounding dark pine forest' },
	{ name: 'Three Gorges Dam & Locks', coords: '30.8231° N, 111.0033° E', category: 'Long River Barrier / Locks', cues: 'Long straight concrete barrier spanning wide muddy river, stepped ship locks, misty hills' },
	{ name: 'Eiffel Tower Lattice Spire', coords: '48.8584° N, 2.2945° E', category: 'Wrought-Iron Lattice Tower', cues: 'Four curved iron lattice legs tapering into tall open-air spire, urban river park' }
];

let rvCanvasStrokes = [];
let rvIsDrawing = false;
let rvBrushColor = '#4cc9f0';

function getTargetPhotoUrl(cand) {
	if (cand && cand.img) return cand.img;
	const match = STARGATE_TARGETS.find(t => t.name === (cand && cand.name));
	return match ? match.img : '';
}

async function hydrateRvPhotos(rootEl) {
	if (!rootEl) return;
	const imgs = rootEl.querySelectorAll('img[data-wiki-title]');
	for (const imgEl of imgs) {
		const title = imgEl.getAttribute('data-wiki-title');
		if (!title) continue;
		const curSrc = imgEl.getAttribute('src');
		if (curSrc && curSrc.startsWith('http') && imgEl.complete && imgEl.naturalWidth > 0) continue;
		try {
			const api = new URL('https://en.wikipedia.org');
			api.pathname = '/w/api.php';
			api.searchParams.set('action', 'query');
			api.searchParams.set('generator', 'search');
			api.searchParams.set('gsrsearch', title);
			api.searchParams.set('gsrlimit', '1');
			api.searchParams.set('prop', 'pageimages');
			api.searchParams.set('pithumbsize', '640');
			api.searchParams.set('format', 'json');
			api.searchParams.set('origin', '*');

			const res = await fetch(api.toString());
			if (!res.ok) continue;
			const data = await res.json();
			const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
			if (pages[0] && pages[0].thumbnail && pages[0].thumbnail.source) {
				imgEl.src = pages[0].thumbnail.source;
			}
		} catch (e) {}
	}
}

function qRandInt(max) {
	const arr = new Uint32Array(1);
	crypto.getRandomValues(arr);
	return arr[0] % max;
}

const STARGATE_CATEGORIES = [
	{ cat: 'Category:Volcanoes', label: 'Volcanic / Mountain' },
	{ cat: 'Category:Suspension_bridges', label: 'Bridge / Engineering' },
	{ cat: 'Category:Waterfalls', label: 'Waterfall / River' },
	{ cat: 'Category:Glaciers', label: 'Glacier / Ice' },
	{ cat: 'Category:Ancient_monuments', label: 'Ancient Monument' },
	{ cat: 'Category:Lighthouses', label: 'Coastal Lighthouse' },
	{ cat: 'Category:Canyons', label: 'Canyon / Gorge' },
	{ cat: 'Category:Dams', label: 'Dam / Reservoir' },
	{ cat: 'Category:Castles', label: 'Fortress / Castle' },
	{ cat: 'Category:Astronomical_observatories', label: 'Observatory / Dome' },
	{ cat: 'Category:Deserts', label: 'Desert / Arid Basin' },
	{ cat: 'Category:Islands', label: 'Island / Coastline' },
	{ cat: 'Category:Caves', label: 'Cavern / Subterranean' },
	{ cat: 'Category:Cathedrals', label: 'Cathedral / Architecture' },
	{ cat: 'Category:National_parks_of_the_United_States', label: 'National Park / Wilderness' },
	{ cat: 'Category:World_Heritage_Sites', label: 'World Heritage Landmark' }
];

function formatCoordPair(lat, lon) {
	const ns = lat >= 0 ? 'N' : 'S';
	const ew = lon >= 0 ? 'E' : 'W';
	return Math.abs(lat).toFixed(4) + '° ' + ns + ', ' + Math.abs(lon).toFixed(4) + '° ' + ew;
}

async function fetchCategoryTarget(catObj, seenSet) {
	const api = new URL('https://en.wikipedia.org');
	api.pathname = '/w/api.php';
	api.searchParams.set('action', 'query');
	api.searchParams.set('generator', 'categorymembers');
	api.searchParams.set('gcmtitle', catObj.cat);
	api.searchParams.set('gcmtype', 'page');
	api.searchParams.set('gcmlimit', '50');
	api.searchParams.set('prop', 'coordinates|pageimages|extracts');
	api.searchParams.set('exintro', '1');
	api.searchParams.set('explaintext', '1');
	api.searchParams.set('exsentences', '1');
	api.searchParams.set('pithumbsize', '640');
	api.searchParams.set('format', 'json');
	api.searchParams.set('origin', '*');
	const url = api.toString();
	const res = await fetch(url);
	if (!res.ok) return null;
	const data = await res.json();
	const pages = data && data.query && data.query.pages ? Object.values(data.query.pages) : [];
	const valid = pages.filter(p =>
		p && p.title && !seenSet.has(p.title) &&
		p.thumbnail && p.thumbnail.source &&
		Array.isArray(p.coordinates) && p.coordinates.length > 0
	);
	if (!valid.length) return null;
	const pick = valid[qRandInt(valid.length)];
	const c = pick.coordinates[0];
	const cleanCues = (pick.extract || catObj.label).replace(/\s+/g, ' ').trim().slice(0, 140);
	return {
		name: pick.title,
		coords: formatCoordPair(c.lat, c.lon),
		lat: c.lat,
		lon: c.lon,
		category: catObj.label,
		cues: cleanCues,
		img: pick.thumbnail.source
	};
}

async function generateCrvTrialPacket(seenNames = new Set()) {
	const chosenCats = [];
	while (chosenCats.length < 4) {
		const c = STARGATE_CATEGORIES[qRandInt(STARGATE_CATEGORIES.length)];
		if (!chosenCats.includes(c)) chosenCats.push(c);
	}

	let candidates = [];
	try {
		const fetched = await Promise.all(chosenCats.map(c => fetchCategoryTarget(c, seenNames)));
		candidates = fetched.filter(Boolean);
	} catch (e) {}

	// Fill any missing slots from fallback pool (excluding already-seen names)
	const fallbackPool = STARGATE_TARGETS.filter(t => !seenNames.has(t.name));
	const sourcePool = fallbackPool.length >= 4 ? fallbackPool : STARGATE_TARGETS;
	while (candidates.length < 4) {
		const r = sourcePool[qRandInt(sourcePool.length)];
		if (!candidates.some(x => x.name === r.name)) candidates.push(r);
	}

	const targetIndex = qRandInt(4);
	const codeA = String(1000 + qRandInt(9000));
	const codeB = String(1000 + qRandInt(9000));
	return {
		coordCode: 'TRG-' + codeA + '-' + codeB,
		targetIndex,
		candidates
	};
}

async function renderRemoteViewingLab() {
	const box = document.getElementById('rvLabContainer');
	if (!box) return;
	box.innerHTML = '<div style="font-size:12px;color:var(--sub);">Loading Project Stargate CRV Telemetry...</div>';

	if (!sbSession || !sbSession.user) {
		box.innerHTML =
			'<div class="stat-box" style="border-color:var(--accent);">' +
				'<div class="stat-label">PROJECT STARGATE • COORDINATE REMOTE VIEWING (CRV)</div>' +
				'<p style="font-size:13px;color:var(--txt);line-height:1.5;margin:8px 0;">Sign in to generate quantum-seeded blind location coordinates, sketch your sensory impressions, and participate in 1-for-1 double-blind peer judging.</p>' +
				'<button class="primary" onclick="openAuthModal()">Sign In / Create Researcher Account</button>' +
			'</div>';
		return;
	}

	let sessions = [];
	let judgments = [];
	try {
		const [sRes, jRes] = await Promise.all([
			fetch(SUPABASE_URL + '/rest/v1/rv_sessions?select=*&order=created_at.desc&limit=100', { headers: sbHeaders(false) }),
			fetch(SUPABASE_URL + '/rest/v1/rv_judgments?select=*&order=created_at.desc&limit=300', { headers: sbHeaders(false) })
		]);
		if (sRes.ok) sessions = await sRes.json();
		if (jRes.ok) judgments = await jRes.json();
	} catch (e) {
		console.warn('CRV load err:', e);
	}
	const myId = sbSession.user.id;
	const mySessions = sessions.filter(s => s.user_id === myId);
	const myJudgments = judgments.filter(j => j.judge_id === myId);
	const judgedSessionIds = new Set(myJudgments.map(j => j.session_id));

	// Peer sessions available for this researcher to judge blindly
	const peerQueue = sessions.filter(s => s.user_id !== myId && !judgedSessionIds.has(s.id));
	// Sort so sessions with fewest judgments get judged first
	peerQueue.sort((a, b) => {
		const diff = (a.judgments_count || 0) - (b.judgments_count || 0);
		return diff !== 0 ? diff : new Date(a.created_at) - new Date(b.created_at);
	});

	const mustJudgeFirst = (mySessions.length >= 1 && myJudgments.length < mySessions.length && peerQueue.length > 0);

	box.innerHTML = '';

	// Top Protocol Status Banner
	const headerCard = document.createElement('div');
	headerCard.className = 'stat-box';
	headerCard.style.borderColor = 'var(--accent2)';
	headerCard.innerHTML =
		'<div class="stat-label">PROJECT STARGATE • COORDINATE REMOTE VIEWING (CRV)</div>' +
		'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;">' +
			'<div style="font-size:12.5px;color:var(--txt);">Your CRV Sessions: <strong>' + mySessions.length + '</strong> • Blind Peer Judgments Completed: <strong>' + myJudgments.length + '</strong></div>' +
			'<span class="mini-pill">1-FOR-1 DOUBLE-BLIND PROTOCOL</span>' +
		'</div>';
	box.appendChild(headerCard);

	// 1-for-1 Blind Peer Judging Module (Always shown if peer sessions exist, and required before 2nd+ session)
	if (peerQueue.length > 0) {
		renderBlindJudgeCard(box, peerQueue[0], mustJudgeFirst, peerQueue.length);
	}

	// New CRV Viewing Session Form (Unlocked if 1st session, or 1-for-1 quota met, or no peer queue waiting)
	const seenNames = new Set();
	mySessions.forEach(s => {
		if (Array.isArray(s.candidates)) {
			s.candidates.forEach(c => { if (c && c.name) seenNames.add(c.name); });
		}
	});

	const unjudgedMine = mySessions.filter(s => (s.judgments_count || 0) === 0).length;
	if (!mustJudgeFirst && unjudgedMine < 7) {
		await renderNewCrvSessionCard(box, seenNames);
	} else if (!mustJudgeFirst && unjudgedMine >= 7) {

		const capCard = document.createElement('div');
		capCard.className = 'stat-box';
		capCard.style.borderColor = 'var(--accent)';
		capCard.innerHTML =
			'<div class="stat-label">PENDING QUEUE LIMIT REACHED (7 / 7)</div>' +
			'<p style="font-size:12.5px;color:var(--txt);margin-top:4px;line-height:1.5;">You currently have <strong>7 CRV sessions</strong> awaiting blind peer judgment. Pending trials are reviewed in order from <strong>oldest to newest</strong>—once a peer researcher evaluates your oldest session (or a new peer trial arrives for you to judge), your next session will unlock automatically.</p>';
		box.appendChild(capCard);
	}

	// My Past CRV Sessions & Target Reveals
	renderMyCrvHistory(box, mySessions, judgments);
}
function renderBlindJudgeCard(container, session, isBlocking, queueTotal) {
	const card = document.createElement('div');
	card.className = 'stat-box';
	card.style.border = isBlocking ? '2px solid var(--accent)' : '1.5px solid var(--accent2)';
	card.style.background = 'linear-gradient(160deg, var(--card-hi), var(--bg-bot))';

	const bannerTitle = isBlocking
		? '👁️ ACTION REQUIRED: JUDGE THIS PEER TRIAL TO UNLOCK YOUR NEXT SESSION'
		: '👁️ PEER REMOTE VIEWING TRIAL WAITING FOR YOUR BLIND JUDGMENT';

	const bannerSub = isBlocking
		? 'Before starting another session, please blindly compare the researcher\'s sketch & impressions below against the 4 candidate targets (' + queueTotal + ' peer trial(s) in queue).'
		: 'Help another researcher verify their session by blindly matching their sketch & impressions below to one of the 4 candidate targets (' + queueTotal + ' awaiting review).';

	const sketchHtml = session.sketch_data
		? '<div style="margin-top:8px;"><div style="font-size:10px;font-family:var(--font-mono);color:var(--sub);margin-bottom:4px;">STAGE III SKETCH:</div><img src="' + session.sketch_data + '" alt="Peer CRV Sketch" style="max-width:100%;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:#0c0c10;" /></div>'
		: '';

	const cands = Array.isArray(session.candidates) ? session.candidates : [];
	let optionsHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));gap:10px;">';
	cands.forEach((c, idx) => {
		const photoUrl = getTargetPhotoUrl(c);
		const srcAttr = photoUrl ? 'src="' + photoUrl + '" ' : '';
		const imgTag = '<img referrerpolicy="no-referrer" data-wiki-title="' + escapeHtml(c.name) + '" ' + srcAttr + 'alt="' + escapeHtml(c.name) + '" onerror="this.removeAttribute(\'src\');hydrateRvPhotos(this.parentElement);" style="width:100%;height:140px;object-fit:cover;border-radius:6px;margin-bottom:6px;border:1px solid rgba(255,255,255,0.14);background:#121218;" />';
		optionsHtml +=
			'<label id="rvCandLabel_' + idx + '" style="display:flex;flex-direction:column;background:var(--bg-bot);padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.14);cursor:pointer;">' +
				imgTag +
				'<div style="display:flex;align-items:flex-start;gap:8px;">' +
					'<input type="radio" name="rvJudgeChoice" value="' + idx + '" style="width:auto;margin-top:3px;" />' +
					'<div>' +
						'<div style="font-weight:800;font-size:13px;color:var(--txt);">Candidate ' + String.fromCharCode(65 + idx) + ': ' + escapeHtml(c.name) + '</div>' +
						'<div style="font-size:11px;color:var(--accent2);margin-top:1px;">' + escapeHtml(c.category) + '</div>' +
						'<div style="font-size:11px;color:var(--sub);margin-top:3px;line-height:1.35;">Key Features: ' + escapeHtml(c.cues) + '</div>' +
					'</div>' +
				'</div>' +
			'</label>';
	});
	optionsHtml += '</div>';

	card.innerHTML =
		'<div style="background:rgba(255,255,255,0.05);border-left:4px solid var(--accent);padding:10px 12px;border-radius:6px;margin-bottom:10px;">' +
			'<div style="font-size:15px;font-weight:900;color:var(--accent);letter-spacing:0.4px;">' + bannerTitle + '</div>' +
			'<div style="font-size:12.5px;color:var(--txt);margin-top:4px;line-height:1.45;">' + bannerSub + '</div>' +
		'</div>' +
		'<div class="stat-label" style="margin-bottom:6px;">BLIND VIEWER IMPRESSIONS • COORDINATE ' + escapeHtml(session.coord_code) + '</div>' +
		'<div style="background:var(--bg-bot);padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);display:grid;gap:6px;font-size:12.5px;">' +
			'<div><strong style="color:var(--accent2);">Stage I (Gestalt):</strong> ' + escapeHtml(session.stage1_gestalt || '—') + '</div>' +
			'<div><strong style="color:var(--accent2);">Stage II (Sensory):</strong> ' + escapeHtml(session.stage2_sensory || '—') + '</div>' +
			'<div><strong style="color:var(--accent2);">Stage III (Dimensional):</strong> ' + escapeHtml(session.stage3_dimensional || '—') + '</div>' +
			'<div><strong style="color:var(--accent2);">Stage IV (Aesthetic):</strong> ' + escapeHtml(session.stage4_aesthetic || '—') + '</div>' +
			sketchHtml +
		'</div>' +
		'<div style="margin-top:12px;display:grid;gap:8px;">' +
			'<div style="font-size:11.5px;font-weight:800;font-family:var(--font-mono);color:var(--accent);">STEP 1 • SELECT WHICH CANDIDATE BEST MATCHES THE SKETCH &amp; IMPRESSIONS:</div>' +
			optionsHtml +
			'<button class="primary" id="btnLockJudgePick">Lock Choice &amp; Reveal True Target</button>' +
		'</div>' +
		'<div id="rvStep2RevealBox" style="display:none;margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.14);gap:8px;"></div>';

	container.appendChild(card);
	hydrateRvPhotos(card);

	const lockBtn = document.getElementById('btnLockJudgePick');
	if (lockBtn) {
		lockBtn.onclick = () => {
			const picked = document.querySelector('input[name="rvJudgeChoice"]:checked');
			if (!picked) {
				if (typeof showToast === 'function') showToast('Please select one of the 4 candidate images first');
				return;
			}
			const chosenIdx = parseInt(picked.value, 10);
			const trueIdx = session.target_index;
			const trueCand = cands[trueIdx] || { name: 'Candidate ' + String.fromCharCode(65 + trueIdx), coords: '', cues: '' };
			const isHit = (chosenIdx === trueIdx);

			document.querySelectorAll('input[name="rvJudgeChoice"]').forEach((r, i) => {
				r.disabled = true;
				const lbl = document.getElementById('rvCandLabel_' + i);
				if (!lbl) return;
				if (i === trueIdx) {
					lbl.style.border = '2.5px solid #2ee578';
					lbl.style.boxShadow = '0 0 14px rgba(46, 229, 120, 0.35)';
				} else {
					lbl.style.border = '1px solid rgba(255,255,255,0.12)';
					lbl.style.opacity = '0.5';
				}
			});

			lockBtn.style.display = 'none';

			const revealBox = document.getElementById('rvStep2RevealBox');
			revealBox.style.display = 'grid';
			revealBox.innerHTML =
				'<div style="background:var(--bg-bot);padding:10px 12px;border-radius:8px;border:1.5px solid ' + (isHit ? 'var(--ok)' : 'var(--accent)') + ';">' +
					'<div style="font-size:13px;font-weight:900;color:' + (isHit ? 'var(--ok)' : 'var(--accent)') + ';">' +
						(isHit ? '✓ DIRECT HIT! You matched the viewer\'s true target!' : 'TRUE TARGET REVEALED: Candidate ' + String.fromCharCode(65 + trueIdx) + ' — ' + escapeHtml(trueCand.name)) +
					'</div>' +
					'<div style="font-size:12px;color:var(--txt);margin-top:3px;"><strong>Actual Target:</strong> ' + escapeHtml(trueCand.name) + (trueCand.coords ? ' (' + escapeHtml(trueCand.coords) + ')' : '') + '</div>' +
					'<div style="font-size:11.5px;color:var(--sub);margin-top:2px;">' + escapeHtml(trueCand.cues || '') + '</div>' +
				'</div>' +
				'<div style="font-size:11.5px;font-weight:800;font-family:var(--font-mono);color:var(--accent);margin-top:4px;">STEP 2 • NOW THAT YOU SEE THE TRUE TARGET, RATE OVERALL CORRESPONDENCE (TAKING ALL NOTES &amp; SKETCH INTO ACCOUNT):</div>' +
				'<select id="rvJudgeSriScore">' +
					'<option value="0">0 — Essentially no correspondence</option>' +
					'<option value="1">1 — Very weak / isolated elemental overlap</option>' +
					'<option value="2">2 — Weak correspondence with minor sensory match</option>' +
					'<option value="3">3 — Mixture of correct and incorrect elements</option>' +
					'<option value="4">4 — Good correspondence with several matchable elements</option>' +
					'<option value="5">5 — Strong correspondence with clear structural &amp; sensory match</option>' +
					'<option value="6">6 — Very strong correspondence (nearly complete match)</option>' +
					'<option value="7">7 — Virtually complete / unmistakable direct hit</option>' +
				'</select>' +
				'<input type="text" id="rvJudgeNotes" maxlength="400" placeholder="Optional feedback for the viewer on what matched..." />' +
				'<button class="primary" id="btnFinalSubmitJudgment">Submit Final Rating &amp; Unlock</button>';

			document.getElementById('btnFinalSubmitJudgment').onclick = () => submitBlindJudgment(session.id, chosenIdx);
		};
	}
}

async function submitBlindJudgment(sessionId, chosenIndex) {
	const btn = document.getElementById('btnFinalSubmitJudgment');
	if (btn) {
		btn.disabled = true;
		btn.textContent = 'Submitting Final Rating...';
	}
	try {
		const sriScore = parseInt(document.getElementById('rvJudgeSriScore').value, 10);
		const judgeNotes = document.getElementById('rvJudgeNotes').value.trim();

		const payload = {
			session_id: sessionId,
			judge_id: sbSession.user.id,
			chosen_index: chosenIndex,
			sri_score: sriScore,
			judge_notes: judgeNotes
		};

		let res = await fetch(SUPABASE_URL + '/rest/v1/rv_judgments', {
			method: 'POST',
			headers: sbHeaders(true),
			body: JSON.stringify(payload)
		});
		if (res.status === 401 && await refreshSupabaseSession()) {
			res = await fetch(SUPABASE_URL + '/rest/v1/rv_judgments', {
				method: 'POST',
				headers: sbHeaders(true),
				body: JSON.stringify(payload)
			});
		}
		if (!res.ok) {
			const errTxt = await res.text();
			if (typeof showToast === 'function') showToast('Judgment failed (' + res.status + '): ' + errTxt.slice(0, 60));
			if (btn) { btn.disabled = false; btn.textContent = 'Submit Final Rating & Unlock'; }
			return;
		}
		await renderRemoteViewingLab();
		if (typeof showToast === 'function') showToast('Blind judgment & SRI rating recorded!');
	} catch (err) {
		if (typeof showToast === 'function') showToast('Error: ' + (err && err.message ? err.message : err));
		if (btn) { btn.disabled = false; btn.textContent = 'Submit Final Rating & Unlock'; }
	}
}

function setCrvBrushColor(hex, btnEl) {
	rvBrushColor = hex;
	document.querySelectorAll('.crv-swatch').forEach(b => {
		b.style.outline = 'none';
		b.style.transform = 'scale(1)';
	});
	if (btnEl) {
		btnEl.style.outline = '2px solid #ffffff';
		btnEl.style.transform = 'scale(1.18)';
	}
}

function updateCrvSubmitState() {
	const btn = document.getElementById('btnSubmitCrv');
	const hint = document.getElementById('crvSubmitHint');
	if (!btn) return;
	const s1 = (document.getElementById('crvStage1')?.value || '').trim();
	const s2 = (document.getElementById('crvStage2')?.value || '').trim();
	const s3 = (document.getElementById('crvStage3')?.value || '').trim();
	const s4 = (document.getElementById('crvStage4')?.value || '').trim();
	const ready = ((s1 + s2 + s3 + s4).length >= 10 || rvCanvasStrokes.length >= 12);
	btn.disabled = !ready;
	btn.style.opacity = ready ? '1' : '0.45';
	btn.style.cursor = ready ? 'pointer' : 'not-allowed';
	if (hint) {
		hint.textContent = ready
			? 'Ready to lock & submit blind session.'
			: 'Enter at least 10 characters of impressions or draw a sketch to unlock submission.';
	}
}

async function renderNewCrvSessionCard(container, seenNames = new Set()) {
	const packet = await generateCrvTrialPacket(seenNames);
	const card = document.createElement('div');
	card.className = 'stat-box';
	card.style.borderColor = 'var(--accent)';

	const swatches = [
		{ hex: '#4cc9f0', label: 'Cyan / Water' },
		{ hex: '#ffca3a', label: 'Gold / Light' },
		{ hex: '#ff595e', label: 'Red / Heat & Structure' },
		{ hex: '#8ac926', label: 'Green / Nature' },
		{ hex: '#f8f9fa', label: 'White / Outline' }
	].map((s, i) =>
		'<button type="button" class="crv-swatch" title="' + s.label + '" onclick="setCrvBrushColor(\'' + s.hex + '\', this)" style="width:22px;height:22px;border-radius:50%;padding:0;background:' + s.hex + ';border:1px solid rgba(0,0,0,0.6);cursor:pointer;' + (i === 0 ? 'outline:2px solid #ffffff;transform:scale(1.18);' : '') + '"></button>'
	).join('');

	card.innerHTML =
		'<div class="stat-label">NEW BLIND TARGET SESSION • STARGATE CRV PROTOCOL</div>' +
		'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:8px 0;">' +
			'<div style="font-size:18px;font-weight:900;font-family:var(--font-mono);color:var(--accent);letter-spacing:1.5px;">' + packet.coordCode + '</div>' +
			'<span style="font-size:11px;color:var(--sub);font-family:var(--font-mono);">QUANTUM SEED LOCKED (BLIND)</span>' +
		'</div>' +
		'<p style="font-size:12px;color:var(--sub);line-height:1.45;margin-bottom:10px;">' +
			'Clear your mind, focus on coordinate <strong>' + packet.coordCode + '</strong>, and record your raw sensory impressions below without guessing names. After submitting, a peer researcher will judge your session blindly before the true target coordinate is revealed.' +
		'</p>' +
		'<div style="display:grid;gap:8px;">' +
			'<input type="text" id="crvStage1" maxlength="280" oninput="updateCrvSubmitState()" placeholder="Stage I (Gestalt / First Flash): e.g. Land, water, tall structure, motion, open void..." />' +
			'<textarea id="crvStage2" rows="2" maxlength="900" oninput="updateCrvSubmitState()" placeholder="Stage II (Sensory): Colors, temperatures, textures, sounds, smells..."></textarea>' +
			'<textarea id="crvStage3" rows="2" maxlength="900" oninput="updateCrvSubmitState()" placeholder="Stage III (Dimensional): Shapes, angles, scale, vertical vs. flat, enclosed vs. open..."></textarea>' +
			'<div>' +
				'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">' +
					'<span style="font-size:11px;font-family:var(--font-mono);color:var(--sub);">STAGE III MULTI-COLOR SKETCHPAD:</span>' +
					'<div style="display:flex;align-items:center;gap:7px;">' +
						swatches +
						'<button type="button" class="ghost" style="padding:3px 8px;font-size:11px;margin-left:4px;" onclick="clearCrvSketchpad()">Clear</button>' +
					'</div>' +
				'</div>' +
				'<canvas id="crvSketchCanvas" width="480" height="190" style="width:100%;height:170px;background:#0c0c10;border:1px solid rgba(255,255,255,0.2);border-radius:8px;touch-action:none;cursor:crosshair;display:block;"></canvas>' +
			'</div>' +
			'<input type="text" id="crvStage4" maxlength="550" oninput="updateCrvSubmitState()" placeholder="Stage IV (Aesthetic / Emotional Impact): Calm, vast, ancient, energetic, cold..." />' +
			'<button class="primary" id="btnSubmitCrv" disabled style="opacity:0.45;cursor:not-allowed;">Lock &amp; Submit Blind CRV Session</button>' +
			'<div id="crvSubmitHint" style="font-size:11px;color:var(--sub);text-align:center;">Enter at least 10 characters of impressions or draw a sketch to unlock submission.</div>' +
		'</div>';

	container.appendChild(card);
	initCrvSketchpad();

	const submitBtn = document.getElementById('btnSubmitCrv');
	if (submitBtn) {
		submitBtn.onclick = async () => {
			const s1 = document.getElementById('crvStage1').value.trim();
			const s2 = document.getElementById('crvStage2').value.trim();
			const s3 = document.getElementById('crvStage3').value.trim();
			const s4 = document.getElementById('crvStage4').value.trim();
			if ((s1 + s2 + s3 + s4).length < 10 && rvCanvasStrokes.length < 12) {
				updateCrvSubmitState();
				return;
			}
			submitBtn.disabled = true;
			submitBtn.textContent = 'Submitting Blind Session...';
			try {
				const canvas = document.getElementById('crvSketchCanvas');
				const sketchData = (rvCanvasStrokes.length > 0 && canvas) ? canvas.toDataURL('image/png') : '';

				const payload = {
					user_id: sbSession.user.id,
					coord_code: packet.coordCode,
					target_index: packet.targetIndex,
					candidates: packet.candidates,
					stage1_gestalt: s1,
					stage2_sensory: s2,
					stage3_dimensional: s3,
					stage4_aesthetic: s4,
					sketch_data: sketchData
				};

				let res = await fetch(SUPABASE_URL + '/rest/v1/rv_sessions', {
					method: 'POST',
					headers: sbHeaders(true),
					body: JSON.stringify(payload)
				});
				if (res.status === 401 && await refreshSupabaseSession()) {
					res = await fetch(SUPABASE_URL + '/rest/v1/rv_sessions', {
						method: 'POST',
						headers: sbHeaders(true),
						body: JSON.stringify(payload)
					});
				}
				if (!res.ok) {
					const errTxt = await res.text();
					const hint = document.getElementById('crvSubmitHint');
					if (hint) hint.textContent = 'Save failed (' + res.status + '): ' + errTxt.slice(0, 60);
					submitBtn.disabled = false;
					submitBtn.textContent = 'Lock & Submit Blind CRV Session';
					return;
				}
				await renderRemoteViewingLab();
				if (typeof showToast === 'function') showToast('CRV session ' + packet.coordCode + ' locked & submitted!');
			} catch (err) {
				const hint = document.getElementById('crvSubmitHint');
				if (hint) hint.textContent = 'Error: ' + (err && err.message ? err.message : err);
				submitBtn.disabled = false;
				submitBtn.textContent = 'Lock & Submit Blind CRV Session';
			}
		};
	}
}

function initCrvSketchpad() {
	const canvas = document.getElementById('crvSketchCanvas');
	if (!canvas) return;
	const ctx = canvas.getContext('2d');
	rvCanvasStrokes = [];
	rvIsDrawing = false;
	rvBrushColor = '#4cc9f0';

	const getPos = (e) => {
		const rect = canvas.getBoundingClientRect();
		const clientX = e.touches ? e.touches[0].clientX : e.clientX;
		const clientY = e.touches ? e.touches[0].clientY : e.clientY;
		return {
			x: (clientX - rect.left) * (canvas.width / rect.width),
			y: (clientY - rect.top) * (canvas.height / rect.height)
		};
	};

	const start = (e) => {
		e.preventDefault();
		rvIsDrawing = true;
		const p = getPos(e);
		ctx.fillStyle = rvBrushColor;
		ctx.strokeStyle = rvBrushColor;
		ctx.lineWidth = 2.5;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
		ctx.fill();
		ctx.beginPath();
		ctx.moveTo(p.x, p.y);
		rvCanvasStrokes.push(p);
		updateCrvSubmitState();
	};
	const move = (e) => {
		if (!rvIsDrawing) return;
		e.preventDefault();
		const p = getPos(e);
		ctx.lineTo(p.x, p.y);
		ctx.stroke();
		rvCanvasStrokes.push(p);
		if (rvCanvasStrokes.length === 12) updateCrvSubmitState();
	};
	const end = () => { rvIsDrawing = false; };

	canvas.addEventListener('mousedown', start);
	canvas.addEventListener('mousemove', move);
	window.addEventListener('mouseup', end);
	canvas.addEventListener('touchstart', start, { passive: false });
	canvas.addEventListener('touchmove', move, { passive: false });
	canvas.addEventListener('touchend', end);
}

function clearCrvSketchpad() {
	const canvas = document.getElementById('crvSketchCanvas');
	if (!canvas) return;
	canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
	rvCanvasStrokes = [];
	updateCrvSubmitState();
}

function renderMyCrvHistory(container, mySessions, allJudgments) {
	if (!mySessions.length) return;
	const box = document.createElement('div');
	box.className = 'stat-box';
	box.innerHTML = '<div class="stat-label" style="margin-bottom:8px;">MY CRV SESSION LOG &amp; TARGET REVEALS (' + mySessions.length + ') — TAP ANY SESSION FOR FULL REPORT</div>';

	mySessions.forEach(s => {
		const dt = new Date(s.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
		const jCount = s.judgments_count || 0;
		const cands = Array.isArray(s.candidates) ? s.candidates : [];
		const trueTarget = cands[s.target_index] || { name: 'Unknown', coords: '', category: '', cues: '' };

		const row = document.createElement('div');
		row.className = 'diary-entry';
		row.style.cssText = 'margin-bottom:10px;cursor:pointer;transition:border-color 0.15s;';

		const impressionsHtml =
			'<div style="background:var(--bg-bot);padding:10px;border-radius:8px;border:1px solid rgba(255,255,255,0.08);display:grid;gap:5px;font-size:12px;margin-top:8px;">' +
				'<div style="font-size:10px;font-family:var(--font-mono);color:var(--accent);">YOUR RECORDED STARGATE IMPRESSIONS:</div>' +
				'<div><strong style="color:var(--accent2);">Stage I (Gestalt):</strong> ' + escapeHtml(s.stage1_gestalt || '—') + '</div>' +
				'<div><strong style="color:var(--accent2);">Stage II (Sensory):</strong> ' + escapeHtml(s.stage2_sensory || '—') + '</div>' +
				'<div><strong style="color:var(--accent2);">Stage III (Dimensional):</strong> ' + escapeHtml(s.stage3_dimensional || '—') + '</div>' +
				'<div><strong style="color:var(--accent2);">Stage IV (Aesthetic):</strong> ' + escapeHtml(s.stage4_aesthetic || '—') + '</div>' +
			'</div>';

		if (jCount === 0) {
			const sketchOnly = s.sketch_data
				? '<div style="margin-top:8px;"><div style="font-size:10px;font-family:var(--font-mono);color:var(--sub);margin-bottom:3px;">YOUR STAGE III SKETCH:</div><img src="' + s.sketch_data + '" alt="My CRV Sketch" style="max-width:100%;max-height:160px;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#0c0c10;" /></div>'
				: '';

			row.innerHTML =
				'<div class="diary-meta"><span><strong>' + escapeHtml(s.coord_code) + '</strong> • ' + dt + '</span><span style="color:var(--accent);">⏳ AWAITING BLIND PEER JUDGE (TAP TO VIEW NOTES)</span></div>' +
				'<div style="font-size:12px;color:var(--sub);">Target photo &amp; location remain sealed until at least 1 peer researcher completes blind judging.</div>' +
				'<div class="crv-detail-drawer" style="display:none;">' + impressionsHtml + sketchOnly + '</div>';
		} else {
			const sJudgments = allJudgments.filter(j => j.session_id === s.id);
			const photoUrl = getTargetPhotoUrl(trueTarget);
			const srcAttr = photoUrl ? 'src="' + photoUrl + '" ' : '';
			const targetImgHtml = '<div><div style="font-size:10px;font-family:var(--font-mono);color:var(--accent);margin-bottom:3px;">TRUE TARGET PHOTO:</div><img referrerpolicy="no-referrer" data-wiki-title="' + escapeHtml(trueTarget.name) + '" ' + srcAttr + 'alt="' + escapeHtml(trueTarget.name) + '" style="width:100%;height:165px;object-fit:cover;border-radius:8px;border:1px solid var(--accent);background:#121218;" /></div>';
			const sketchImgHtml = s.sketch_data
				? '<div><div style="font-size:10px;font-family:var(--font-mono);color:var(--sub);margin-bottom:3px;">YOUR STAGE III SKETCH:</div><img src="' + s.sketch_data + '" alt="My CRV Sketch" style="width:100%;height:165px;object-fit:contain;border-radius:8px;border:1px solid rgba(255,255,255,0.2);background:#0c0c10;" /></div>'
				: '';

			let judgmentsHtml = '<div style="margin-top:8px;display:grid;gap:6px;"><div style="font-size:10px;font-family:var(--font-mono);color:var(--accent2);">BLIND PEER JUDGMENT BREAKDOWN:</div>';
			sJudgments.forEach((j, idx) => {
				const pickedCand = cands[j.chosen_index] || { name: 'Candidate ' + String.fromCharCode(65 + j.chosen_index) };
				const isMatch = (j.chosen_index === s.target_index);
				const matchBadge = isMatch
					? '<span style="color:var(--ok);font-weight:800;">✓ DIRECT HIT (Matched True Target)</span>'
					: '<span style="color:var(--sub);">Picked Candidate ' + String.fromCharCode(65 + j.chosen_index) + ': ' + escapeHtml(pickedCand.name) + '</span>';
				judgmentsHtml +=
					'<div style="background:var(--bg-bot);padding:8px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.1);font-size:12px;">' +
						'<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;">' +
							'<span><strong>Judge #' + (idx + 1) + ':</strong> ' + matchBadge + '</span>' +
							'<span style="color:var(--accent);font-weight:800;">SRI Score: ' + j.sri_score + ' / 7</span>' +
						'</div>' +
						(j.judge_notes ? '<div style="color:var(--txt);margin-top:4px;font-style:italic;">“' + escapeHtml(j.judge_notes) + '”</div>' : '') +
					'</div>';
			});
			judgmentsHtml += '</div>';

			row.innerHTML =
				'<div class="diary-meta"><span><strong>' + escapeHtml(s.coord_code) + '</strong> • ' + dt + '</span><span style="color:var(--ok);">✓ JUDGED (' + jCount + 'x) • AVG SRI: ' + s.avg_sri_score + '/7 • HITS: ' + s.hit_count + '/' + jCount + ' ▾</span></div>' +
				'<div style="font-size:13.5px;font-weight:800;color:var(--accent);margin-top:4px;">REVEALED TARGET: ' + escapeHtml(trueTarget.name) + ' (' + escapeHtml(trueTarget.coords) + ')</div>' +
				'<div style="font-size:11.5px;color:var(--sub);margin-top:2px;">Category: ' + escapeHtml(trueTarget.category) + ' • ' + escapeHtml(trueTarget.cues) + '</div>' +
				'<div class="crv-detail-drawer" style="display:none;margin-top:8px;">' +
					'<div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(190px, 1fr));gap:8px;">' +
						targetImgHtml +
						sketchImgHtml +
					'</div>' +
					impressionsHtml +
					judgmentsHtml +
				'</div>';
		}

		row.onclick = () => {
			const drawer = row.querySelector('.crv-detail-drawer');
			if (!drawer) return;
			const opening = drawer.style.display === 'none';
			drawer.style.display = opening ? 'block' : 'none';
			if (opening) hydrateRvPhotos(drawer);
		};

		box.appendChild(row);
	});

	container.appendChild(box);
}
