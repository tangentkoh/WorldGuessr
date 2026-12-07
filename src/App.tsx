import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, Copy, Crosshair, Globe2, RefreshCw, Radio, Share2, ShieldAlert, Skull, Terminal, X } from 'lucide-react'

type Country = { id: string; name: string; code: string }
type Screen = 'home' | 'playing' | 'result' | 'chat' | 'forbidden'
const countries: Country[] = [
  { id: '00', name: '??????', code: '6290' }, { id: '01', name: '??', code: '8891' }, { id: '02', name: '??', code: '0923' },
  { id: '03', name: '??', code: '1112' }, { id: '04', name: '???', code: '9028' }, { id: '05', name: '??????', code: '7481' },
  { id: '06', name: '???????', code: '2329' }, { id: '07', name: '????????', code: '8921' }, { id: '08', name: '????', code: '5565' },
  { id: '09', name: '??????', code: '3091' }, { id: '10', name: '????', code: '4049' }, { id: '11', name: '????', code: '3786' },
  { id: '12', name: '???', code: '0112' }, { id: '13', name: '????', code: '2498' }, { id: '14', name: '????', code: '4657' },
  { id: '15', name: '???', code: '9392' }, { id: '16', name: '????', code: '0081' }, { id: '17', name: '????', code: '7035' },
  { id: '18', name: '????', code: '6661' }, { id: '19', name: '?????', code: '5239' },
]
const SECRET = 'THE SIGNAL IS BURIED UNDER THE ASHES. WAKE THE MACHINE. KAZAKHSTAN REMEMBERS WHAT THE WORLD CHOSE TO FORGET.'
const TARGET_URL = 'signal.html'
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const randomId = () => Array.from({ length: 7 }, () => letters[Math.floor(Math.random() * letters.length)]).join('')
const shuffled = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5)
const formatTime = (ms: number) => (ms / 1000).toFixed(2) + 's'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [awakened, setAwakened] = useState(localStorage.getItem('wg-awakened') === 'true')
  const [loops, setLoops] = useState(Number(localStorage.getItem('wg-loops') || 0))
  const [round, setRound] = useState(0)
  const [questionNo, setQuestionNo] = useState(0)
  const [question, setQuestion] = useState<Country>(countries[0])
  const [choices, setChoices] = useState<Country[]>([])
  const [startedAt, setStartedAt] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [retryWait, setRetryWait] = useState(false)
  const [code, setCode] = useState('')
  const [chatInput, setChatInput] = useState('')
  const [reply, setReply] = useState('')
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState('')
  const [tick, setTick] = useState(0)
  const [recordId] = useState(randomId)

  useEffect(() => {
    if (screen !== 'playing') return
    const interval = window.setInterval(() => setTick((v) => v + 1), 100)
    return () => window.clearInterval(interval)
  }, [screen])
  useEffect(() => {
    if (!retryWait) return
    const timeout = window.setTimeout(() => { setRetryWait(false); setWrong(false) }, 1200)
    return () => window.clearTimeout(timeout)
  }, [retryWait])
  const currentElapsed = useMemo(() => screen === 'playing' ? Math.max(0, Date.now() - startedAt) : elapsed, [screen, tick, startedAt, elapsed])
  const roundLabel = awakened ? 'WORLD GUESSR' : 'DEKADANS GUESSR'

  function startGame(nextRound = round) {
    setRound(nextRound); setQuestionNo(0); setMistakes(0); setElapsed(0); setWrong(false); setRetryWait(false)
    setStartedAt(Date.now()); loadQuestion(0, nextRound); setScreen('playing')
  }
  function loadQuestion(index: number, gameRound: number) {
    const pool = shuffled(countries.filter((c) => c.id !== '00'))
    const target = index === 0 ? countries[0] : pool[(index - 1) % pool.length]
    const distractors = shuffled(countries.filter((c) => c.id !== target.id)).slice(0, 5)
    setQuestion(target); setChoices(shuffled([target, ...distractors])); setQuestionNo(index)
    void gameRound
  }
  function answer(country: Country) {
    if (wrong || retryWait) return
    if (country.id !== question.id) { setMistakes((n) => n + 1); setWrong(true); setRetryWait(true); return }
    if (questionNo < 4) { loadQuestion(questionNo + 1, round); return }
    const total = Date.now() - startedAt; setElapsed(total); setScreen('result')
    if (round === 0) { const next = loops + 1; setLoops(next); localStorage.setItem('wg-loops', String(next)) }
  }
  function refreshGame() {
    const entered = code.trim()
    if (entered === countries[0].code) { setRound(1); setNotice(''); setCode(''); setScreen('chat'); return }
    if (countries.some((c) => c.code === entered)) { setNotice(''); setCode(''); setScreen('forbidden'); return }
    setCode(''); setNotice('???????????????????')
    window.setTimeout(() => { setRound(0); setNotice(''); setScreen('home') }, 450)
  }
  function submitSignal(event: React.FormEvent) {
    event.preventDefault()
    if (!chatInput.trim()) return
    setReply('6290'); setChatInput('')
  }
  function returnToChat() {
    if (reply === '6290') { setAwakened(true); localStorage.setItem('wg-awakened', 'true'); setRound(1) }
    setScreen('chat')
  }
  async function shareResult() {
    const label = round === 1 ? 'BAD END' : 'GOOD END'
    const text = 'WORLD GUESSR ? ' + label + '\n5???? / ' + formatTime(elapsed) + '\n' + mistakes + '????'
    try {
      if (navigator.share) await navigator.share({ title: 'WORLD GUESSR', text, url: location.href })
      else { await navigator.clipboard.writeText(text + '\n' + location.href); setCopied(true); window.setTimeout(() => setCopied(false), 1800) }
    } catch { /* share sheet dismissed */ }
  }

  return <main className={'app ' + (awakened ? 'awakened' : '')}>
    <div className="grain" aria-hidden="true" />
    {screen !== 'chat' && <>
      <header className="topbar">
        <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); setScreen('home') }}><span className="brand-mark"><Crosshair size={17}/></span><span>FIELD ARCHIVE <i>/</i> 00?19</span></a>
        <div className="top-status"><span className="live-dot" /> ARCHIVE {awakened ? 'RESTORED' : 'CORRUPTED'} <span className="top-sep">?</span> <span className="mono">REC {recordId}</span></div>
        <div className="top-right"><span className="locale">JA / EN</span><span className="top-icon"><Radio size={15}/></span></div>
      </header>
      {!awakened && screen === 'result' && <aside className="refresh-dock"><button className="refresh-button" onClick={() => startGame(0)} title="もう一度"><RefreshCw size={15}/><span>もう一度</span></button><span className="code-separator">/</span><input aria-label="記録コード" inputMode="numeric" maxLength={4} placeholder="----" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter') refreshGame() }}/><button className="refresh-submit" onClick={refreshGame} aria-label="コードを送信"><ArrowRight size={15}/></button>{notice && <span className="refresh-notice">{notice}</span>}</aside>}      {!awakened && (screen === 'result' || loops > 0) && <aside className="refresh-dock"><button className="refresh-button" onClick={refreshGame} title="?????"><RefreshCw size={15}/><span>??</span></button><span className="code-separator">/</span><input aria-label="?????" inputMode="numeric" maxLength={4} placeholder="----" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter') refreshGame() }}/><button className="refresh-submit" onClick={refreshGame} aria-label="??????"><ArrowRight size={15}/></button>{notice && <span className="refresh-notice">{notice}</span>}</aside>}
+      {screen === 'result' && !awakened && <aside className="refresh-dock"><button className="refresh-button" onClick={() => startGame(0)} title="????"><RefreshCw size={15}/><span>????</span></button><span className="code-separator">/</span><input aria-label="?????" inputMode="numeric" maxLength={4} placeholder="----" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter') refreshGame() }}/><button className="refresh-submit" onClick={refreshGame} aria-label="??????"><ArrowRight size={15}/></button>{notice && <span className="refresh-notice">{notice}</span>}</aside>}
    </>}

    {screen === 'home' && <section className="home-screen">
      <div className="home-meta"><span><span className="live-dot"/> ARCHIVE ACCESSIBLE</span><span className="mono">CENTRAL ASIA / 20XX</span></div>
      <div className="hero-grid">
        <div className="hero-copy"><div className="eyebrow"><span>FIELD REPORT</span><span className="eyebrow-line"/><span>? 00{awakened ? '2' : '1'}</span></div>
          <div className="hero-title-wrap"><p className="pre-title">THE WORLD HAS CHANGED.</p><h1>{awakened ? <>WORLD<br/><em>GUESSR</em></> : <>DEKADANS<br/><em>GUESSR</em></>}</h1><span className="title-index">{awakened ? 'W.G / 02' : 'D.G / 01'}</span></div>
          <p className="hero-description">{awakened ? '????????????????????????' : '????????????\n??????????????????'}</p>
          <button className="start-button" onClick={() => startGame(round)}><span className="start-icon"><ArrowRight size={19}/></span><span className="start-label"><b>???????</b><small>START FIELD SURVEY</small></span><span className="start-count">01 <i>?</i> 05</span></button>
          <div className="hero-foot"><span><Clock3 size={13}/> 5 LOCATIONS</span><span>?</span><span>NO MAP. NO MERCY.</span></div>
        </div>
        <div className="hero-visual"><div className="visual-top"><span>FIG. 01 ? {awakened ? 'RESTORED IMAGE' : 'RECOVERED IMAGE'}</span><span>00:00:00:00</span></div><div className="visual-frame"><img src={awakened ? './??/00.jpg' : './??/00d.jpg'} alt="?????????????"/><div className="scanline"/><div className="visual-target"><span/><span/><span/><span/></div><div className="image-caption"><small>ARCHIVE REF.</small><b>KZ / 00-{awakened ? 'RESTORED' : 'UNKNOWN'}</b></div><span className="visual-corner tl"/><span className="visual-corner br"/></div><div className="visual-bottom"><span><span className="live-dot"/> SIGNAL FOUND</span><span className="mono">43? 14' N &nbsp; 76? 56' E</span></div><div className="visual-stamp">EVIDENCE<br/>DO NOT<br/>DISCARD</div></div>
      </div>
      <div className="home-lower"><span>INTERNATIONAL ARCHIVE OF THE POST-COLLAPSE WORLD</span><span>EST. 20XX <b>?</b> ALL RECORDS SUBJECT TO ALTERATION</span><span className="scroll-cue">SCROLL TO OBSERVE <ArrowDown size={12}/></span></div>
      <div className="home-watermark">KZ<span>00</span></div>
    </section>}

    {screen === 'playing' && <section className="play-screen">
      <div className="play-header"><div className="eyebrow"><span>FIELD SURVEY</span><span className="eyebrow-line"/><span>LIVE TRANSMISSION</span></div><div className="play-timer"><Clock3 size={15}/><span>{formatTime(currentElapsed)}</span></div></div>
      <div className="play-body"><div className="photo-column"><div className="photo-heading"><div><span className="small-label">RECOVERED IMAGE</span><h2>???? <span>?</span> {String(questionNo + 1).padStart(2, '0')}</h2></div><span className="photo-ref mono">REF. {question.id} / {recordId}</span></div><div className={'photo-card ' + (wrong ? 'photo-error' : '')}><img src={'./??/' + question.id + (awakened ? (question.id === '00' ? 'd' : '') : (question.id === '00' ? '' : 'd')) + '.jpg'} alt={'????????? ' + (questionNo + 1)} key={question.id + '-' + awakened}/><div className="photo-vignette"/><div className="photo-hud"><span>IMAGE RECOVERY: {awakened && question.id !== '00' ? '100' : '07'}%</span><span>CAM 0{questionNo + 1} / ARCHIVE KZ</span></div><div className="photo-crosshair"><i/><i/><i/><i/></div><div className="photo-coords">UNKNOWN<br/>LAT --.----<br/>LON --.----</div><div className="photo-stamp-small">{wrong ? 'SIGNAL LOST' : 'CLASSIFIED'}</div></div><div className="photo-footer"><span><span className="live-dot"/> IMAGE STREAM STABLE</span><span>20 YEARS AGO / ?</span></div></div>
        <div className="answer-column"><div className="question-count"><span>QUESTION</span><div>{String(questionNo + 1).padStart(2, '0')}<i>/</i>05</div></div><div className="answer-heading"><span className="small-label">IDENTIFY THE LOCATION</span><h2>?????<br/>?????????</h2><p>??????????????????</p></div><div className="choice-list">{choices.map((c, i) => <button key={c.id} className="choice" disabled={wrong || retryWait} onClick={() => answer(c)}><span className="choice-key">0{i + 1}</span><span className="choice-name">{c.name}</span><span className="choice-arrow"><ArrowUpRight size={15}/></span></button>)}</div><div className={'answer-status ' + (wrong ? 'is-wrong' : '')}><span className="status-symbol">{wrong ? <X size={15}/> : <Crosshair size={14}/>}</span><span>{retryWait ? 'LOCATION NOT CONFIRMED ? RETRY IN A MOMENT' : wrong ? 'RECALIBRATING SIGNAL?' : 'AWAITING YOUR IDENTIFICATION'}</span></div><div className="answer-note"><ShieldAlert size={14}/><span>???????????????????????????????</span></div></div></div>
      <div className="play-bottom"><span><Terminal size={13}/> ARCHIVE TERMINAL / FIELD NODE 00</span><span>CONNECTION <b>?</b> ENCRYPTED</span><span className="mono">ERRORS: {String(mistakes).padStart(2, '0')}</span></div>
    </section>}

    {screen === 'result' && <section className="result-screen"><div className="result-orbit"><span/><span/><Globe2 size={32}/></div><div className="eyebrow"><span>FIELD REPORT COMPLETE</span><span className="eyebrow-line"/><span>TRANSMISSION ENDED</span></div><p className="result-kicker">{round === 0 ? 'GOOD END / ARCHIVE LOGGED' : 'BAD END / WORLD RESTORED'}</p><h1>{round === 0 ? <>SURVEY<br/><em>COMPLETE.</em></> : <>THE WORLD<br/><em>REMAINS.</em></>}</h1><p className="result-copy">{round === 0 ? '????????????????????????????????????' : '???????????????????????????????'}</p><div className="result-stats"><div><span>ELAPSED TIME</span><b>{formatTime(elapsed)}</b></div><div><span>LOCATIONS FOUND</span><b>05 <i>/ 05</i></b></div><div><span>FALSE SIGNALS</span><b>{String(mistakes).padStart(2, '0')}</b></div></div>{round === 1 && <div className="epilogue"><span>AFTERWORD / UNKNOWN</span><p>????????????????????????????????????<br/>?????????????????????? unknown</p></div>}<div className="result-actions"><button className="start-button" onClick={shareResult}><span className="start-icon">{copied ? <Check size={18}/> : <Share2 size={17}/>}</span><span className="start-label"><b>{copied ? '???????' : '???????'}</b><small>{copied ? 'COPIED TO CLIPBOARD' : 'SHARE FIELD REPORT'}</small></span><span className="start-count"><Copy size={15}/></span></button><button className="return-button" onClick={() => setScreen('home')}><ArrowRight size={15}/> ????????</button></div><div className="result-seal"><Skull size={22}/><span>RECORD<br/>SEALED</span></div></section>}

    {screen === 'forbidden' && <section className="forbidden-screen"><div className="forbidden-icon"><ShieldAlert size={29}/></div><div className="eyebrow"><span>ACCESS CONTROL</span><span className="eyebrow-line"/><span>REQUEST DENIED</span></div><h1>FORBIDDEN<span>.</span></h1><p>????????????????????</p><div className="forbidden-code">ERROR 403 <i>/</i> UNKNOWN ARCHIVE KEY</div><button className="return-button" onClick={() => setScreen('home')}><ArrowRight size={15}/> ????????</button></section>}

    {screen === 'chat' && <section className="chat-screen"><header className="chat-top"><button className="chat-brand" onClick={() => setScreen('home')}><span className="brand-mark"><Crosshair size={16}/></span><span>DEKADANS <b>///</b> PRIVATE CHANNEL</span></button><span className="chat-encryption"><span className="live-dot"/> END-TO-END ENCRYPTED</span><span className="mono">NODE 00:6290</span></header><div className="chat-body"><div className="chat-date"><span/> CONNECTION ESTABLISHED <span/></div><div className="system-message"><span className="system-icon"><Radio size={14}/></span><div><b>UNKNOWN</b><small>UNKNOWN USER ? 20XX/09/14 03:17</small><p>???????????????????????????????????</p><p>???????????????????????????????????????????????????????</p><p>????????????????????????????????????????????????????</p><p>?????????URL??????????????????????</p><div className="signal-link"><span className="link-icon"><ArrowUpRight size={16}/></span><div><small>SECURE ACCESS POINT</small><b>signal.html <span>?</span></b><i>LOCAL ARCHIVE NODE / DECOY ADDRESS</i></div><a href={TARGET_URL} aria-label="???????"><ArrowUpRight size={15}/></a></div><div className="secret-string"><div><span>AUTHORIZATION KEY</span><button onClick={async () => { await navigator.clipboard.writeText(SECRET); setCopied(true); window.setTimeout(() => setCopied(false), 1400) }}>{copied ? <Check size={13}/> : <Copy size={13}/>} {copied ? 'COPIED' : 'COPY'}</button></div><code>{SECRET}</code></div><small className="message-time">03:18 <span>??</span></small></div></div>{reply && <div className="system-message reply-message"><span className="system-icon"><Radio size={14}/></span><div><b>UNKNOWN</b><small>UNKNOWN USER ? 20XX/09/14 03:21</small><p>?????????????????????????????????????????????????????????????</p><p className="reply-code-label">RESPONSE KEY <strong>{reply}</strong></p><small className="message-time">03:21 <span>??</span></small></div></div>}<div className="chat-date"><span/> {reply ? 'END OF TRANSMISSION' : '1 NEW MESSAGE'} <span/></div></div><form className="chat-compose" onSubmit={submitSignal}><span className="compose-lock"><Terminal size={15}/></span><input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="????????????????" disabled/><button disabled aria-label="??"><ArrowRight size={17}/></button></form><div className="chat-footer"><span>THIS CHANNEL IS MONITORED BY NO ONE.</span><span>LOCATION: UNKNOWN <i>?</i> ID: {recordId}</span></div><button className="chat-back" onClick={returnToChat}><ArrowRight size={14}/> {reply ? 'WORLD GUESSR ?????' : '????????'}</button></section>}

    <footer className="global-footer"><span>DEKADANS GUESSR <i>?</i> 20XX</span><span>AN INTERACTIVE FICTION / NO PLACE IS SAFE</span><span>REV. 01.04 <b>?</b></span></footer>
  </main>
}

