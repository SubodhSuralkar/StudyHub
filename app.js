// ── Patch: map window.Recharts exports so components work ──────────────
// Check if Recharts loaded
if (!window.Recharts) {
	document.body.innerHTML = `
        <div style="color:#ef4444; background:#05050f; padding:2rem; font-family:sans-serif; text-align:center;">
            <h2>🚨 Recharts failed to load</h2>
            <p>Please check your internet connection or try a different CDN.</p>
            <p>Open the browser console (F12) for more details.</p>
        </div>
    `;
	throw new Error("Recharts not loaded – cannot start app");
}

// Now safe to destructure
const {
	BarChart,
	Bar,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	Cell,
	PieChart,
	Pie,
} = window.Recharts;

// Rest of your code (make sure there are NO import/export statements)
// ── Patch: window.storage → localStorage ───────────────────────────────
window.storage = {
	get: (key) =>
		Promise.resolve(
			localStorage.getItem(key) ? { value: localStorage.getItem(key) } : null,
		),
	set: (key, val) => Promise.resolve(localStorage.setItem(key, val)),
	delete: (key) => Promise.resolve(localStorage.removeItem(key)),
};

// ── Destructure React hooks ─────────────────────────────────────────────
const { useState, useEffect, useRef } = React;

// ── Theme ────────────────────────────────────────────────────────────────
const C = {
	bg: "#05050f",
	card: "#0d0d1f",
	border: "#1a1a35",
	purple: "#a855f7",
	cyan: "#22d3ee",
	gold: "#f59e0b",
	pink: "#ec4899",
	green: "#10b981",
	red: "#ef4444",
	orange: "#f97316",
	text: "#e2e8f0",
	muted: "#64748b",
};
const CONF_PAL = [C.purple, C.cyan, C.gold, C.pink, C.green, C.orange];

// ── Subject config ────────────────────────────────────────────────────────
const SUBJ_COL = { Physics: C.orange, Chemistry: C.green, Maths: C.pink };
const XP_PER_HR = { Physics: 100, Chemistry: 100, Maths: 200 };
const SUBJECTS = ["Physics", "Chemistry", "Maths"];

const CHAPTERS = {
	Physics: [
		"Rotational Dynamics",
		"Kinetic Theory",
		"Wave Optics",
		"Error Analysis",
		"Vectors",
	],
	Chemistry: [
		"Electrochemistry",
		"Transitions and Inner Transitions",
		"Halogen Derivatives",
		"Alcohol, Phenols & Ethers",
		"Amines",
	],
	Maths: [
		"Trigonometric Functions",
		"Vectors",
		"Lines and Planes",
		"Differentiation",
		"Application of Derivatives",
		"Differential Equations",
		"Probability Distribution",
	],
};

const TASK_TYPES = ["Lecture", "Revision", "PYQs"];
const DIFF_CFG = {
	Easy: { mult: 1.0, col: C.green },
	Medium: { mult: 1.25, col: C.gold },
	Hard: { mult: 1.5, col: C.red },
};
const DIFFS = ["Easy", "Medium", "Hard"];
const TYPE_COL = { Lecture: C.purple, Revision: C.cyan, PYQs: C.gold };
const POMO_MINS = 30;
const STORAGE_KEY = "studyforge-v4";

// ── Achievements ──────────────────────────────────────────────────────────
const ACHIEVEMENTS = [
	{
		id: "first",
		icon: "⚔️",
		name: "First Blood",
		desc: "Complete your first task",
		check: (s) => s.tasks.some((t) => t.done),
	},
	{
		id: "streak3",
		icon: "🔥",
		name: "On Fire",
		desc: "3-day streak",
		check: (s) => s.streak.count >= 3,
	},
	{
		id: "streak7",
		icon: "🌟",
		name: "Week Warrior",
		desc: "7-day streak",
		check: (s) => s.streak.count >= 7,
	},
	{
		id: "xp500",
		icon: "💫",
		name: "XP Hunter",
		desc: "500 total XP",
		check: (s) => s.xp >= 500,
	},
	{
		id: "xp1000",
		icon: "💯",
		name: "Centurion",
		desc: "1000 total XP",
		check: (s) => s.xp >= 1000,
	},
	{
		id: "lv5",
		icon: "🏆",
		name: "Veteran",
		desc: "Reach Level 5",
		check: (s) => Math.floor(s.xp / 100) + 1 >= 5,
	},
	{
		id: "lv10",
		icon: "👑",
		name: "Legend",
		desc: "Reach Level 10",
		check: (s) => Math.floor(s.xp / 100) + 1 >= 10,
	},
	{
		id: "phy500",
		icon: "⚡",
		name: "Physicist",
		desc: "500 XP from Physics",
		check: (s) => (s.subjectXP.Physics || 0) >= 500,
	},
	{
		id: "chem500",
		icon: "🧪",
		name: "Chemist",
		desc: "500 XP from Chemistry",
		check: (s) => (s.subjectXP.Chemistry || 0) >= 500,
	},
	{
		id: "math500",
		icon: "📐",
		name: "Mathematician",
		desc: "500 XP from Maths",
		check: (s) => (s.subjectXP.Maths || 0) >= 500,
	},
	{
		id: "boss1",
		icon: "👹",
		name: "Boss Slayer",
		desc: "Defeat your first boss",
		check: (s) => s.boss?.defeated === true,
	},
	{
		id: "pyqace",
		icon: "📜",
		name: "PYQ Ace",
		desc: "Score 80%+ on a PYQ set",
		check: (s) =>
			s.tasks.some(
				(t) =>
					t.pyqScore != null &&
					t.pyqTotal > 0 &&
					t.pyqScore / t.pyqTotal >= 0.8,
			),
	},
	{
		id: "hard5",
		icon: "💀",
		name: "Masochist",
		desc: "Complete 5 Hard tasks",
		check: (s) =>
			s.tasks.filter((t) => t.done && t.difficulty === "Hard").length >= 5,
	},
	{
		id: "pomo3",
		icon: "🍅",
		name: "Focused",
		desc: "Complete 3 Pomodoro sessions",
		check: (s) => (s.pomoSessions || 0) >= 3,
	},
	{
		id: "mathking",
		icon: "🔢",
		name: "Math King",
		desc: "1000 XP from Maths",
		check: (s) => (s.subjectXP.Maths || 0) >= 1000,
	},
];

// ── Default state ─────────────────────────────────────────────────────────
const mkTask = (chapter, subject, type = "Lecture", difficulty = "Medium") => ({
	id: Date.now() + Math.random(),
	chapter,
	subject,
	type,
	difficulty,
	duration: POMO_MINS,
	done: false,
	notes: "",
	pyqScore: null,
	pyqTotal: null,
});

const DEFAULT_TASKS = [
	mkTask("Rotational Dynamics", "Physics", "Lecture", "Medium"),
	mkTask("Electrochemistry", "Chemistry", "Revision", "Hard"),
	mkTask("Differentiation", "Maths", "PYQs", "Easy"),
];
const DEFAULT_WEEKLY = SUBJECTS.length && [
	{ day: "Mon", h: 0 },
	{ day: "Tue", h: 0 },
	{ day: "Wed", h: 0 },
	{ day: "Thu", h: 0 },
	{ day: "Fri", h: 0 },
	{ day: "Sat", h: 0 },
	{ day: "Sun", h: 0 },
];
const DEFAULT_STREAK = { count: 0, lastDate: null };
const DEFAULT_SXPOBJ = { Physics: 0, Chemistry: 0, Maths: 0 };
const DEFAULT_BOSS = {
	name: "",
	totalHP: 50,
	currentHP: 50,
	defeated: false,
	active: false,
};
const DEFAULT_POMO = {
	taskId: null,
	taskSubject: "Physics",
	taskDifficulty: "Medium",
	timeLeft: POMO_MINS * 60,
	phase: "work",
	running: false,
	sessions: 0,
	pendingXP: null,
	pendingSubject: null,
};

const SCHEDULE = [
	{
		day: "MON",
		subject: "Physics",
		topics: ["Rotational Dynamics", "Kinetic Theory"],
		time: "4h",
	},
	{
		day: "TUE",
		subject: "Chemistry",
		topics: ["Electrochemistry", "Transitions"],
		time: "4h",
	},
	{
		day: "WED",
		subject: "Maths",
		topics: ["Differentiation", "Application of Derivatives"],
		time: "4h",
	},
	{
		day: "THU",
		subject: "Phy+Chem",
		topics: ["Wave Optics", "Halogen Derivatives"],
		time: "4h",
	},
	{
		day: "FRI",
		subject: "Maths",
		topics: ["Differential Equations", "Probability"],
		time: "4h",
	},
	{
		day: "SAT",
		subject: "Mock/PYQs",
		topics: ["Full PCM PYQ Paper", "Error Analysis"],
		time: "5h",
	},
	{
		day: "SUN",
		subject: "Revision",
		topics: ["All-Subject Weak Topics", "Formula Revision"],
		time: "3h",
	},
];

const todayIdx = (new Date().getDay() + 6) % 7;
const EXAM_DATE = new Date("2026-04-01T00:00:00");

// ── Helpers ───────────────────────────────────────────────────────────────
const neonText = (c) => ({
	color: c,
	textShadow: `0 0 8px ${c},0 0 24px ${c}80`,
});
const neonBorder = (c) => ({
	borderColor: c,
	boxShadow: `0 0 10px ${c}40,inset 0 0 6px ${c}10`,
});
const cardS = (b = C.border) => ({
	background: C.card,
	border: `1px solid ${b}`,
	borderRadius: 12,
	padding: "16px 18px",
});
const fmt = (m) =>
	m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m}m`;
const fmtTime = (s) =>
	`${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
const makeConf = (n = 65) =>
	Array.from({ length: n }, (_, i) => ({
		id: i,
		color: CONF_PAL[i % 6],
		x: 5 + Math.random() * 90,
		dur: (0.9 + Math.random() * 1.1).toFixed(2),
		delay: (Math.random() * 0.5).toFixed(2),
		size: Math.round(5 + Math.random() * 9),
		circle: Math.random() > 0.4,
	}));
const todayStr = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const yestStr = () => {
	const d = new Date(Date.now() - 86400000);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const getCD = () => {
	const diff = EXAM_DATE - new Date();
	if (diff <= 0) return { days: 0, hours: 0, urgent: true };
	return {
		days: Math.floor(diff / 86400000),
		hours: Math.floor((diff % 86400000) / 3600000),
		urgent: Math.floor(diff / 86400000) < 30,
	};
};

const calcXP = (mins, subject, difficulty) =>
	Math.round(
		(mins / 60) *
			(XP_PER_HR[subject] || 100) *
			(DIFF_CFG[difficulty]?.mult || 1),
	);

// ── PDF Export ────────────────────────────────────────────────────────────
const exportPDF = (tasks, weekly, xp, streak) => {
	const done = tasks.filter((t) => t.done),
		totalH = weekly.reduce((a, d) => a + d.h, 0).toFixed(1);
	const win = window.open("", "_blank");
	if (!win) return;
	win.document
		.write(`<!DOCTYPE html><html><head><title>Study Forge Report</title>
<style>body{font-family:sans-serif;max-width:720px;margin:40px auto;color:#1e293b}h1{color:#7c3aed}h2{color:#0284c7;border-bottom:1px solid #e2e8f0;padding-bottom:6px}table{width:100%;border-collapse:collapse;margin:12px 0}th{background:#f1f5f9;padding:8px;text-align:left;font-size:12px}td{padding:8px;border-bottom:1px solid #f1f5f9;font-size:13px}</style>
</head><body><h1>⚡ MHT-CET PCM Study Forge — Report</h1>
<p>${new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
<h2>Stats</h2><table><tr><th>Metric</th><th>Value</th></tr>
<tr><td>Total XP</td><td>${xp}</td></tr><tr><td>Level</td><td>${Math.floor(xp / 100) + 1}</td></tr>
<tr><td>Streak</td><td>${streak.count} day(s)</td></tr><tr><td>Weekly Hours</td><td>${totalH}h</td></tr>
<tr><td>Tasks Completed</td><td>${done.length}/${tasks.length}</td></tr></table>
<h2>Completed Tasks</h2><table><tr><th>Chapter</th><th>Subject</th><th>Type</th><th>Difficulty</th><th>Duration</th><th>XP</th><th>PYQ</th></tr>
${done.map((t) => `<tr><td>${t.chapter}</td><td>${t.subject}</td><td>${t.type}</td><td>${t.difficulty}</td><td>${t.duration}m</td><td>+${calcXP(t.duration, t.subject, t.difficulty)}</td><td>${t.pyqScore != null ? `${t.pyqScore}/${t.pyqTotal} (${Math.round((t.pyqScore / t.pyqTotal) * 100)}%)` : "—"}</td></tr>`).join("")}
</table><h2>Weekly Hours</h2><table><tr>${weekly.map((d) => `<th>${d.day}</th>`).join("")}</tr><tr>${weekly.map((d) => `<td>${d.h}h</td>`).join("")}</tr></table>
</body></html>`);
	win.document.close();
	setTimeout(() => win.print(), 400);
};

// ── App component ─────────────────────────────────────────────────────────
function App() {
	// Persisted
	const [tasks, setTasks] = useState(DEFAULT_TASKS);
	const [xp, setXP] = useState(0);
	const [dailyMins, setDaily] = useState(0);
	const [weekly, setWeekly] = useState(DEFAULT_WEEKLY);
	const [streak, setStreak] = useState(DEFAULT_STREAK);
	const [subjectXP, setSubjectXP] = useState(DEFAULT_SXPOBJ);
	const [unlocked, setUnlocked] = useState([]);
	const [lastActive, setLastActive] = useState(null);
	const [boss, setBoss] = useState(DEFAULT_BOSS);
	const [pomoSessions, setPomoSessions] = useState(0);

	// UI-only
	const initAdd = () =>
		Object.fromEntries(
			SUBJECTS.map((s) => [
				s,
				{ chapter: CHAPTERS[s][0], type: "Lecture", difficulty: "Medium" },
			]),
		);
	const [addState, setAddState] = useState(initAdd);
	const [editId, setEditId] = useState(null);
	const [editTxt, setEditTxt] = useState("");
	const [expandNotes, setExpandNotes] = useState(new Set());
	const [pyqModal, setPyqModal] = useState(null);
	const [pyqScore, setPyqScore] = useState("");
	const [pyqTotal, setPyqTotal] = useState("50");
	const [filterSubj, setFilterSubj] = useState("All");
	const [showDone, setShowDone] = useState(false);
	const [tab, setTab] = useState("dash");
	const [conf, setConf] = useState([]);
	const [xpPop, setXpPop] = useState("");
	const [sound, setSound] = useState(false);
	const [showReset, setShowReset] = useState(false);
	const [countdown, setCountdown] = useState(getCD);
	const [pomo, setPomo] = useState(DEFAULT_POMO);
	const [levelUpAnim, setLevelUpAnim] = useState(null);
	const [newAchiev, setNewAchiev] = useState(null);
	const [bossAtk, setBossAtk] = useState("");
	const [bossForm, setBossForm] = useState({
		name: "Physics Mock #1",
		hp: "50",
	});
	const [dragId, setDragId] = useState(null);
	const [dragOverId, setDragOverId] = useState(null);
	const [isLoaded, setIsLoaded] = useState(false);

	const prevLevelRef = useRef(1);

	// Effects (same as original)
	useEffect(() => {
		const load = async () => {
			try {
				const r = await window.storage.get(STORAGE_KEY);
				if (r?.value) {
					const s = JSON.parse(r.value);
					if (s.tasks != null) setTasks(s.tasks);
					if (s.xp != null) {
						setXP(s.xp);
						prevLevelRef.current = Math.floor(s.xp / 100) + 1;
					}
					if (s.weekly != null) setWeekly(s.weekly);
					if (s.streak != null) setStreak(s.streak);
					if (s.subjectXP != null)
						setSubjectXP({ ...DEFAULT_SXPOBJ, ...s.subjectXP });
					if (s.unlocked != null) setUnlocked(s.unlocked);
					if (s.boss != null) setBoss({ ...DEFAULT_BOSS, ...s.boss });
					if (s.pomoSessions != null) setPomoSessions(s.pomoSessions);
					const la = s.lastActive || null;
					setLastActive(la);
					if (la && la < todayStr()) setDaily(0);
					else if (s.dailyMins != null) setDaily(s.dailyMins);
				}
			} catch (_) {
			} finally {
				setIsLoaded(true);
			}
		};
		load();
	}, []);

	useEffect(() => {
		if (!isLoaded) return;
		const save = async () => {
			try {
				await window.storage.set(
					STORAGE_KEY,
					JSON.stringify({
						xp,
						tasks,
						dailyMins,
						weekly,
						streak,
						subjectXP,
						unlocked,
						lastActive,
						boss,
						pomoSessions,
					}),
				);
			} catch (_) {}
		};
		save();
	}, [
		isLoaded,
		xp,
		tasks,
		dailyMins,
		weekly,
		streak,
		subjectXP,
		unlocked,
		lastActive,
		boss,
		pomoSessions,
	]);

	useEffect(() => {
		const id = setInterval(() => setCountdown(getCD()), 60000);
		return () => clearInterval(id);
	}, []);

	useEffect(() => {
		if (!pomo.running) return;
		const { taskSubject, taskDifficulty } = pomo;
		const id = setInterval(() => {
			setPomo((p) => {
				if (p.timeLeft <= 1) {
					if (p.phase === "work") {
						const gained = calcXP(POMO_MINS, taskSubject, taskDifficulty);
						return {
							...p,
							phase: "break",
							timeLeft: 5 * 60,
							running: false,
							sessions: p.sessions + 1,
							pendingXP: gained,
							pendingSubject: taskSubject,
						};
					}
					return {
						...p,
						phase: "work",
						timeLeft: POMO_MINS * 60,
						running: false,
					};
				}
				return { ...p, timeLeft: p.timeLeft - 1 };
			});
		}, 1000);
		return () => clearInterval(id);
	}, [pomo.running]);

	useEffect(() => {
		if (!pomo.pendingXP) return;
		const { pendingXP, pendingSubject } = pomo;
		setXP((p) => p + pendingXP);
		setDaily((p) => p + POMO_MINS);
		setWeekly((p) =>
			p.map((d, i) =>
				i === todayIdx ? { ...d, h: +(d.h + POMO_MINS / 60).toFixed(1) } : d,
			),
		);
		setLastActive(todayStr());
		setSubjectXP((p) => ({
			...p,
			[pendingSubject]: (p[pendingSubject] || 0) + pendingXP,
		}));
		setPomoSessions((p) => p + 1);
		setStreak((prev) => {
			const t = todayStr();
			if (prev.lastDate === t) return prev;
			if (prev.lastDate === yestStr())
				return { count: prev.count + 1, lastDate: t };
			return { count: 1, lastDate: t };
		});
		setConf(makeConf());
		setXpPop(`+${pendingXP} XP 🍅`);
		setSound(true);
		setTimeout(() => {
			setConf([]);
			setXpPop("");
			setSound(false);
		}, 2600);
		setPomo((p) => ({ ...p, pendingXP: null, pendingSubject: null }));
	}, [pomo.pendingXP]);

	useEffect(() => {
		if (!isLoaded) return;
		const lvl = Math.floor(xp / 100) + 1;
		if (prevLevelRef.current > 0 && lvl > prevLevelRef.current) {
			setLevelUpAnim(lvl);
			setTimeout(() => setLevelUpAnim(null), 3200);
		}
		prevLevelRef.current = lvl;
	}, [xp]);

	useEffect(() => {
		if (!isLoaded) return;
		const state = { tasks, xp, streak, subjectXP, boss, pomoSessions };
		const newOnes = ACHIEVEMENTS.filter(
			(a) => !unlocked.includes(a.id) && a.check(state),
		);
		if (newOnes.length > 0) {
			setUnlocked((p) => [...p, ...newOnes.map((a) => a.id)]);
			setNewAchiev(newOnes[0]);
			setTimeout(() => setNewAchiev(null), 3500);
		}
	}, [xp, tasks, streak, subjectXP, boss, pomoSessions]);

	// Derived
	const level = Math.floor(xp / 100) + 1;
	const xpInLvl = xp % 100;
	const doneCnt = tasks.filter((t) => t.done).length;
	const completion = tasks.length
		? Math.round((doneCnt / tasks.length) * 100)
		: 0;
	const visibleTasks = tasks
		.filter((t) => filterSubj === "All" || t.subject === filterSubj)
		.filter((t) => (showDone ? true : !t.done));
	const totalSubjXP = Object.values(subjectXP).reduce((a, b) => a + b, 0) || 1;
	const donutData = SUBJECTS.filter((s) => (subjectXP[s] || 0) > 0).map(
		(s) => ({
			name: s,
			value: subjectXP[s],
			fill: SUBJ_COL[s],
			pct: Math.round((subjectXP[s] / totalSubjXP) * 100),
		}),
	);

	// Task actions
	const addTask = (subject) => {
		const { chapter, type, difficulty } = addState[subject];
		const t = mkTask(chapter, subject, type, difficulty);
		t.difficulty = difficulty;
		setTasks((p) => [...p, t]);
	};
	const setAdd = (subj, key, val) =>
		setAddState((p) => ({ ...p, [subj]: { ...p[subj], [key]: val } }));

	const celebrate = (gained) => {
		setConf(makeConf());
		setXpPop(`+${gained} XP`);
		setSound(true);
		setTimeout(() => {
			setConf([]);
			setXpPop("");
			setSound(false);
		}, 2600);
	};

	const completeTask = (id) => {
		const t = tasks.find((x) => x.id === id);
		if (!t || t.done) return;
		const gained = calcXP(t.duration, t.subject, t.difficulty);
		setTasks((p) => p.map((x) => (x.id === id ? { ...x, done: true } : x)));
		setXP((p) => p + gained);
		setDaily((p) => p + t.duration);
		setWeekly((p) =>
			p.map((d, i) =>
				i === todayIdx ? { ...d, h: +(d.h + t.duration / 60).toFixed(1) } : d,
			),
		);
		setSubjectXP((p) => ({ ...p, [t.subject]: (p[t.subject] || 0) + gained }));
		setLastActive(todayStr());
		setStreak((prev) => {
			const today = todayStr();
			if (prev.lastDate === today) return prev;
			if (prev.lastDate === yestStr())
				return { count: prev.count + 1, lastDate: today };
			return { count: 1, lastDate: today };
		});
		if (t.type === "PYQs") {
			setPyqModal(id);
			setPyqScore("");
			setPyqTotal("50");
		}
		celebrate(gained);
	};

	const submitPYQ = () => {
		const sc = parseInt(pyqScore),
			tot = parseInt(pyqTotal);
		if (!isNaN(sc) && !isNaN(tot) && tot > 0)
			setTasks((p) =>
				p.map((t) =>
					t.id === pyqModal ? { ...t, pyqScore: sc, pyqTotal: tot } : t,
				),
			);
		setPyqModal(null);
	};

	const deleteTask = (id) => setTasks((p) => p.filter((x) => x.id !== id));
	const commitEdit = (id) => {
		setTasks((p) =>
			p.map((x) => (x.id === id ? { ...x, chapter: editTxt } : x)),
		);
		setEditId(null);
	};
	const toggleNotes = (id) =>
		setExpandNotes((p) => {
			const n = new Set(p);
			n.has(id) ? n.delete(id) : n.add(id);
			return n;
		});
	const saveNotes = (id, val) =>
		setTasks((p) => p.map((t) => (t.id === id ? { ...t, notes: val } : t)));
	const startPomo = (t) =>
		setPomo({
			...DEFAULT_POMO,
			taskId: t.id,
			taskSubject: t.subject,
			taskDifficulty: t.difficulty,
			running: true,
		});
	const onDragStart = (e, id) => {
		setDragId(id);
		e.dataTransfer.effectAllowed = "move";
	};
	const onDragOver = (e, id) => {
		e.preventDefault();
		setDragOverId(id);
	};
	const onDrop = (e, tid) => {
		e.preventDefault();
		if (dragId !== tid)
			setTasks((prev) => {
				const a = [...prev],
					fi = a.findIndex((t) => t.id === dragId),
					ti = a.findIndex((t) => t.id === tid);
				const [rm] = a.splice(fi, 1);
				a.splice(ti, 0, rm);
				return a;
			});
		setDragId(null);
		setDragOverId(null);
	};

	const createBoss = () => {
		const hp = parseInt(bossForm.hp);
		if (!bossForm.name.trim() || isNaN(hp) || hp <= 0) return;
		setBoss({
			name: bossForm.name.trim(),
			totalHP: hp,
			currentHP: hp,
			defeated: false,
			active: true,
		});
	};
	const attackBoss = () => {
		const dmg = parseInt(bossAtk);
		if (isNaN(dmg) || dmg <= 0) return;
		setBoss((p) => {
			const hp = Math.max(0, p.currentHP - dmg);
			return { ...p, currentHP: hp, defeated: hp === 0 };
		});
		setBossAtk("");
	};

	const handleReset = async () => {
		try {
			await window.storage.delete(STORAGE_KEY);
		} catch (_) {}
		setTasks(DEFAULT_TASKS);
		setXP(0);
		setDaily(0);
		setWeekly(DEFAULT_WEEKLY);
		setStreak(DEFAULT_STREAK);
		setSubjectXP(DEFAULT_SXPOBJ);
		setUnlocked([]);
		setLastActive(null);
		setBoss(DEFAULT_BOSS);
		setPomoSessions(0);
		prevLevelRef.current = 1;
		setShowReset(false);
	};

	// Loading
	if (!isLoaded)
		return (
			<div
				style={{
					minHeight: "100vh",
					background: C.bg,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					flexDirection: "column",
					gap: 16,
				}}
			>
				<div style={{ fontSize: 36, animation: "pulse 1s infinite" }}>⚡</div>
				<div style={{ color: C.cyan, fontSize: 13, letterSpacing: 4 }}>
					LOADING…
				</div>
				<style>{`@keyframes pulse{0%,100%{opacity:.4}50%{opacity:1}}`}</style>
			</div>
		);

	const selStyle = (accent = C.cyan) => ({
		width: "100%",
		padding: "7px 10px",
		borderRadius: 8,
		border: `1px solid ${C.border}`,
		background: "#080816",
		color: C.text,
		fontSize: 12,
		cursor: "pointer",
		outline: "none",
		boxSizing: "border-box",
	});

	return (
		<div
			style={{
				minHeight: "100vh",
				background: C.bg,
				color: C.text,
				fontFamily: "'Segoe UI',system-ui,sans-serif",
				position: "relative",
				overflowX: "hidden",
			}}
		>
			<style>{`
                @keyframes fall        {0%{transform:translateY(-10px) rotate(0deg);opacity:1}100%{transform:translateY(105vh) rotate(720deg);opacity:0}}
                @keyframes popUp       {0%{transform:translate(-50%,-50%) scale(.5);opacity:0}20%{opacity:1;transform:translate(-50%,-60%) scale(1.2)}80%{opacity:1}100%{transform:translate(-50%,-120%) scale(1);opacity:0}}
                @keyframes eqBar       {0%,100%{transform:scaleY(0.15)}50%{transform:scaleY(1)}}
                @keyframes pulse       {0%,100%{opacity:.6}50%{opacity:1}}
                @keyframes fadeIn      {from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}
                @keyframes urgentPulse {0%,100%{box-shadow:0 0 8px #ef444444,inset 0 0 6px #ef444411;border-color:#ef444466}50%{box-shadow:0 0 22px #ef4444cc,inset 0 0 14px #ef444433;border-color:#ef4444dd}}
                @keyframes streakGlow  {0%,100%{box-shadow:0 0 8px #f59e0b55}50%{box-shadow:0 0 20px #f97316aa}}
                @keyframes levelUp     {0%{transform:translate(-50%,-50%) scale(0);opacity:0}20%{transform:translate(-50%,-50%) scale(1.2);opacity:1}75%{opacity:1}100%{transform:translate(-50%,-50%) scale(1.05);opacity:0}}
                @keyframes achievPop   {0%{transform:translateX(120%);opacity:0}10%{transform:translateX(0);opacity:1}85%{transform:translateX(0);opacity:1}100%{transform:translateX(120%);opacity:0}}
                @keyframes pomoPulse   {0%,100%{box-shadow:0 0 6px #ef444433}50%{box-shadow:0 0 18px #ef4444aa}}
                input:focus,textarea:focus,select:focus{outline:none;border-color:${C.cyan}!important;box-shadow:0 0 8px ${C.cyan}44!important;}
                ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0a0a1f}::-webkit-scrollbar-thumb{background:${C.purple}66;border-radius:4px}
                button:hover{filter:brightness(1.15);}
                .drag-over{border-color:${C.cyan}!important;box-shadow:0 0 12px ${C.cyan}55!important;}
                option{background:#0d0d1f;}
            `}</style>

			{/* Grid BG */}
			<div
				style={{
					position: "fixed",
					inset: 0,
					pointerEvents: "none",
					zIndex: 0,
					backgroundImage: `linear-gradient(${C.border}44 1px,transparent 1px),linear-gradient(90deg,${C.border}44 1px,transparent 1px)`,
					backgroundSize: "44px 44px",
				}}
			/>

			{/* Confetti */}
			{conf.length > 0 && (
				<div
					style={{
						position: "fixed",
						inset: 0,
						pointerEvents: "none",
						zIndex: 1000,
					}}
				>
					{conf.map((c) => (
						<div
							key={c.id}
							style={{
								position: "absolute",
								left: `${c.x}%`,
								top: 0,
								width: c.size,
								height: c.circle ? c.size : c.size * 0.45,
								background: c.color,
								borderRadius: c.circle ? "50%" : 2,
								animation: `fall ${c.dur}s ${c.delay}s ease-in forwards`,
								boxShadow: `0 0 6px ${c.color}`,
							}}
						/>
					))}
					{xpPop && (
						<div
							style={{
								position: "fixed",
								top: "45%",
								left: "50%",
								fontSize: 50,
								fontWeight: 900,
								zIndex: 1001,
								animation: "popUp 2.4s ease-out forwards",
								whiteSpace: "nowrap",
								...neonText(C.gold),
							}}
						>
							{xpPop} 🎉
						</div>
					)}
				</div>
			)}

			{/* Level-up overlay */}
			{levelUpAnim && (
				<div
					style={{
						position: "fixed",
						inset: 0,
						zIndex: 3000,
						background: "#000000cc",
						pointerEvents: "none",
					}}
				>
					<div
						style={{
							position: "absolute",
							left: "50%",
							top: "50%",
							animation: "levelUp 3.2s ease-out forwards",
							textAlign: "center",
						}}
					>
						<div
							style={{
								fontSize: 14,
								letterSpacing: 8,
								color: C.cyan,
								marginBottom: 8,
							}}
						>
							LEVEL UP!
						</div>
						<div
							style={{
								fontSize: 110,
								fontWeight: 900,
								lineHeight: 1,
								...neonText(C.gold),
							}}
						>
							{levelUpAnim}
						</div>
						<div
							style={{
								fontSize: 13,
								letterSpacing: 5,
								color: C.purple,
								marginTop: 8,
							}}
						>
							YOU HAVE ASCENDED
						</div>
					</div>
				</div>
			)}

			{/* Achievement toast */}
			{newAchiev && (
				<div
					style={{
						position: "fixed",
						top: 20,
						right: 20,
						zIndex: 2500,
						animation: "achievPop 3.5s ease-in-out forwards",
						...cardS(C.gold),
						...neonBorder(C.gold),
						maxWidth: 260,
						padding: "12px 16px",
					}}
				>
					<div
						style={{
							fontSize: 9,
							letterSpacing: 3,
							color: C.gold,
							marginBottom: 4,
						}}
					>
						🏆 ACHIEVEMENT UNLOCKED
					</div>
					<div style={{ fontSize: 22, marginBottom: 3 }}>
						{newAchiev.icon}{" "}
						<span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>
							{newAchiev.name}
						</span>
					</div>
					<div style={{ fontSize: 11, color: C.muted }}>{newAchiev.desc}</div>
				</div>
			)}

			{/* PYQ Modal */}
			{pyqModal && (
				<div
					style={{
						position: "fixed",
						inset: 0,
						zIndex: 2000,
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						background: "#000000bb",
						backdropFilter: "blur(4px)",
					}}
				>
					<div
						style={{
							...cardS(),
							...neonBorder(C.gold),
							maxWidth: 320,
							width: "90%",
							animation: "fadeIn .2s ease-out",
						}}
					>
						<div
							style={{
								fontSize: 14,
								fontWeight: 700,
								color: C.gold,
								marginBottom: 12,
							}}
						>
							📜 Log Your PYQ Score
						</div>
						<div
							style={{
								display: "flex",
								gap: 8,
								alignItems: "center",
								marginBottom: 10,
							}}
						>
							<input
								type="number"
								value={pyqScore}
								onChange={(e) => setPyqScore(e.target.value)}
								placeholder="Score"
								style={{
									width: 80,
									padding: "7px 10px",
									borderRadius: 8,
									border: `1px solid ${C.border}`,
									background: "#080816",
									color: C.text,
									fontSize: 15,
								}}
							/>
							<span style={{ color: C.muted, fontSize: 20 }}>/</span>
							<input
								type="number"
								value={pyqTotal}
								onChange={(e) => setPyqTotal(e.target.value)}
								placeholder="Total"
								style={{
									width: 80,
									padding: "7px 10px",
									borderRadius: 8,
									border: `1px solid ${C.border}`,
									background: "#080816",
									color: C.text,
									fontSize: 15,
								}}
							/>
						</div>
						{pyqScore && pyqTotal && +pyqTotal > 0 && (
							<div style={{ fontSize: 12, color: C.cyan, marginBottom: 12 }}>
								Accuracy: {Math.round((+pyqScore / +pyqTotal) * 100)}%
								{+pyqScore / +pyqTotal >= 0.8 && (
									<span style={{ color: C.green }}> 🌟 Excellent!</span>
								)}
							</div>
						)}
						<div style={{ display: "flex", gap: 8 }}>
							<button
								onClick={() => setPyqModal(null)}
								style={{
									flex: 1,
									padding: "8px",
									borderRadius: 8,
									border: `1px solid ${C.border}`,
									background: "transparent",
									color: C.muted,
									cursor: "pointer",
									fontSize: 12,
									fontWeight: 700,
								}}
							>
								Skip
							</button>
							<button
								onClick={submitPYQ}
								style={{
									flex: 1,
									padding: "8px",
									borderRadius: 8,
									border: `1px solid ${C.gold}`,
									background: `${C.gold}22`,
									color: C.gold,
									cursor: "pointer",
									fontSize: 12,
									fontWeight: 700,
								}}
							>
								Save
							</button>
						</div>
					</div>
				</div>
			)}

			{/* Reset Modal */}
			{showReset && (
				<div
					style={{
						position: "fixed",
						inset: 0,
						zIndex: 2000,
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						background: "#000000bb",
						backdropFilter: "blur(4px)",
					}}
				>
					<div
						style={{
							...cardS(),
							...neonBorder(C.red),
							maxWidth: 360,
							width: "90%",
							animation: "fadeIn .2s ease-out",
						}}
					>
						<div style={{ fontSize: 22, marginBottom: 8 }}>
							⚠️ <span style={neonText(C.red)}>Reset All Progress?</span>
						</div>
						<p
							style={{
								color: C.muted,
								fontSize: 13,
								lineHeight: 1.6,
								margin: "0 0 18px",
							}}
						>
							Permanently deletes all XP, tasks, streak, achievements, and boss
							data.
						</p>
						<div style={{ display: "flex", gap: 10 }}>
							<button
								onClick={() => setShowReset(false)}
								style={{
									flex: 1,
									padding: "9px",
									borderRadius: 8,
									border: `1px solid ${C.border}`,
									background: "transparent",
									color: C.text,
									cursor: "pointer",
									fontSize: 13,
									fontWeight: 700,
								}}
							>
								Cancel
							</button>
							<button
								onClick={handleReset}
								style={{
									flex: 1,
									padding: "9px",
									borderRadius: 8,
									border: `1px solid ${C.red}`,
									background: `${C.red}22`,
									color: C.red,
									cursor: "pointer",
									fontSize: 13,
									fontWeight: 700,
								}}
							>
								🗑 Yes, Reset
							</button>
						</div>
					</div>
				</div>
			)}

			<div
				style={{
					position: "relative",
					zIndex: 1,
					maxWidth: 1280,
					margin: "0 auto",
					padding: "14px 16px",
				}}
			>
				{/* HEADER */}
				<div
					style={{
						...cardS(C.purple),
						marginBottom: 14,
						...neonBorder(C.purple),
					}}
				>
					<div
						style={{
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							flexWrap: "wrap",
							gap: 12,
						}}
					>
						<div>
							<div
								style={{
									fontSize: 9,
									letterSpacing: 5,
									color: C.cyan,
									marginBottom: 2,
								}}
							>
								MHT-CET 2025 · PCM STUDY TRACKER
							</div>
							<h1
								style={{
									margin: 0,
									fontSize: 26,
									fontWeight: 900,
									letterSpacing: 1,
									...neonText(C.purple),
								}}
							>
								⚡ STUDY FORGE
							</h1>
							<div style={{ display: "flex", gap: 10, marginTop: 4 }}>
								{SUBJECTS.map((s) => (
									<span
										key={s}
										style={{
											fontSize: 9,
											fontWeight: 700,
											letterSpacing: 1,
											color: SUBJ_COL[s],
										}}
									>
										{s}: {XP_PER_HR[s]} XP/hr
									</span>
								))}
							</div>
						</div>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: 10,
								flexWrap: "wrap",
							}}
						>
							{/* Countdown */}
							<div
								style={{
									padding: "8px 14px",
									borderRadius: 10,
									textAlign: "center",
									background: countdown.urgent ? `${C.red}18` : `${C.cyan}11`,
									border: `1px solid ${countdown.urgent ? C.red : C.cyan}55`,
									animation: countdown.urgent
										? "urgentPulse 1.4s ease-in-out infinite"
										: "none",
									minWidth: 130,
								}}
							>
								<div
									style={{
										fontSize: 8,
										letterSpacing: 4,
										color: countdown.urgent ? C.red : C.cyan,
										marginBottom: 4,
									}}
								>
									{countdown.urgent ? "🚨 EXAM INCOMING" : "📅 MHT-CET 2025"}
								</div>
								<div
									style={{
										fontSize: 20,
										fontWeight: 900,
										lineHeight: 1,
										...(countdown.urgent ? neonText(C.red) : neonText(C.cyan)),
									}}
								>
									{countdown.days}d : {String(countdown.hours).padStart(2, "0")}
									h
								</div>
								<div
									style={{
										fontSize: 9,
										color: countdown.urgent ? `${C.red}99` : C.muted,
										marginTop: 3,
									}}
								>
									{countdown.urgent ? "STAY FOCUSED!" : "Apr 1, 2026"}
								</div>
							</div>
							{/* Streak */}
							<div
								style={{
									padding: "8px 12px",
									borderRadius: 10,
									textAlign: "center",
									background:
										streak.count > 0 ? `${C.orange}18` : `${C.border}22`,
									border: `1px solid ${streak.count > 0 ? C.orange : C.border}`,
									animation:
										streak.count > 0
											? "streakGlow 1.8s ease-in-out infinite"
											: "none",
									minWidth: 80,
								}}
							>
								<div
									style={{
										fontSize: 8,
										letterSpacing: 4,
										color: streak.count > 0 ? C.orange : C.muted,
										marginBottom: 3,
									}}
								>
									STREAK
								</div>
								<div
									style={{
										fontSize: 20,
										fontWeight: 900,
										lineHeight: 1,
										...(streak.count > 0
											? neonText(C.orange)
											: { color: C.muted }),
									}}
								>
									🔥 {streak.count}
								</div>
								<div style={{ fontSize: 9, color: C.muted, marginTop: 3 }}>
									day{streak.count !== 1 ? "s" : ""}
								</div>
							</div>
							{/* Level */}
							<div
								style={{
									padding: "8px 16px",
									borderRadius: 10,
									textAlign: "center",
									background: `linear-gradient(135deg,${C.purple}33,${C.cyan}22)`,
									border: `1px solid ${C.purple}`,
									boxShadow: `0 0 16px ${C.purple}44`,
								}}
							>
								<div style={{ fontSize: 8, letterSpacing: 4, color: C.cyan }}>
									LEVEL
								</div>
								<div
									style={{
										fontSize: 34,
										fontWeight: 900,
										lineHeight: 1,
										...neonText(C.gold),
									}}
								>
									{level}
								</div>
							</div>
							{/* XP Bar */}
							<div style={{ minWidth: 190 }}>
								<div
									style={{
										display: "flex",
										justifyContent: "space-between",
										marginBottom: 5,
										fontSize: 11,
									}}
								>
									<span style={{ color: C.muted }}>XP to next</span>
									<span style={{ color: C.gold }}>{xpInLvl}/100</span>
								</div>
								<div
									style={{
										background: "#12122a",
										borderRadius: 99,
										height: 12,
										overflow: "hidden",
										border: `1px solid ${C.purple}33`,
									}}
								>
									<div
										style={{
											height: "100%",
											width: `${xpInLvl}%`,
											background: `linear-gradient(90deg,${C.purple},${C.cyan})`,
											borderRadius: 99,
											boxShadow: `0 0 14px ${C.purple}`,
											transition: "width .7s cubic-bezier(.34,1.56,.64,1)",
										}}
									/>
								</div>
								<div
									style={{
										marginTop: 4,
										fontSize: 10,
										color: C.muted,
										textAlign: "right",
									}}
								>
									Total:{" "}
									<span style={{ color: C.purple, fontWeight: 700 }}>
										{xp} XP
									</span>
								</div>
							</div>
							{/* Daily */}
							<div style={{ textAlign: "center" }}>
								<div
									style={{
										fontSize: 8,
										letterSpacing: 4,
										color: C.cyan,
										marginBottom: 2,
									}}
								>
									TODAY
								</div>
								<div
									style={{
										fontSize: 24,
										fontWeight: 900,
										...neonText(C.green),
									}}
								>
									{fmt(dailyMins)}
								</div>
								<div style={{ fontSize: 9, color: C.muted }}>studied</div>
							</div>
							{/* Actions */}
							<div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
								<button
									onClick={() => exportPDF(tasks, weekly, xp, streak)}
									style={{
										padding: "6px 10px",
										borderRadius: 8,
										border: `1px solid ${C.cyan}55`,
										background: "transparent",
										color: `${C.cyan}88`,
										cursor: "pointer",
										fontSize: 10,
										fontWeight: 700,
									}}
								>
									📄 EXPORT
								</button>
								<button
									onClick={() => setShowReset(true)}
									style={{
										padding: "6px 10px",
										borderRadius: 8,
										border: `1px solid ${C.red}55`,
										background: "transparent",
										color: `${C.red}88`,
										cursor: "pointer",
										fontSize: 10,
										fontWeight: 700,
									}}
								>
									⟳ RESET
								</button>
							</div>
						</div>
					</div>
				</div>

				{/* TABS */}
				<div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
					{[
						["dash", "🎮 Dashboard"],
						["boss", "⚔️ Boss"],
						["achiev", "🏆 Achievements"],
						["sched", "📅 Schedule"],
					].map(([k, lbl]) => (
						<button
							key={k}
							onClick={() => setTab(k)}
							style={{
								padding: "8px 18px",
								borderRadius: 8,
								cursor: "pointer",
								fontWeight: 700,
								fontSize: 12,
								letterSpacing: 1,
								background:
									tab === k
										? `linear-gradient(135deg,${C.purple},${C.cyan}55)`
										: C.card,
								color: tab === k ? "#fff" : C.muted,
								border: `1px solid ${tab === k ? C.purple : C.border}`,
								boxShadow: tab === k ? `0 0 14px ${C.purple}55` : "none",
								transition: "all .2s",
							}}
						>
							{lbl}
						</button>
					))}
				</div>

				{/* DASHBOARD */}
				{tab === "dash" && (
					<div
						style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}
					>
						{/* LEFT: Three subject add-panels + mission board */}
						<div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
							{/* Three subject dropdowns */}
							{SUBJECTS.map((subj) => {
								const col = SUBJ_COL[subj];
								const { chapter, type, difficulty } = addState[subj];
								const preview = calcXP(POMO_MINS, subj, difficulty);
								return (
									<div
										key={subj}
										style={{
											...cardS(),
											...neonBorder(col),
											padding: "14px 16px",
										}}
									>
										<div
											style={{
												display: "flex",
												justifyContent: "space-between",
												alignItems: "center",
												marginBottom: 10,
											}}
										>
											<div
												style={{
													fontSize: 11,
													fontWeight: 900,
													letterSpacing: 3,
													...neonText(col),
												}}
											>
												{subj.toUpperCase()}
											</div>
											<div style={{ fontSize: 9, color: C.muted }}>
												{XP_PER_HR[subj]} XP/hr · 🍅 {POMO_MINS}min default
											</div>
										</div>
										<div
											style={{
												display: "grid",
												gridTemplateColumns: "1fr auto auto",
												gap: 8,
												alignItems: "end",
												marginBottom: 0,
											}}
										>
											{/* Chapter dropdown */}
											<div>
												<div
													style={{
														fontSize: 8,
														color: C.muted,
														letterSpacing: 2,
														marginBottom: 4,
													}}
												>
													CHAPTER
												</div>
												<select
													value={chapter}
													onChange={(e) =>
														setAdd(subj, "chapter", e.target.value)
													}
													style={selStyle(col)}
												>
													{CHAPTERS[subj].map((c) => (
														<option key={c} value={c}>
															{c}
														</option>
													))}
												</select>
											</div>
											{/* Type dropdown */}
											<div>
												<div
													style={{
														fontSize: 8,
														color: C.muted,
														letterSpacing: 2,
														marginBottom: 4,
													}}
												>
													TYPE
												</div>
												<select
													value={type}
													onChange={(e) => setAdd(subj, "type", e.target.value)}
													style={{ ...selStyle(col), width: 94 }}
												>
													{TASK_TYPES.map((t) => (
														<option key={t} value={t}>
															{t}
														</option>
													))}
												</select>
											</div>
											{/* Difficulty dropdown */}
											<div>
												<div
													style={{
														fontSize: 8,
														color: C.muted,
														letterSpacing: 2,
														marginBottom: 4,
													}}
												>
													DIFF.
												</div>
												<select
													value={difficulty}
													onChange={(e) =>
														setAdd(subj, "difficulty", e.target.value)
													}
													style={{
														...selStyle(col),
														width: 80,
														color: DIFF_CFG[difficulty].col,
													}}
												>
													{DIFFS.map((d) => (
														<option key={d} value={d}>
															{d}
														</option>
													))}
												</select>
											</div>
										</div>
										<div
											style={{
												display: "flex",
												justifyContent: "space-between",
												alignItems: "center",
												marginTop: 10,
											}}
										>
											<span style={{ fontSize: 10, color: C.gold }}>
												+{preview} XP on completion
											</span>
											<button
												onClick={() => addTask(subj)}
												style={{
													padding: "7px 16px",
													borderRadius: 8,
													border: "none",
													cursor: "pointer",
													fontWeight: 800,
													fontSize: 11,
													background: `linear-gradient(135deg,${col},${col}99)`,
													color: "#fff",
													boxShadow: `0 0 10px ${col}55`,
													letterSpacing: 1,
												}}
											>
												+ ADD TO BOARD
											</button>
										</div>
									</div>
								);
							})}

							{/* Mission board */}
							<div style={{ ...cardS(), ...neonBorder(C.purple), flex: 1 }}>
								<div
									style={{
										display: "flex",
										alignItems: "center",
										gap: 6,
										marginBottom: 10,
										flexWrap: "wrap",
									}}
								>
									<div
										style={{ fontSize: 9, letterSpacing: 4, color: C.purple }}
									>
										🗡 MISSIONS
									</div>
									{["All", ...SUBJECTS].map((s) => {
										const col = s === "All" ? C.purple : SUBJ_COL[s],
											active = filterSubj === s;
										return (
											<button
												key={s}
												onClick={() => setFilterSubj(s)}
												style={{
													padding: "3px 10px",
													borderRadius: 99,
													cursor: "pointer",
													fontSize: 9,
													fontWeight: 700,
													border: `1px solid ${active ? col : C.border}`,
													background: active ? `${col}22` : "transparent",
													color: active ? col : C.muted,
													transition: "all .15s",
												}}
											>
												{s}
											</button>
										);
									})}
									<button
										onClick={() => setShowDone((p) => !p)}
										style={{
											marginLeft: "auto",
											padding: "3px 10px",
											borderRadius: 99,
											cursor: "pointer",
											fontSize: 9,
											fontWeight: 700,
											border: `1px solid ${showDone ? C.green : C.border}`,
											background: showDone ? `${C.green}22` : "transparent",
											color: showDone ? C.green : C.muted,
										}}
									>
										{showDone ? "Hide" : "Show"} done ({doneCnt})
									</button>
								</div>
								<div
									style={{ display: "flex", flexDirection: "column", gap: 7 }}
								>
									{visibleTasks.length === 0 && (
										<div
											style={{
												color: C.muted,
												fontSize: 12,
												textAlign: "center",
												padding: "20px 0",
											}}
										>
											{filterSubj === "All"
												? "Add missions using the panels above."
												: "No " + filterSubj + " tasks."}
										</div>
									)}
									{visibleTasks.map((t) => (
										<div
											key={t.id}
											draggable={!t.done}
											onDragStart={(e) => onDragStart(e, t.id)}
											onDragOver={(e) => onDragOver(e, t.id)}
											onDrop={(e) => onDrop(e, t.id)}
											onDragEnd={() => {
												setDragId(null);
												setDragOverId(null);
											}}
											className={
												dragOverId === t.id && dragId !== t.id
													? "drag-over"
													: ""
											}
											style={{
												borderRadius: 8,
												background: t.done ? "#080810" : "#0c0c1e",
												border: `1px solid ${t.done ? C.border : SUBJ_COL[t.subject]}33`,
												opacity: t.done ? 0.5 : dragId === t.id ? 0.4 : 1,
												transition: "all .3s",
												cursor: t.done ? "default" : "grab",
											}}
										>
											<div
												style={{
													display: "flex",
													alignItems: "center",
													gap: 8,
													padding: "9px 12px",
												}}
											>
												{!t.done && (
													<span
														style={{
															color: C.border,
															fontSize: 12,
															userSelect: "none",
															flexShrink: 0,
														}}
													>
														⠿
													</span>
												)}
												<div
													onClick={() => completeTask(t.id)}
													style={{
														width: 20,
														height: 20,
														borderRadius: 5,
														flexShrink: 0,
														border: `2px solid ${SUBJ_COL[t.subject]}`,
														display: "flex",
														alignItems: "center",
														justifyContent: "center",
														cursor: t.done ? "default" : "pointer",
														background: t.done
															? SUBJ_COL[t.subject]
															: "transparent",
														boxShadow: t.done
															? `0 0 8px ${SUBJ_COL[t.subject]}`
															: "none",
														transition: "all .2s",
													}}
												>
													{t.done && (
														<span style={{ fontSize: 11, color: "#fff" }}>
															✓
														</span>
													)}
												</div>
												{editId === t.id ? (
													<input
														autoFocus
														value={editTxt}
														onChange={(e) => setEditTxt(e.target.value)}
														onBlur={() => commitEdit(t.id)}
														onKeyDown={(e) =>
															e.key === "Enter" && commitEdit(t.id)
														}
														style={{
															flex: 1,
															background: "transparent",
															color: C.text,
															fontSize: 13,
															border: `1px solid ${C.cyan}`,
															borderRadius: 4,
															padding: "2px 8px",
														}}
													/>
												) : (
													<div style={{ flex: 1, minWidth: 0 }}>
														<div
															style={{
																fontSize: 13,
																fontWeight: 600,
																overflow: "hidden",
																textOverflow: "ellipsis",
																whiteSpace: "nowrap",
																textDecoration: t.done
																	? "line-through"
																	: "none",
															}}
														>
															{t.chapter}
														</div>
														<div
															style={{
																display: "flex",
																gap: 5,
																marginTop: 3,
																alignItems: "center",
																flexWrap: "wrap",
															}}
														>
															<span
																style={{
																	fontSize: 9,
																	fontWeight: 700,
																	color: SUBJ_COL[t.subject],
																}}
															>
																● {t.subject}
															</span>
															<span
																style={{
																	fontSize: 9,
																	color: TYPE_COL[t.type] || C.muted,
																}}
															>
																{t.type}
															</span>
															<span
																style={{
																	fontSize: 9,
																	color: DIFF_CFG[t.difficulty]?.col,
																}}
															>
																{t.difficulty}
															</span>
															<span style={{ fontSize: 9, color: C.gold }}>
																🍅{t.duration}m · +
																{calcXP(t.duration, t.subject, t.difficulty)} XP
															</span>
															{t.done && t.pyqScore != null && (
																<span
																	style={{
																		fontSize: 9,
																		color:
																			t.pyqScore / t.pyqTotal >= 0.8
																				? C.green
																				: C.gold,
																	}}
																>
																	📜{t.pyqScore}/{t.pyqTotal}
																</span>
															)}
														</div>
													</div>
												)}
												<div style={{ display: "flex", gap: 1, flexShrink: 0 }}>
													{!t.done && (
														<>
															<button
																onClick={() =>
																	pomo.taskId === t.id && pomo.running
																		? setPomo((p) => ({ ...p, running: false }))
																		: pomo.taskId === t.id
																			? setPomo((p) => ({
																					...p,
																					running: true,
																				}))
																			: startPomo(t)
																}
																title="Pomodoro"
																style={{
																	background: "transparent",
																	border: "none",
																	cursor: "pointer",
																	padding: 4,
																	fontSize: 14,
																	color:
																		pomo.taskId === t.id
																			? pomo.running
																				? C.red
																				: C.orange
																			: C.muted,
																}}
															>
																{pomo.taskId === t.id && pomo.running
																	? "⏸"
																	: "▶"}
															</button>
															<button
																onClick={() => {
																	setEditId(t.id);
																	setEditTxt(t.chapter);
																}}
																style={{
																	background: "transparent",
																	border: "none",
																	cursor: "pointer",
																	padding: 4,
																	fontSize: 13,
																	color: C.cyan,
																}}
															>
																✏️
															</button>
															<button
																onClick={() => deleteTask(t.id)}
																style={{
																	background: "transparent",
																	border: "none",
																	cursor: "pointer",
																	padding: 4,
																	fontSize: 13,
																	color: `${C.red}aa`,
																}}
															>
																🗑
															</button>
														</>
													)}
													<button
														onClick={() => toggleNotes(t.id)}
														style={{
															background: "transparent",
															border: "none",
															cursor: "pointer",
															padding: 4,
															fontSize: 13,
															color: expandNotes.has(t.id)
																? C.cyan
																: `${C.muted}55`,
														}}
													>
														📝
													</button>
												</div>
											</div>
											{expandNotes.has(t.id) && (
												<div style={{ padding: "0 12px 10px 48px" }}>
													<textarea
														value={t.notes || ""}
														onChange={(e) => saveNotes(t.id, e.target.value)}
														placeholder="Notes, formulas, weak points…"
														style={{
															width: "100%",
															boxSizing: "border-box",
															resize: "vertical",
															minHeight: 52,
															padding: "7px 10px",
															borderRadius: 6,
															border: `1px solid ${C.purple}44`,
															background: "#08081a",
															color: C.text,
															fontSize: 11,
														}}
													/>
												</div>
											)}
										</div>
									))}
								</div>
							</div>
						</div>

						{/* RIGHT */}
						<div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
							{/* Stat cards */}
							<div
								style={{
									display: "grid",
									gridTemplateColumns: "repeat(3,1fr)",
									gap: 10,
								}}
							>
								{[
									{ label: "DONE", value: doneCnt, col: C.green },
									{ label: "TOTAL", value: tasks.length, col: C.cyan },
									{ label: "COMPLETE", value: `${completion}%`, col: C.purple },
								].map((s) => (
									<div
										key={s.label}
										style={{
											...cardS(),
											textAlign: "center",
											padding: "12px 6px",
										}}
									>
										<div
											style={{
												fontSize: 8,
												letterSpacing: 3,
												color: C.muted,
												marginBottom: 6,
											}}
										>
											{s.label}
										</div>
										<div
											style={{
												fontSize: 28,
												fontWeight: 900,
												...neonText(s.col),
											}}
										>
											{s.value}
										</div>
									</div>
								))}
							</div>

							{/* Pomodoro */}
							<div
								style={{
									...cardS(),
									border: `1px solid ${pomo.running ? C.red : pomo.taskId ? C.orange : C.border}`,
									boxShadow: pomo.running ? `0 0 18px ${C.red}44` : "none",
									animation: pomo.running
										? "pomoPulse 2s ease-in-out infinite"
										: "none",
									transition: "border .3s",
								}}
							>
								<div
									style={{
										fontSize: 9,
										letterSpacing: 4,
										color: C.red,
										marginBottom: 8,
									}}
								>
									🍅 POMODORO ({POMO_MINS} MIN)
								</div>
								{pomo.taskId ? (
									<div style={{ textAlign: "center" }}>
										<div
											style={{
												fontSize: 10,
												color: pomo.phase === "work" ? C.orange : C.cyan,
												fontWeight: 700,
												letterSpacing: 2,
												marginBottom: 5,
											}}
										>
											{pomo.phase === "work"
												? "⚡ FOCUS SESSION"
												: "☕ SHORT BREAK"}
										</div>
										<div
											style={{
												fontSize: 42,
												fontWeight: 900,
												letterSpacing: 2,
												...neonText(pomo.phase === "work" ? C.red : C.cyan),
											}}
										>
											{fmtTime(pomo.timeLeft)}
										</div>
										<div
											style={{
												fontSize: 10,
												color: C.muted,
												margin: "4px 0 10px",
											}}
										>
											{tasks.find((t) => t.id === pomo.taskId)?.chapter ||
												"Task"}{" "}
											· Session #{pomo.sessions + 1}
										</div>
										<div
											style={{
												background: "#12122a",
												borderRadius: 99,
												height: 5,
												overflow: "hidden",
												marginBottom: 12,
											}}
										>
											<div
												style={{
													height: "100%",
													borderRadius: 99,
													transition: "width 1s linear",
													background:
														pomo.phase === "work"
															? `linear-gradient(90deg,${C.red},${C.orange})`
															: `linear-gradient(90deg,${C.cyan},${C.green})`,
													width: `${100 - (pomo.timeLeft / ((pomo.phase === "work" ? POMO_MINS : 5) * 60)) * 100}%`,
												}}
											/>
										</div>
										<div
											style={{
												display: "flex",
												gap: 8,
												justifyContent: "center",
											}}
										>
											<button
												onClick={() =>
													setPomo((p) => ({ ...p, running: !p.running }))
												}
												style={{
													padding: "7px 20px",
													borderRadius: 8,
													cursor: "pointer",
													fontWeight: 800,
													fontSize: 12,
													background: pomo.running
														? `${C.red}22`
														: `linear-gradient(135deg,${C.red},${C.orange})`,
													color: pomo.running ? C.red : "#fff",
													border: `1px solid ${C.red}`,
													boxShadow: pomo.running
														? "none"
														: `0 0 12px ${C.red}55`,
												}}
											>
												{pomo.running ? "⏸ Pause" : "▶ Resume"}
											</button>
											<button
												onClick={() => setPomo(DEFAULT_POMO)}
												style={{
													padding: "7px 14px",
													borderRadius: 8,
													border: `1px solid ${C.border}`,
													background: "transparent",
													color: C.muted,
													cursor: "pointer",
													fontSize: 12,
													fontWeight: 700,
												}}
											>
												✕
											</button>
										</div>
									</div>
								) : (
									<div
										style={{
											color: C.muted,
											fontSize: 11,
											textAlign: "center",
											padding: "10px 0",
											letterSpacing: 1,
										}}
									>
										Press ▶ on any task to start a {POMO_MINS}-min focus session
									</div>
								)}
							</div>

							{/* Weekly chart */}
							<div style={{ ...cardS(), ...neonBorder(C.cyan) }}>
								<div
									style={{
										fontSize: 9,
										letterSpacing: 4,
										color: C.cyan,
										marginBottom: 12,
									}}
								>
									📊 WEEKLY HOURS
								</div>
								<ResponsiveContainer width="100%" height={140}>
									<BarChart data={weekly} barCategoryGap="28%">
										<XAxis
											dataKey="day"
											tick={{ fill: C.muted, fontSize: 11 }}
											axisLine={false}
											tickLine={false}
										/>
										<YAxis
											tick={{ fill: C.muted, fontSize: 10 }}
											axisLine={false}
											tickLine={false}
											width={22}
										/>
										<Tooltip
											contentStyle={{
												background: C.card,
												border: `1px solid ${C.purple}`,
												borderRadius: 8,
												fontSize: 12,
											}}
											labelStyle={{ color: C.text }}
											itemStyle={{ color: C.cyan }}
											formatter={(v) => [`${v}h`, "Hours"]}
											cursor={{ fill: `${C.purple}11` }}
										/>
										<Bar dataKey="h" radius={[6, 6, 0, 0]}>
											{weekly.map((_, i) => (
												<Cell
													key={i}
													fill={i === todayIdx ? C.gold : C.purple}
													style={{
														filter:
															i === todayIdx
																? `drop-shadow(0 0 6px ${C.gold})`
																: `drop-shadow(0 0 4px ${C.purple})`,
													}}
												/>
											))}
										</Bar>
									</BarChart>
								</ResponsiveContainer>
							</div>

							{/* Subject XP Donut */}
							<div style={{ ...cardS(), ...neonBorder(C.purple) }}>
								<div
									style={{
										fontSize: 9,
										letterSpacing: 4,
										color: C.purple,
										marginBottom: 10,
									}}
								>
									🎯 XP BREAKDOWN — PCM
								</div>
								{donutData.length === 0 ? (
									<div
										style={{
											color: C.muted,
											fontSize: 11,
											textAlign: "center",
											padding: "14px 0",
										}}
									>
										Complete tasks to see subject XP split
									</div>
								) : (
									<div
										style={{ display: "flex", alignItems: "center", gap: 14 }}
									>
										<div
											style={{
												position: "relative",
												width: 130,
												height: 130,
												flexShrink: 0,
											}}
										>
											<ResponsiveContainer width="100%" height="100%">
												<PieChart>
													<Pie
														data={donutData}
														cx="50%"
														cy="50%"
														innerRadius={38}
														outerRadius={56}
														dataKey="value"
														paddingAngle={3}
														startAngle={90}
														endAngle={-270}
													>
														{donutData.map((d, i) => (
															<Cell
																key={i}
																fill={d.fill}
																style={{
																	filter: `drop-shadow(0 0 5px ${d.fill}99)`,
																}}
															/>
														))}
													</Pie>
													<Tooltip
														contentStyle={{
															background: C.card,
															border: `1px solid ${C.purple}`,
															borderRadius: 8,
															fontSize: 11,
														}}
														formatter={(v, n, p) => [
															`${p.payload.pct}% (${v} XP)`,
															n,
														]}
													/>
												</PieChart>
											</ResponsiveContainer>
											<div
												style={{
													position: "absolute",
													inset: 0,
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
													flexDirection: "column",
													pointerEvents: "none",
												}}
											>
												<div
													style={{
														fontSize: 9,
														color: C.muted,
														letterSpacing: 1,
													}}
												>
													TOTAL
												</div>
												<div
													style={{
														fontSize: 16,
														fontWeight: 900,
														...neonText(C.purple),
													}}
												>
													{xp}
												</div>
											</div>
										</div>
										<div
											style={{
												flex: 1,
												display: "flex",
												flexDirection: "column",
												gap: 9,
											}}
										>
											{SUBJECTS.map((s) => {
												const val = subjectXP[s] || 0,
													pct = Math.round((val / totalSubjXP) * 100);
												return (
													<div key={s}>
														<div
															style={{
																display: "flex",
																justifyContent: "space-between",
																marginBottom: 3,
																fontSize: 10,
															}}
														>
															<span
																style={{ color: SUBJ_COL[s], fontWeight: 700 }}
															>
																● {s}
															</span>
															<span style={{ color: C.muted }}>
																{val} XP{" "}
																<span
																	style={{
																		color: SUBJ_COL[s],
																		fontWeight: 700,
																	}}
																>
																	({pct}%)
																</span>
															</span>
														</div>
														<div
															style={{
																background: "#12122a",
																borderRadius: 99,
																height: 6,
																overflow: "hidden",
															}}
														>
															<div
																style={{
																	height: "100%",
																	width: `${pct}%`,
																	background: SUBJ_COL[s],
																	borderRadius: 99,
																	boxShadow: `0 0 6px ${SUBJ_COL[s]}`,
																	transition: "width .7s ease",
																}}
															/>
														</div>
													</div>
												);
											})}
											<div
												style={{
													fontSize: 9,
													color: C.muted,
													marginTop: 2,
													lineHeight: 1.5,
												}}
											>
												Maths rewards{" "}
												<span style={{ color: C.pink, fontWeight: 700 }}>
													2× XP
												</span>{" "}
												to reward harder content.
											</div>
										</div>
									</div>
								)}
							</div>

							{/* Sound visualizer */}
							<div
								style={{
									...cardS(),
									textAlign: "center",
									padding: "12px",
									border: `1px solid ${sound ? C.gold : C.border}`,
									boxShadow: sound ? `0 0 16px ${C.gold}44` : "none",
									transition: "border .3s",
									minHeight: 60,
								}}
							>
								{sound ? (
									<>
										<div
											style={{
												fontSize: 11,
												color: C.gold,
												fontWeight: 700,
												letterSpacing: 2,
												marginBottom: 8,
											}}
										>
											♪ MISSION COMPLETE
										</div>
										<div
											style={{
												display: "flex",
												alignItems: "flex-end",
												justifyContent: "center",
												gap: 3,
												height: 34,
											}}
										>
											{[0.5, 0.9, 1, 0.7, 1, 0.85, 0.6, 0.95, 0.75, 0.5].map(
												(base, i) => (
													<div
														key={i}
														style={{
															width: 7,
															borderRadius: 3,
															height: 34,
															transformOrigin: "bottom",
															background: i % 2 === 0 ? C.purple : C.cyan,
															boxShadow: `0 0 6px ${i % 2 === 0 ? C.purple : C.cyan}`,
															animation: `eqBar ${(0.3 + base * 0.3).toFixed(2)}s ${(i * 0.06).toFixed(2)}s ease-in-out infinite`,
														}}
													/>
												),
											)}
										</div>
									</>
								) : (
									<div
										style={{
											color: C.muted,
											fontSize: 11,
											lineHeight: "36px",
											letterSpacing: 2,
										}}
									>
										── AWAITING MISSION COMPLETION ──
									</div>
								)}
							</div>
						</div>
					</div>
				)}

				{/* BOSS */}
				{tab === "boss" && (
					<div
						style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}
					>
						<div style={{ ...cardS(), ...neonBorder(C.red) }}>
							{!boss.active ? (
								<>
									<div
										style={{
											fontSize: 9,
											letterSpacing: 4,
											color: C.red,
											marginBottom: 16,
										}}
									>
										⚔️ SUMMON A BOSS
									</div>
									<div style={{ marginBottom: 10 }}>
										<div
											style={{ fontSize: 10, color: C.muted, marginBottom: 5 }}
										>
											BOSS NAME
										</div>
										<input
											value={bossForm.name}
											onChange={(e) =>
												setBossForm((p) => ({ ...p, name: e.target.value }))
											}
											placeholder="e.g. PCM Mock Test 1"
											style={{
												width: "100%",
												boxSizing: "border-box",
												padding: "8px 12px",
												borderRadius: 8,
												border: `1px solid ${C.border}`,
												background: "#080816",
												color: C.text,
												fontSize: 13,
											}}
										/>
									</div>
									<div style={{ marginBottom: 20 }}>
										<div
											style={{ fontSize: 10, color: C.muted, marginBottom: 5 }}
										>
											TOTAL HP (QUESTIONS)
										</div>
										<input
											type="number"
											value={bossForm.hp}
											onChange={(e) =>
												setBossForm((p) => ({ ...p, hp: e.target.value }))
											}
											min={1}
											style={{
												width: 100,
												padding: "8px 10px",
												borderRadius: 8,
												border: `1px solid ${C.border}`,
												background: "#080816",
												color: C.text,
												fontSize: 14,
											}}
										/>
									</div>
									<button
										onClick={createBoss}
										style={{
											padding: "10px 28px",
											borderRadius: 8,
											border: `1px solid ${C.red}`,
											background: `${C.red}22`,
											color: C.red,
											cursor: "pointer",
											fontWeight: 800,
											fontSize: 13,
											boxShadow: `0 0 14px ${C.red}44`,
										}}
									>
										🩸 SUMMON BOSS
									</button>
								</>
							) : (
								<>
									<div
										style={{
											fontSize: 9,
											letterSpacing: 4,
											color: boss.defeated ? C.green : C.red,
											marginBottom: 10,
										}}
									>
										{boss.defeated ? "💀 BOSS DEFEATED" : "⚔️ BOSS BATTLE"}
									</div>
									<div
										style={{
											fontSize: 20,
											fontWeight: 900,
											marginBottom: 16,
											...(boss.defeated ? neonText(C.green) : neonText(C.red)),
										}}
									>
										{boss.name}
									</div>
									<div style={{ marginBottom: 16 }}>
										<div
											style={{
												display: "flex",
												justifyContent: "space-between",
												marginBottom: 6,
												fontSize: 12,
											}}
										>
											<span style={{ color: C.muted }}>BOSS HP</span>
											<span
												style={{
													color: boss.defeated ? C.green : C.red,
													fontWeight: 700,
												}}
											>
												{boss.currentHP}/{boss.totalHP}
											</span>
										</div>
										<div
											style={{
												background: "#12122a",
												borderRadius: 99,
												height: 22,
												overflow: "hidden",
												border: `1px solid ${boss.defeated ? C.green : C.red}44`,
											}}
										>
											<div
												style={{
													height: "100%",
													borderRadius: 99,
													transition: "width .8s cubic-bezier(.34,1.56,.64,1)",
													width: `${(boss.currentHP / boss.totalHP) * 100}%`,
													background: boss.defeated
														? `linear-gradient(90deg,${C.green},${C.cyan})`
														: `linear-gradient(90deg,${C.red},${C.orange})`,
													boxShadow: `0 0 12px ${boss.defeated ? C.green : C.red}`,
												}}
											/>
										</div>
										<div
											style={{
												marginTop: 8,
												fontSize: 11,
												color: C.muted,
												textAlign: "center",
											}}
										>
											{boss.defeated
												? "💀 Defeated! Boss Slayer achievement unlocked."
												: `${Math.round((boss.currentHP / boss.totalHP) * 100)}% HP remaining`}
										</div>
									</div>
									{!boss.defeated && (
										<div
											style={{
												display: "flex",
												gap: 8,
												alignItems: "center",
												marginBottom: 12,
											}}
										>
											<input
												type="number"
												value={bossAtk}
												onChange={(e) => setBossAtk(e.target.value)}
												onKeyDown={(e) => e.key === "Enter" && attackBoss()}
												placeholder="Correct answers…"
												style={{
													flex: 1,
													padding: "8px 12px",
													borderRadius: 8,
													border: `1px solid ${C.red}44`,
													background: "#080816",
													color: C.text,
													fontSize: 13,
												}}
											/>
											<button
												onClick={attackBoss}
												style={{
													padding: "8px 18px",
													borderRadius: 8,
													border: "none",
													cursor: "pointer",
													fontWeight: 800,
													fontSize: 13,
													background: `linear-gradient(135deg,${C.red},${C.orange})`,
													color: "#fff",
													boxShadow: `0 0 14px ${C.red}66`,
												}}
											>
												⚔️ ATTACK!
											</button>
										</div>
									)}
									<button
										onClick={() => setBoss(DEFAULT_BOSS)}
										style={{
											padding: "7px 16px",
											borderRadius: 8,
											border: `1px solid ${C.border}`,
											background: "transparent",
											color: C.muted,
											cursor: "pointer",
											fontSize: 12,
											fontWeight: 700,
										}}
									>
										{boss.defeated ? "New Battle" : "Abandon"}
									</button>
								</>
							)}
						</div>
						<div style={{ ...cardS(), ...neonBorder(C.orange) }}>
							<div
								style={{
									fontSize: 9,
									letterSpacing: 4,
									color: C.orange,
									marginBottom: 16,
								}}
							>
								📖 HOW TO PLAY
							</div>
							{[
								[
									"⚔️",
									"Create a Boss",
									"Name it after a mock test. Set HP = total questions.",
								],
								[
									"💥",
									"Attack",
									"Enter correct answers as damage after solving questions.",
								],
								["💀", "Defeat", "Reduce HP to 0 → Boss Slayer achievement 👹"],
								[
									"🔄",
									"Rematch",
									"Create new boss to replay with harder targets.",
								],
							].map(([icon, title, desc]) => (
								<div
									key={title}
									style={{ display: "flex", gap: 12, marginBottom: 14 }}
								>
									<div style={{ fontSize: 22, flexShrink: 0 }}>{icon}</div>
									<div>
										<div
											style={{
												fontWeight: 700,
												color: C.text,
												marginBottom: 3,
												fontSize: 13,
											}}
										>
											{title}
										</div>
										<div
											style={{ fontSize: 11, color: C.muted, lineHeight: 1.5 }}
										>
											{desc}
										</div>
									</div>
								</div>
							))}
						</div>
					</div>
				)}

				{/* ACHIEVEMENTS */}
				{tab === "achiev" && (
					<div style={{ ...cardS(), ...neonBorder(C.gold) }}>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: 16,
								marginBottom: 6,
							}}
						>
							<div style={{ fontSize: 9, letterSpacing: 4, color: C.gold }}>
								🏆 ACHIEVEMENTS
							</div>
							<div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
								{unlocked.length}/{ACHIEVEMENTS.length} unlocked
							</div>
						</div>
						<div
							style={{
								background: "#12122a",
								borderRadius: 99,
								height: 8,
								overflow: "hidden",
								marginBottom: 20,
								border: `1px solid ${C.gold}22`,
							}}
						>
							<div
								style={{
									height: "100%",
									width: `${(unlocked.length / ACHIEVEMENTS.length) * 100}%`,
									background: `linear-gradient(90deg,${C.gold},${C.orange})`,
									borderRadius: 99,
									boxShadow: `0 0 10px ${C.gold}`,
									transition: "width .7s ease",
								}}
							/>
						</div>
						<div
							style={{
								display: "grid",
								gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))",
								gap: 10,
							}}
						>
							{ACHIEVEMENTS.map((a) => {
								const done = unlocked.includes(a.id);
								return (
									<div
										key={a.id}
										style={{
											padding: "14px",
											borderRadius: 10,
											background: done ? `${C.gold}15` : "#090916",
											border: `1px solid ${done ? C.gold : C.border}`,
											boxShadow: done ? `0 0 12px ${C.gold}33` : "none",
											opacity: done ? 1 : 0.4,
											transition: "all .3s",
										}}
									>
										<div style={{ fontSize: 24, marginBottom: 6 }}>
											{a.icon}
										</div>
										<div
											style={{
												fontWeight: 700,
												fontSize: 13,
												color: done ? C.gold : C.muted,
												marginBottom: 3,
											}}
										>
											{a.name}
										</div>
										<div
											style={{ fontSize: 10, color: C.muted, lineHeight: 1.4 }}
										>
											{a.desc}
										</div>
										{done && (
											<div
												style={{
													fontSize: 8,
													color: C.gold,
													marginTop: 6,
													letterSpacing: 3,
												}}
											>
												✓ UNLOCKED
											</div>
										)}
									</div>
								);
							})}
						</div>
					</div>
				)}

				{/* SCHEDULE */}
				{tab === "sched" && (
					<div style={{ ...cardS(), ...neonBorder(C.purple) }}>
						<div
							style={{
								fontSize: 9,
								letterSpacing: 4,
								color: C.purple,
								marginBottom: 16,
							}}
						>
							📅 PCM — WEEKLY BATTLE PLAN
						</div>
						<div
							style={{
								display: "grid",
								gridTemplateColumns: "repeat(7,1fr)",
								gap: 8,
							}}
						>
							{SCHEDULE.map((s, i) => (
								<div
									key={s.day}
									style={{
										padding: "12px 10px",
										borderRadius: 10,
										background: i === todayIdx ? `${C.purple}20` : "#090916",
										border: `1px solid ${i === todayIdx ? C.purple : C.border}`,
										boxShadow:
											i === todayIdx ? `0 0 14px ${C.purple}44` : "none",
									}}
								>
									<div
										style={{
											fontSize: 10,
											fontWeight: 900,
											letterSpacing: 3,
											marginBottom: 6,
											...(i === todayIdx
												? neonText(C.gold)
												: { color: C.cyan }),
										}}
									>
										{s.day}
										{i === todayIdx ? " ◀" : ""}
									</div>
									<div
										style={{
											fontSize: 11,
											fontWeight: 700,
											color: C.text,
											marginBottom: 7,
											lineHeight: 1.3,
										}}
									>
										{s.subject}
									</div>
									{s.topics.map((tp, j) => (
										<div
											key={j}
											style={{
												fontSize: 9,
												color: C.muted,
												marginBottom: 4,
												paddingLeft: 6,
												borderLeft: `2px solid ${C.purple}44`,
											}}
										>
											{tp}
										</div>
									))}
									<div
										style={{
											marginTop: 8,
											fontSize: 10,
											fontWeight: 700,
											color: C.green,
										}}
									>
										⏱ {s.time}
									</div>
								</div>
							))}
						</div>
						<div
							style={{
								marginTop: 14,
								fontSize: 10,
								color: C.muted,
								textAlign: "center",
							}}
						>
							<span style={neonText(C.gold)}>◀ TODAY</span> is highlighted above
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

// ── Mount ───────────────────────────────────────────────────────────
const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
