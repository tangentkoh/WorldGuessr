import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Copy,
  Crosshair,
  Globe2,
  RefreshCw,
  Radio,
  Share2,
  ShieldAlert,
  Skull,
  Terminal,
  X,
} from "lucide-react";
import countryData from "../国名.json";

type Country = { id: string; name: string; code: string };
type Screen = "home" | "playing" | "result" | "chat" | "forbidden";

const countries: Country[] = countryData;

if (countries.length !== 20) {
  throw new Error(
    `国名.jsonには20か国が必要ですが、${countries.length}か国です`,
  );
}

const photoAssets = import.meta.glob<string>("/写真/*.jpg", {
  eager: true,
  query: "?url",
  import: "default",
});
const TARGET_URL =
  "https://tangentkoh.github.io/e382abe382b6e38395e382b9e382bfe383b3";
const SECRET =
  "THE SIGNAL IS BURIED UNDER THE ASHES. WAKE THE MACHINE. KAZAKHSTAN REMEMBERS WHAT THE WORLD CHOSE TO FORGET.";
const CHAT_MESSAGES = [
  "はじめまして。",
  "私はUNKNOWNです。",
  "このゲームは元々、普通の教養ゲームでした。",
  "しかし、未来にいる私が少しだけ内容を書き替えました。",
  "あなたが見た退廃した写真。",
  "『それ』は数年後の世界の様子です。",
  "中央アジアの某国の秘密兵器によって、この惨状が引き起こされました。",
  "このページにたどり着いたあなたに頼みたいことがあります。",
  "この『未来』を変えてほしい。",
  "(リンク)",
  "(キーワード)",
  "この『場所』で、『キーワード』を入力して下さい。",
  "改変に成功すれば、何かしらのレスポンスがあるはずです。",
  "レスポンスが来たのなら",
  "そのコードを入力して『更新』して下さい。",
  "ありがとう。",
];
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const randomId = () =>
  Array.from(
    { length: 7 },
    () => letters[Math.floor(Math.random() * letters.length)],
  ).join("");
const shuffled = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);
const formatTime = (ms: number) => (ms / 1000).toFixed(2) + "s";
const formatChatTime = (index: number) => {
  const minutesAfterMidnight = 3 * 60 + 17 + index * 3;
  const hours = String(Math.floor(minutesAfterMidnight / 60)).padStart(2, "0");
  const minutes = String(minutesAfterMidnight % 60).padStart(2, "0");
  return `${hours}:${minutes}`;
};

function copyWithFallback(text: string) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch (error) {
      if (copyWithFallback(text)) return;
      throw error;
    }
  }
  if (!copyWithFallback(text))
    throw new Error("Clipboard copy was not available.");
}

function photoUrl(id: string, awakened: boolean) {
  const suffix = awakened ? "" : "d";
  const path = `/写真/${id}${suffix}.jpg`;
  const url = photoAssets[path];
  if (!url) throw new Error(`写真ファイルが見つかりません: ${path}`);
  return url;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [awakened, setAwakened] = useState(false);
  const [loops, setLoops] = useState(0);
  const [round, setRound] = useState(0);
  const [questions, setQuestions] = useState<Country[]>([]);
  const [questionNo, setQuestionNo] = useState(0);
  const [question, setQuestion] = useState<Country>(countries[0]);
  const [choices, setChoices] = useState<Country[]>([]);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [retryWait, setRetryWait] = useState(false);
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState("");
  const [notice, setNotice] = useState("");
  const [tick, setTick] = useState(0);
  const [chatMessageStage, setChatMessageStage] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [signalReady, setSignalReady] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [recordId] = useState(randomId);

  useEffect(() => {
    document.title = awakened ? "WORLD GUESSR" : "DEKADANS GUESSR";
  }, [awakened]);

  useEffect(() => {
    if (screen !== "playing") return;
    const interval = window.setInterval(
      () => setTick((value) => value + 1),
      100,
    );
    return () => window.clearInterval(interval);
  }, [screen]);

  useEffect(() => {
    if (!retryWait) return;
    const timeout = window.setTimeout(() => {
      setRetryWait(false);
      setWrong(false);
    }, 3000);
    return () => window.clearTimeout(timeout);
  }, [retryWait]);

  useEffect(() => {
    if (screen !== "chat" || chatMessageStage >= CHAT_MESSAGES.length - 1)
      return;
    const timer = window.setTimeout(
      () => {
        const nextStage = chatMessageStage + 1;
        setChatMessageStage(nextStage);
        if (nextStage === CHAT_MESSAGES.length - 2) setSignalReady(true);
      },
      chatMessageStage === 12 ? 6000 : 3000,
    );
    return () => window.clearTimeout(timer);
  }, [screen, chatMessageStage]);

  useEffect(() => {
    if (screen === "chat")
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [screen, chatMessageStage]);

  const currentElapsed = useMemo(
    () =>
      screen === "playing" ? Math.max(0, Date.now() - startedAt) : elapsed,
    [screen, tick, startedAt, elapsed],
  );

  function startGame(nextRound = round) {
    const nextQuestions = [
      countries[0],
      ...shuffled(countries.slice(1)).slice(0, 4),
    ];
    const firstQuestion = nextQuestions[0];
    const distractors = shuffled(
      countries.filter((country) => country.id !== firstQuestion.id),
    ).slice(0, 5);

    setRound(nextRound);
    setQuestions(nextQuestions);
    setQuestionNo(0);
    setQuestion(firstQuestion);
    setChoices(shuffled([firstQuestion, ...distractors]));
    setMistakes(0);
    setElapsed(0);
    setWrong(false);
    setRetryWait(false);
    setNotice("");
    setStartedAt(Date.now());
    setScreen("playing");
  }

  function answer(country: Country) {
    if (wrong || retryWait) return;
    if (country.id !== question.id) {
      setMistakes((value) => value + 1);
      setWrong(true);
      setRetryWait(true);
      return;
    }

    if (questionNo < questions.length - 1) {
      const nextQuestionNo = questionNo + 1;
      const nextQuestion = questions[nextQuestionNo];
      const distractors = shuffled(
        countries.filter((item) => item.id !== nextQuestion.id),
      ).slice(0, 5);
      setQuestionNo(nextQuestionNo);
      setQuestion(nextQuestion);
      setChoices(shuffled([nextQuestion, ...distractors]));
      return;
    }

    setElapsed(Date.now() - startedAt);
    setScreen("result");
    if (round === 0) {
      const nextLoops = loops + 1;
      setLoops(nextLoops);
    }
  }

  function resetToHome() {
    setRound(awakened ? 1 : 0);
    setQuestionNo(0);
    setElapsed(0);
    setMistakes(0);
    setWrong(false);
    setRetryWait(false);
    setScreen("home");
  }

  function refreshHome() {
    if (updating) return;
    setCode("");
    setNotice("");
    setUpdating(true);
    window.setTimeout(() => {
      resetToHome();
      setUpdating(false);
    }, 1000);
  }

  function refreshGame() {
    if (updating) return;
    const entered = code.trim();
    setCode("");
    setNotice("");
    setUpdating(true);

    window.setTimeout(() => {
      if (entered === "7290") {
        if (!signalReady) {
          setNotice(
            "チャットの最後のメッセージを確認してから入力してください。",
          );
          setUpdating(false);
          return;
        }
        setAwakened(true);
        setRound(1);
        setSignalReady(false);
        setScreen("home");
        setUpdating(false);
        return;
      }

      if (entered === countries[0].code) {
        setRound(0);
        setChatMessageStage(0);
        setSignalReady(false);
        setScreen("chat");
        setUpdating(false);
        return;
      }

      if (countries.some((country) => country.code === entered)) {
        setScreen("forbidden");
        setUpdating(false);
        return;
      }

      resetToHome();
      setNotice(
        entered ? "コードが認識されません。初期画面に戻りました。" : "",
      );
      setUpdating(false);
    }, 1000);
  }

  async function shareResult() {
    const label = round === 1 ? "BAD END" : "GOOD END";
    const text = `WORLD GUESSR / ${label}\n5問 / ${formatTime(elapsed)}\n誤答 ${mistakes}回\n${location.href}`;
    try {
      setShareError("");
      await copyText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setShareError(
        "コピーできませんでした。ブラウザのクリップボード権限をご確認ください。",
      );
    }
  }

  return (
    <main className={"app " + (awakened ? "awakened" : "")}>
      <div className="grain" aria-hidden="true" />
      {screen !== "chat" && (
        <>
          <header className="topbar">
            <a
              className="brand"
              href="#home"
              onClick={(event) => {
                event.preventDefault();
                setScreen("home");
              }}
            >
              <span className="brand-mark">
                <Crosshair size={17} />
              </span>
              <span>
                FIELD ARCHIVE <i>/</i> 00·19
              </span>
            </a>
            <div className="top-status">
              <span className="live-dot" /> ARCHIVE{" "}
              {awakened ? "RESTORED" : "ONLINE"}{" "}
              <span className="top-sep">/</span>{" "}
              <span className="mono">REC {recordId}</span>
            </div>
            <div className="top-right">
              <span className="locale">JA / EN</span>
              <span className="top-icon">
                <Radio size={15} />
              </span>
            </div>
          </header>
        </>
      )}
      {!awakened && (screen === "result" || loops > 0) && (
        <aside className="refresh-dock">
          <button
            className="refresh-button"
            onClick={refreshHome}
            title="最初の画面へ"
            disabled={updating}
          >
            <RefreshCw size={15} />
            <span>ホームへ</span>
          </button>
          <span className="code-separator">/</span>
          <input
            aria-label="解除コード"
            inputMode="numeric"
            maxLength={4}
            placeholder="----"
            value={code}
            disabled={updating}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            onKeyDown={(event) => {
              if (event.key === "Enter") refreshGame();
            }}
          />
          <button
            className="refresh-submit"
            onClick={refreshGame}
            aria-label="コードを送信"
            disabled={updating}
          >
            <ArrowRight size={15} />
          </button>
          {notice && <span className="refresh-notice">{notice}</span>}
        </aside>
      )}

      {screen === "home" && (
        <section className="home-screen">
          <div className="home-meta">
            <span>
              <span className="live-dot" /> QUIZ SYSTEM READY
            </span>
            <span className="mono">GLOBAL EDITION</span>
          </div>
          <div className="hero-grid">
            <div className="hero-copy">
              <div className="eyebrow">
                <span>FIELD REPORT</span>
                <span className="eyebrow-line" />
                <span>№ 00{awakened ? "2" : "1"}</span>
              </div>
              <div className="hero-title-wrap">
                <p className="pre-title">EXPLORE THE WORLD.</p>
                <h1>
                  {awakened ? (
                    <>
                      WORLD
                      <br />
                      <em>GUESSR</em>
                    </>
                  ) : (
                    <>
                      DEKADANS
                      <br />
                      <em>GUESSR</em>
                    </>
                  )}
                </h1>
                <span className="title-index">
                  {awakened ? "W.G / 02" : "D.G / 01"}
                </span>
              </div>
              <p className="hero-description">
                {awakened
                  ? "世界の記録写真から、撮影された国を特定してください。"
                  : "世界の写真から国を当てる、5問の地理クイズです。"}
              </p>
              <button
                className="start-button"
                onClick={() => startGame(awakened ? 1 : 0)}
              >
                <span className="start-icon">
                  <ArrowRight size={19} />
                </span>
                <span className="start-label">
                  <b>調査を開始</b>
                  <small>START FIELD SURVEY</small>
                </span>
                <span className="start-count">
                  01 <i>/</i> 05
                </span>
              </button>
              <div className="hero-foot">
                <span>
                  <Clock3 size={13} /> 5 QUESTIONS
                </span>
                <span>/</span>
                <span>BEAT YOUR BEST TIME</span>
              </div>
            </div>
            <div className="hero-visual">
              <div className="visual-top">
                <span>
                  FIG. 01 / {awakened ? "RESTORED IMAGE" : "RECOVERED IMAGE"}
                </span>
                <span>00:00:00:00</span>
              </div>
              <div className="visual-frame">
                <img
                  src={photoUrl("00", awakened)}
                  alt="カザフスタンの記録写真"
                />
                <div className="scanline" />
                <div className="visual-target">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div className="image-caption">
                  <small>ARCHIVE REF.</small>
                  <b>KZ / 00-{awakened ? "RESTORED" : "UNKNOWN"}</b>
                </div>
                <span className="visual-corner tl" />
                <span className="visual-corner br" />
              </div>
              <div className="visual-bottom">
                <span>
                  <span className="live-dot" /> SIGNAL FOUND
                </span>
                <span className="mono">43° 14' N &nbsp; 76° 56' E</span>
              </div>
              <div className="visual-stamp">
                EVIDENCE
                <br />
                DO NOT
                <br />
                DISCARD
              </div>
            </div>
          </div>
          <div className="home-lower">
            <span>WORLD GEOGRAPHY CHALLENGE</span>
            <span>5 COUNTRIES / 6 CHOICES</span>
            <span className="scroll-cue">
              SCROLL TO OBSERVE <ArrowDown size={12} />
            </span>
          </div>
          <div className="home-watermark">
            KZ<span>00</span>
          </div>
        </section>
      )}

      {screen === "playing" && (
        <section className="play-screen">
          <div className="play-header">
            <div className="eyebrow">
              <span>FIELD SURVEY</span>
              <span className="eyebrow-line" />
              <span>LIVE TRANSMISSION</span>
            </div>
            <div className="play-timer">
              <Clock3 size={15} />
              <span>{formatTime(currentElapsed)}</span>
            </div>
          </div>
          <div className="play-body">
            <div className="photo-column">
              <div className="photo-heading">
                <div>
                  <span className="small-label">RECOVERED IMAGE</span>
                  <h2>LOCATION / {String(questionNo + 1).padStart(2, "0")}</h2>
                </div>
                <span className="photo-ref mono">
                  REF. {question.id} / {recordId}
                </span>
              </div>
              <div className={"photo-card " + (wrong ? "photo-error" : "")}>
                <img
                  src={photoUrl(question.id, awakened)}
                  alt={`撮影国を当てる写真 ${questionNo + 1}`}
                  key={question.id + "-" + awakened}
                />
                <div className="photo-vignette" />
                <div className="photo-hud">
                  <span>IMAGE RECOVERY: {awakened ? "100" : "07"}%</span>
                  <span>CAM 0{questionNo + 1} / ARCHIVE KZ</span>
                </div>
                <div className="photo-crosshair">
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <div className="photo-coords">
                  UNKNOWN
                  <br />
                  LAT --.----
                  <br />
                  LON --.----
                </div>
                <div className="photo-stamp-small">
                  {wrong ? "SIGNAL LOST" : "CLASSIFIED"}
                </div>
              </div>
              <div className="photo-footer">
                <span>
                  <span className="live-dot" /> IMAGE STREAM STABLE
                </span>
                <span>20 YEARS AGO / ?</span>
              </div>
            </div>
            <div className="answer-column">
              <div className="question-count">
                <span>QUESTION</span>
                <div>
                  {String(questionNo + 1).padStart(2, "0")}
                  <i>/</i>05
                </div>
              </div>
              <div className="answer-heading">
                <span className="small-label">IDENTIFY THE LOCATION</span>
                <h2>
                  この写真は
                  <br />
                  どこの国？
                </h2>
                <p>撮影された国を選択してください。</p>
              </div>
              <div className="choice-list">
                {choices.map((country, index) => (
                  <button
                    key={country.id}
                    className="choice"
                    disabled={wrong || retryWait}
                    onClick={() => answer(country)}
                  >
                    <span className="choice-key">0{index + 1}</span>
                    <span className="choice-name">{country.name}</span>
                    <span className="choice-arrow">
                      <ArrowUpRight size={15} />
                    </span>
                  </button>
                ))}
              </div>
              <div className={"answer-status " + (wrong ? "is-wrong" : "")}>
                <span className="status-symbol">
                  {wrong ? <X size={15} /> : <Crosshair size={14} />}
                </span>
                <span>
                  {retryWait
                    ? "位置を確認できません。少し待って再挑戦してください。"
                    : wrong
                      ? "SIGNAL LOST / RETRY"
                      : "回答を待っています"}
                </span>
              </div>
              <div className="answer-note">
                <ShieldAlert size={14} />
                <span>誤答すると3秒間の待機後、再挑戦できます。</span>
              </div>
            </div>
          </div>
          <div className="play-bottom">
            <span>
              <Terminal size={13} /> ARCHIVE TERMINAL / FIELD NODE 00
            </span>
            <span>
              CONNECTION <b>/</b> ENCRYPTED
            </span>
            <span className="mono">
              ERRORS: {String(mistakes).padStart(2, "0")}
            </span>
          </div>
        </section>
      )}

      {screen === "result" && (
        <section className="result-screen">
          <div className="result-orbit">
            <span />
            <span />
            <Globe2 size={32} />
          </div>
          <div className="eyebrow">
            <span>FIELD REPORT COMPLETE</span>
            <span className="eyebrow-line" />
            <span>TRANSMISSION ENDED</span>
          </div>
          <p className="result-kicker">
            {round === 0
              ? "GOOD END / ARCHIVE LOGGED"
              : "BAD END / SESSION COMPLETE"}
          </p>
          <h1>
            {round === 0 ? (
              <>
                SURVEY
                <br />
                <em>COMPLETE.</em>
              </>
            ) : (
              <>
                QUIZ
                <br />
                <em>COMPLETE.</em>
              </>
            )}
          </h1>
          <p className="result-copy">
            {round === 0
              ? "5か所の調査を完了しました。記録を共有しましょう。"
              : "お疲れさまでした。記録を共有しましょう。"}
          </p>
          <div className="result-stats">
            <div>
              <span>ELAPSED TIME</span>
              <b>{formatTime(elapsed)}</b>
            </div>
            <div>
              <span>LOCATIONS FOUND</span>
              <b>
                05 <i>/ 05</i>
              </b>
            </div>
            <div>
              <span>FALSE SIGNALS</span>
              <b>{String(mistakes).padStart(2, "0")}</b>
            </div>
          </div>
          {round === 1 && (
            <div className="epilogue">
              <span>AFTERWORD / NOTE</span>
              <p>
                ご参加ありがとうございました。
                <br />
                次回の挑戦もお待ちしています。
              </p>
            </div>
          )}
          <div className="result-actions">
            <button className="start-button" onClick={shareResult}>
              <span className="start-icon">
                {copied ? <Check size={18} /> : <Share2 size={17} />}
              </span>
              <span className="start-label">
                <b>{copied ? "コピーしました" : "結果を共有"}</b>
                <small>
                  {copied ? "COPIED TO CLIPBOARD" : "SHARE FIELD REPORT"}
                </small>
              </span>
              <span className="start-count">
                <Copy size={15} />
              </span>
            </button>
            <button className="return-button" onClick={() => setScreen("home")}>
              <ArrowRight size={15} /> ホームへ戻る
            </button>
          </div>
          {shareError && (
            <p className="share-error" role="alert">
              {shareError}
            </p>
          )}
          <div className="result-seal">
            <Skull size={22} />
            <span>
              RECORD
              <br />
              SEALED
            </span>
          </div>
        </section>
      )}

      {screen === "forbidden" && (
        <section className="forbidden-screen">
          <div className="forbidden-icon">
            <ShieldAlert size={29} />
          </div>
          <div className="eyebrow">
            <span>ACCESS CONTROL</span>
            <span className="eyebrow-line" />
            <span>REQUEST DENIED</span>
          </div>
          <h1>
            FORBIDDEN<span>.</span>
          </h1>
          <p>この記録コードへのアクセスは拒否されました。</p>
          <div className="forbidden-code">
            ERROR 403 <i>/</i> UNKNOWN ARCHIVE KEY
          </div>
          <button className="return-button" onClick={() => setScreen("home")}>
            <ArrowRight size={15} /> ホームへ戻る
          </button>
        </section>
      )}

      {screen === "chat" && (
        <section className="chat-screen">
          <header className="chat-top">
            <button className="chat-brand" onClick={() => setScreen("result")}>
              <span className="brand-mark">
                <Crosshair size={16} />
              </span>
              <span>
                DEKADANS <b>///</b> PRIVATE CHANNEL
              </span>
            </button>
            <span className="chat-encryption">
              <span className="live-dot" /> END-TO-END ENCRYPTED
            </span>
            <span className="mono">NODE 00:6290</span>
          </header>
          <div className="chat-body">
            <div className="chat-date">
              <span /> CONNECTION ESTABLISHED <span />
            </div>
            {CHAT_MESSAGES.slice(0, chatMessageStage + 1).map(
              (message, index) => (
                <div className="system-message reply-message" key={index}>
                  <span className="system-icon">
                    <Radio size={14} />
                  </span>
                  <div>
                    <b>UNKNOWN</b>
                    <small>
                      UNKNOWN USER / 20XX/09/14 {formatChatTime(index)}
                    </small>
                    <p>{message}</p>
                    {index === 9 && (
                      <>
                        <div className="signal-link">
                          <span className="link-icon">
                            <ArrowUpRight size={16} />
                          </span>
                          <div>
                            <small>JUMP DESTINATION / OPEN MANUALLY</small>
                            <code className="signal-url">{TARGET_URL}</code>
                            <i>EXTERNAL ARCHIVE NODE</i>
                          </div>
                        </div>
                      </>
                    )}
                    {index === 10 && (
                      <>
                        <div className="secret-string">
                          <div>
                            <span>AUTHORIZATION KEY</span>
                            <button
                              onClick={async () => {
                                await navigator.clipboard.writeText(SECRET);
                                setCopied(true);
                                window.setTimeout(() => setCopied(false), 1400);
                              }}
                            >
                              {copied ? (
                                <Check size={13} />
                              ) : (
                                <Copy size={13} />
                              )}{" "}
                              {copied ? "COPIED" : "COPY"}
                            </button>
                          </div>
                          <code>{SECRET}</code>
                        </div>
                      </>
                    )}
                    <small className="message-time">
                      {formatChatTime(index)} / 受信済み
                    </small>
                  </div>
                </div>
              ),
            )}
            <div ref={chatEndRef} />
            <div className="chat-date">
              <span />{" "}
              {chatMessageStage >= CHAT_MESSAGES.length - 1
                ? "END OF TRANSMISSION"
                : "WAITING FOR RESPONSE"}{" "}
              <span />
            </div>
          </div>
          <div className="chat-compose">
            <Terminal size={15} />
            <span>
              メッセージは通常3秒ごとに届きます。解除ページの応答は自動では確認できません。
            </span>
          </div>
          <div className="chat-footer">
            <span>THIS CHANNEL IS MONITORED BY NO ONE.</span>
            <span>LOCATION: UNKNOWN / ID: {recordId}</span>
          </div>
          {chatMessageStage >= CHAT_MESSAGES.length - 2 && (
            <button className="chat-back" onClick={() => setScreen("result")}>
              <ArrowRight size={14} /> ゲームに戻る
            </button>
          )}
        </section>
      )}

      {updating && (
        <div className="update-overlay" role="status" aria-live="polite">
          <span className="update-spinner" aria-hidden="true" />
          <strong>UPDATING ARCHIVE</strong>
          <span>記録を更新しています…</span>
        </div>
      )}

      <footer className="global-footer">
        <span>{awakened ? "WORLD GUESSR" : "WORLD GEOGRAPHY QUIZ"}</span>
        <span>GENERAL KNOWLEDGE / GLOBAL EDITION</span>
        <span>REV. 01.04 /</span>
      </footer>
    </main>
  );
}
