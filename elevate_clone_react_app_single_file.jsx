import React, { useState, useEffect } from "react";

// Simple one-file Elevate-like prototype
// To preview: create a Vite React app and replace App.jsx with this file.

const GAMES = [
  { id: "memory", name: "Memory Sequence" },
  { id: "speedmath", name: "Speed Math" },
  { id: "anagram", name: "Word Builder" },
  { id: "reading", name: "Reading Comprehension" },
];

const uid = () => Math.random().toString(36).slice(2, 9);

function useLocalProfile() {
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("elevate_profile")) || { name: "Player", scores: {}, streak: 0, lastPlayed: null };
    } catch (e) {
      return { name: "Player", scores: {}, streak: 0, lastPlayed: null };
    }
  });

  useEffect(() => {
    localStorage.setItem("elevate_profile", JSON.stringify(profile));
  }, [profile]);

  const saveScore = (gameId, score) => {
    setProfile(prev => {
      const today = new Date().toISOString().slice(0, 10);
      const last = prev.lastPlayed;
      let streak = prev.streak || 0;
      if (last !== today) {
        // simple streak update: if last was yesterday, increment else reset to 1
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        streak = last === yesterday ? (streak + 1) : 1;
      }
      const scores = { ...(prev.scores || {}) };
      scores[gameId] = Math.max(score, scores[gameId] || 0);
      return { ...prev, scores, streak, lastPlayed: today };
    });
  };

  const rename = (name) => setProfile(prev => ({ ...prev, name }));

  return { profile, saveScore, rename };
}

function Header({ profile, onRename }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);

  useEffect(() => setName(profile.name), [profile.name]);

  return (
    <header className="p-4 border-b flex items-center justify-between">
      <h1 className="text-2xl font-bold">Elevate — Mini Clone</h1>
      <div className="flex items-center gap-4">
        {editing ? (
          <div className="flex gap-2">
            <input className="border px-2 py-1 rounded" value={name} onChange={e => setName(e.target.value)} />
            <button className="btn" onClick={() => { onRename(name); setEditing(false); }}>Save</button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="text-sm">
              <div className="font-medium">{profile.name}</div>
              <div className="text-xs text-gray-600">Streak: {profile.streak || 0} days</div>
            </div>
            <button className="btn" onClick={() => setEditing(true)}>Rename</button>
          </div>
        )}
      </div>
    </header>
  );
}

function GameCard({ g, onPlay, best }) {
  return (
    <div className="p-4 border rounded-lg shadow-sm flex flex-col gap-3">
      <div className="font-semibold">{g.name}</div>
      <div className="text-sm text-gray-600">Fast micro-game to train core skills.</div>
      <div className="flex items-center justify-between">
        <div className="text-xs">Best: {best ?? "—"}</div>
        <button className="btn" onClick={() => onPlay(g.id)}>Play</button>
      </div>
    </div>
  );
}

function Dashboard({ profile, onPlay }) {
  return (
    <main className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {GAMES.map(g => (
        <GameCard key={g.id} g={g} onPlay={onPlay} best={profile.scores?.[g.id]} />
      ))}
    </main>
  );
}

// Memory Sequence mini-game
function MemoryGame({ onDone }) {
  const [sequence, setSequence] = useState([]);
  const [userSeq, setUserSeq] = useState([]);
  const [showing, setShowing] = useState(false);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState("Watch the sequence");

  useEffect(() => {
    startRound();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startRound() {
    const next = [...sequence, Math.ceil(Math.random() * 4)];
    setSequence(next);
    setUserSeq([]);
    setRound(next.length);
    setShowing(true);
    setMessage("Watch the sequence");
    // show for a short time
    setTimeout(() => setShowing(false), Math.min(1200 + next.length * 300, 3000));
  }

  function handlePick(n) {
    const next = [...userSeq, n];
    setUserSeq(next);
    const index = next.length - 1;
    if (sequence[index] !== n) {
      setMessage("Wrong — game over");
      setTimeout(() => onDone(round - 1), 900);
    } else if (next.length === sequence.length) {
      setMessage("Correct! Next round...");
      setTimeout(startRound, 700);
    }
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold">Memory Sequence</h2>
      <p className="text-sm text-gray-600">Remember the sequence of tiles.</p>
      <div className="mt-4">
        <div className="mb-2">Round: {round}</div>
        <div className="grid grid-cols-2 gap-2 max-w-xs">
          {[1, 2, 3, 4].map(n => (
            <button key={n} className={`p-6 rounded ${showing && sequence.includes(n) ? "ring-4 ring-opacity-40" : "border"}`} onClick={() => handlePick(n)}>
              {n}
            </button>
          ))}
        </div>
        <div className="mt-3 text-sm">{message}</div>
      </div>
    </div>
  );
}

function SpeedMath({ onDone }) {
  const [start, setStart] = useState(false);
  const [q, setQ] = useState(null);
  const [answer, setAnswer] = useState("");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);

  useEffect(() => {
    let t;
    if (start && timeLeft > 0) {
      t = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    } else if (timeLeft === 0 && start) {
      onDone(score);
    }
    return () => clearTimeout(t);
  }, [start, timeLeft, score, onDone]);

  function newQ() {
    const a = Math.ceil(Math.random() * 12);
    const b = Math.ceil(Math.random() * 12);
    setQ({ a, b, ans: a + b });
    setAnswer("");
  }

  useEffect(() => { if (start) newQ(); }, [start]);

  function submit() {
    if (!q) return;
    if (parseInt(answer || "0") === q.ans) setScore(s => s + 1);
    newQ();
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold">Speed Math</h2>
      <p className="text-sm text-gray-600">Solve as many addition problems as you can in 20s.</p>
      {!start ? (
        <div className="mt-4">
          <button className="btn" onClick={() => { setStart(true); setTimeLeft(20); setScore(0); }}>Start 20s</button>
        </div>
      ) : (
        <div className="mt-4">
          <div>Time: {timeLeft}s</div>
          <div className="text-2xl my-2">{q?.a} + {q?.b} = ?</div>
          <div className="flex gap-2">
            <input value={answer} onChange={e => setAnswer(e.target.value)} className="border px-2 py-1 rounded" />
            <button className="btn" onClick={submit}>OK</button>
          </div>
          <div className="mt-2 text-sm">Score: {score}</div>
        </div>
      )}
    </div>
  );
}

function Anagram({ onDone }) {
  const WORDS = ["trace", "range", "panel", "brain", "sound"];
  const [word, setWord] = useState(WORDS[Math.floor(Math.random() * WORDS.length)]);
  const [shuffled, setShuffled] = useState("");
  const [guess, setGuess] = useState("");
  const [attempts, setAttempts] = useState(0);

  useEffect(() => shuffleWord(word), [word]);
  function shuffleWord(w) {
    setShuffled(w.split("").sort(() => Math.random() - 0.5).join(""));
  }

  function submit() {
    setAttempts(a => a + 1);
    if (guess.toLowerCase() === word) {
      onDone(Math.max(10 - attempts, 1));
    } else {
      setGuess("");
    }
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold">Word Builder</h2>
      <p className="text-sm text-gray-600">Unscramble the word.</p>
      <div className="mt-4">Shuffled: <b>{shuffled}</b></div>
      <div className="mt-2 flex gap-2">
        <input value={guess} onChange={e => setGuess(e.target.value)} className="border px-2 py-1 rounded" />
        <button className="btn" onClick={submit}>Submit</button>
      </div>
    </div>
  );
}

function Reading({ onDone }) {
  const passage = "The rain in the region helps fields grow. Farmers check soil and water to plan planting. Technology now helps predict rain patterns.";
  const question = "Why do farmers check soil and water?";
  const correct = "to plan planting";
  const [ans, setAns] = useState("");

  function submit() {
    onDone(ans.toLowerCase().includes("plant" ) ? 10 : 0);
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold">Reading Comprehension</h2>
      <p className="text-sm text-gray-600">Read the short passage and answer the question.</p>
      <div className="mt-4 bg-gray-50 p-3 rounded">{passage}</div>
      <div className="mt-3">Q: {question}</div>
      <div className="mt-2 flex gap-2">
        <input value={ans} onChange={e => setAns(e.target.value)} className="border px-2 py-1 rounded w-full" />
        <button className="btn" onClick={submit}>Submit</button>
      </div>
    </div>
  );
}

export default function App() {
  const { profile, saveScore, rename } = useLocalProfile();
  const [screen, setScreen] = useState("home");
  const [activeGame, setActiveGame] = useState(null);

  function onPlay(gameId) {
    setActiveGame(gameId);
    setScreen("game");
  }

  function onDone(score) {
    // score is numeric
    saveScore(activeGame, Number(score) || 0);
    setScreen("home");
    setActiveGame(null);
  }

  return (
    <div className="min-h-screen font-sans">
      <Header profile={profile} onRename={rename} />
      {screen === "home" && <Dashboard profile={profile} onPlay={onPlay} />}

      {screen === "game" && (
        <div className="p-4">
          <button className="btn mb-3" onClick={() => { setScreen("home"); setActiveGame(null); }}>Back</button>
          {activeGame === "memory" && <MemoryGame onDone={onDone} />}
          {activeGame === "speedmath" && <SpeedMath onDone={onDone} />}
          {activeGame === "anagram" && <Anagram onDone={onDone} />}
          {activeGame === "reading" && <Reading onDone={onDone} />}
        </div>
      )}

      <footer className="p-4 border-t text-sm text-gray-600">Prototype • LocalStorage-based progress • Demo only</footer>

      <style jsx>{`
        .btn { background: linear-gradient(90deg,#4f46e5,#06b6d4); color: white; padding: 6px 10px; border-radius: 8px; border: none; }
        .btn:active{transform:translateY(1px)}
      `}</style>
    </div>
  );
}
