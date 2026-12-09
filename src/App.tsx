import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Check, CheckCircle2, CircleHelp, RotateCcw, Trash2, X, BookOpen, Download, Home, Expand, Compass } from 'lucide-react';
import { POSITIONS, LESSONS, getPosition, validateAnswer, explainAnswer, type PoseCode, type LearningMode } from './positions';
import { STORAGE_KEY, readProgress, newProgress, beginRound, submitAttempt, nextQuestion } from './storage';
import { MODULES, resolveModule } from './modules';
import {hasCurrentEntry,moduleHref,ENTRY_RETIRED_ON,ENTRY_REVISION} from './entry';
const FhrModule=lazy(()=>import('./FhrExperience'));
const BirthModule=lazy(()=>import('./BirthModule'));
const AnatomyViewer=lazy(()=>import('./AnatomyViewer'));
const query=new URLSearchParams(location.search);
const requestedModule=query.get('module');
const initialModule=resolveModule(requestedModule);

function LetterBreakdown({pose}:{pose:PoseCode}) {
  const p=getPosition(pose);
  return <div className="letter-breakdown">{pose.length===3?<><div><strong>{pose[0]}</strong><b>{p.side}</b><span>母體{p.side}側</span></div><div><strong>O</strong><b>枕部</b><span>以枕部為指標</span></div><div><strong>{pose[2]}</strong><b>{p.direction}</b><span>枕部朝{p.direction}方</span></div></>:<><div><strong>O</strong><b>枕部</b><span>以枕部為指標</span></div><div><strong>{pose[1]}</strong><b>正{p.direction}</b><span>正{p.direction}方補充教學</span></div></>}</div>;
}

export default function App(){
  return hasCurrentEntry(location.search)?<LearningApp/>:<RetiredEntry/>;
}

function RetiredEntry(){
  useEffect(()=>{document.title='此連結已停用｜產科學習室';},[]);
  return <main className="retired-entry" aria-labelledby="retired-entry-title"><p className="retired-entry-brand">產科學習室</p><h1 id="retired-entry-title">此連結已停用</h1><p>舊版 QR code 與練習網址已停用。<br/>請使用教師重新提供的新版 QR code。</p><p className="retired-entry-date">停用日期：{ENTRY_RETIRED_ON}</p></main>;
}

function LearningApp(){
  useEffect(()=>{if(requestedModule!==null&&requestedModule!==initialModule){const url=new URL(location.href);url.searchParams.set('module',initialModule);history.replaceState(null,'',url);}},[]);
  const [progress,setProgress]=useState(readProgress);
  const [opacity,setOpacity]=useState(.7);
  const [labels,setLabels]=useState(true);
  const [answer,setAnswer]=useState('');
  const [inputError,setInputError]=useState('');
  const [savingError,setSavingError]=useState(false);
  const [dialog,setDialog]=useState<'clear'|'credits'|null>(null);
  const [showHome,setShowHome]=useState(initialModule==='all'||!MODULES.some(m=>m.id===initialModule));
  const [activeModule,setActiveModule]=useState(initialModule);
  const [pendingModule,setPendingModule]=useState<string|null>(MODULES.some(m=>m.id===initialModule&&!m.available)?initialModule:null);
  useEffect(()=>{document.title=`${MODULES.find(m=>m.id===activeModule)?.name??'教學模組'}｜產科學習室`;},[activeModule]);
  const [storageReady,setStorageReady]=useState(false);
  const [modelReady,setModelReady]=useState(false);
  const dialogRef=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if(storageReady)return;setStorageReady(true);},[storageReady]);
  useEffect(()=>{if(!storageReady)return;try{localStorage.setItem(STORAGE_KEY,JSON.stringify(progress));setSavingError(false);}catch{setSavingError(true);}},[progress,storageReady]);
  useEffect(()=>{if(dialog)dialogRef.current?.showModal();else dialogRef.current?.close();},[dialog]);
  const mode=progress.mode, lesson=LESSONS[progress.lesson];
  const pose=mode==='quiz'&&progress.round.length?progress.round[progress.index]:progress.pose;
  const current=getPosition(pose);
  const roundAttempts=progress.attempts.filter(a=>a.id.startsWith(progress.roundId));
  const answeredQuestions=new Set(roundAttempts.map(a=>a.question));
  const firstAttempts=[...answeredQuestions].map(i=>roundAttempts.find(a=>a.question===i)!);
  const roundCorrect=firstAttempts.filter(a=>a.correct).length;
  const retryCount=roundAttempts.length-answeredQuestions.size;
  function selectMode(next:LearningMode){setAnswer('');setInputError('');setProgress(p=>next==='quiz'?(p.round.length&&!p.complete?{...p,mode:'quiz'}:beginRound(p)):{...p,mode:next});}
  function selectPose(next:PoseCode){setProgress(p=>({...p,pose:next,visited:p.visited.includes(next)?p.visited:[...p.visited,next]}));}
  function submit(e:React.FormEvent){e.preventDefault();if(progress.submitted)return;const value=validateAnswer(answer);if(!value){setInputError('請填寫有效的三字母枕位代號，例如 LOA。OA、OP 是補充內容。');return;}setInputError('');setProgress(p=>submitAttempt(p,value));}
  function next(){setAnswer('');setInputError('');setProgress(nextQuestion);}
  function navigateModule(id:string){setActiveModule(id);const url=new URL(location.href);url.searchParams.set('module',id);url.searchParams.set('entry',ENTRY_REVISION);history.replaceState(null,'',url);setShowHome(id==='all');setPendingModule(id!=='all'&&!MODULES.some(m=>m.id===id&&m.available)?id:null);}
  function clear(){try{localStorage.removeItem(STORAGE_KEY);setProgress(newProgress());setAnswer('');setInputError('');setDialog(null);}catch{setSavingError(true);setDialog(null);}}
  function downloadSummary(){const data={title:'胎位辨識練習摘要',exportedAt:new Date().toISOString(),lessonCompleted:progress.lessonCompleted,visited:progress.visited,attempts:progress.attempts};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='胎位辨識練習摘要.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

  return <>
    <header className="site-header"><a className="brand" href={moduleHref('all')} onClick={e=>{e.preventDefault();navigateModule('all');}}><span className="brand-line"/>產科學習室</a><nav aria-label="教學模組">{MODULES.map(m=><button className={!showHome&&activeModule===m.id?'active':''} key={m.id} onClick={()=>navigateModule(m.id)}>{m.name}{!m.available&&<span className="sr-only">，後續製作</span>}</button>)}</nav><button className="icon-button home-button" aria-label="所有模組" onClick={()=>navigateModule('all')}><Home size={19}/></button></header>
    {showHome||pendingModule?<main className="module-index"><div className="index-heading"><h1>{pendingModule?MODULES.find(m=>m.id===pendingModule)?.name:'選擇學習主題'}</h1><p>{pendingModule?'這個模組將於後續階段製作。你現在可以先練習胎位辨識。':'從空間方向到監測判讀，依照自己的步調逐步練習。'}</p></div><div className="module-list">{MODULES.map((m,i)=><a key={m.id} href={moduleHref(m.id)} className={!m.available?'module-row future':'module-row'} onClick={e=>{e.preventDefault();navigateModule(m.id);}}><span className="module-number">0{i+1}</span><div><h2>{m.name}</h2><p>{m.subtitle}</p></div><span>{m.available?'開始學習':'後續製作'}</span><ArrowRight size={20}/></a>)}</div><p className="index-note">三個產科技能模組 · 教學試用版</p></main>:activeModule==='fetal-heart-rate'?<Suspense fallback={<main className="learning-app">正在準備胎心率教學…</main>}><FhrModule/></Suspense>:activeModule==='birth-mechanism'?<Suspense fallback={<main className="learning-app">正在準備分娩機轉教學…</main>}><BirthModule onCredits={()=>setDialog('credits')}/></Suspense>:<main className="learning-app">
      <div className="page-heading"><div><h1>胎位辨識</h1><p>轉動視角，理解胎兒與骨盆的方向關係。</p></div><button className="text-button" onClick={()=>setDialog('clear')}><Trash2 size={15}/>清除紀錄</button></div>
      <div className="learning-grid">
        <section className="visual-column" aria-label="胎位互動教學">
          <div className="mode-tabs" role="tablist" aria-label="學習模式">{([{id:'lesson',text:'示範教學'},{id:'explore',text:'自由探索'},{id:'quiz',text:'自我測驗'}] as const).map(m=><button key={m.id} role="tab" aria-selected={mode===m.id} onClick={()=>selectMode(m.id)}>{m.text}{m.id==='lesson'&&progress.lessonCompleted&&<Check size={15}/>}</button>)}</div>
          <div className="viewer-wrap"><Suspense fallback={<div className="viewer-skeleton">正在準備觀察區…</div>}><AnatomyViewer pose={pose} showLabels={labels} opacity={opacity} showOcciput={mode!=='quiz'||!!progress.submitted} onReady={setModelReady}/></Suspense>
            <div className="model-controls"><label className="opacity-control"><span>骨盆不透明度</span><input aria-label="骨盆不透明度" type="range" min="15" max="100" value={Math.round(opacity*100)} onChange={e=>setOpacity(Number(e.target.value)/100)}/><output>{Math.round(opacity*100)}%</output></label><label className="label-toggle"><span>方向標註</span><input type="checkbox" checked={labels} onChange={e=>setLabels(e.target.checked)}/><span className="switch" aria-hidden="true"/></label></div>
          </div>
          {mode!=='quiz'?<><div className="pose-options" aria-label="選擇胎位">{POSITIONS.map(p=><button key={p.code} aria-pressed={progress.pose===p.code} className={progress.pose===p.code?'selected':''} onClick={()=>selectPose(p.code)}><strong>{p.code}</strong><span>{p.name}</span></button>)}</div><div className="supplement"><span>補充教學</span>{(['OA','OP'] as const).map(code=><button key={code} aria-pressed={progress.pose===code} className={progress.pose===code?'selected':''} onClick={()=>selectPose(code)}>{code} {getPosition(code).name}</button>)}<small>不列入三字母測驗</small></div></>:<div className="quiz-strip"><span>第 {progress.index+1} / {progress.round.length} 題</span><div className="quiz-dots" aria-label={`已完成 ${progress.complete?6:progress.index} 題`}>{progress.round.map((_,i)=><span key={i} className={progress.complete||i<progress.index?'done':i===progress.index?'current':''}/>)}</div><span>本輪重試 {retryCount} 次</span></div>}
          <div className="model-footnote"><span>模型為教學示意，方向與姿態供階段核對。</span><button onClick={()=>setDialog('credits')}>模型來源與授權<ArrowRight size={13}/></button></div>
        </section>
        <aside className="instruction-column" aria-label="學習任務與回饋">
          {mode==='lesson'?<><h2>{lesson.title}</h2><p className="instruction-intro">{lesson.text}</p><ol className="lesson-steps">{LESSONS.map((s,i)=><li key={s.focus} className={i===progress.lesson?'current':i<progress.lesson?'finished':''}><button onClick={()=>setProgress(p=>({...p,lesson:i}))}><span className="step-number">{i<progress.lesson?<Check size={18}/>:i+1}</span><span><b>{s.focus}</b><small>{i===0?'先以母體為參考，辨識方向。':i===1?'從胎頭後側找到判讀的指標。':'將位置與朝向轉成三個字母。'}</small></span></button></li>)}</ol><div className="instruction-tip"><Compass size={19}/><p>{lesson.tip}</p></div><div className="example"><h3>以 {progress.pose} 為例 · {current.name}</h3><LetterBreakdown pose={progress.pose}/></div><div className="instruction-actions">{progress.lesson>0&&<button className="secondary compact" onClick={()=>setProgress(p=>({...p,lesson:p.lesson-1}))} aria-label="上一個教學步驟"><ArrowLeft size={18}/></button>}<button className="primary" disabled={!modelReady} onClick={()=>progress.lesson<2?setProgress(p=>({...p,lesson:p.lesson+1})):setProgress(p=>({...p,lessonCompleted:true,mode:'explore'}))}>{progress.lesson<2?'下一步':'開始探索'}<ArrowRight size={18}/></button></div></>:mode==='explore'?<><h2>自由探索六種枕位</h2><p className="instruction-intro">選擇胎位，轉動視角觀察枕部的位置。試著先說出母體方向，再查看字母的意義。</p><div className="current-position"><span>目前觀察</span><h3>{current.name}</h3><LetterBreakdown pose={progress.pose}/></div><div className="instruction-tip"><CircleHelp size={19}/><p>{progress.pose.length===2?'OA、OP 分別指枕部朝正前或正後，屬於補充教學。測驗只出六種三字母枕位。':'切換俯視、正面與側面。攝影機轉動時，胎位代號不會改變。'}</p></div><p className="explore-progress">已觀察 {POSITIONS.filter(p=>progress.visited.includes(p.code)).length} / 6 種枕位</p><button className="primary full" disabled={!modelReady} onClick={()=>{setProgress(p=>beginRound(p));setAnswer('');}}>開始六題測驗<ArrowRight size={18}/></button></>:progress.complete?<><div className="complete-icon"><CheckCircle2 size={34}/></div><h2>完成這一輪練習</h2><p className="instruction-intro">回看第一次判讀與重試結果，再挑選需要加強的方向。</p><div className="result-numbers"><div><strong>{roundCorrect}<small> / 6</small></strong><span>首次判讀正確</span></div><div><strong>{retryCount}</strong><span>重試次數</span></div></div><ul className="result-list">{progress.round.map((code,i)=>{const a=firstAttempts.find(a=>a.question===i);return <li key={i}><span>{i+1}. {getPosition(code).name}</span><b className={a?.correct?'correct':'needs-review'}>{a?.correct?'首次正確':'重點複習'}</b></li>;})}</ul><button className="primary full" onClick={()=>{setProgress(p=>beginRound(p));setAnswer('');}}>再練一輪<RotateCcw size={17}/></button><button className="secondary full" onClick={()=>selectMode('explore')}>回到探索</button><button className="text-button summary-download" onClick={downloadSummary}><Download size={16}/>下載練習摘要</button></>:<><h2>{progress.submitted?'回看判讀依據':'這是什麼胎位？'}</h2><p className="instruction-intro">先觀察胎兒枕部相對母體的位置，再填寫三個英文字母。可切換視角與放大觀察。</p><form className="answer-form" onSubmit={submit}><label htmlFor="pose-answer">胎位代號</label><input id="pose-answer" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="例如 LOA" maxLength={8} value={progress.submitted??answer} disabled={!!progress.submitted} onChange={e=>{setAnswer(e.target.value.toUpperCase());setInputError('');}} aria-describedby={inputError?'answer-error':'answer-hint'}/><small id="answer-hint">L／R + O + A／T／P</small>{inputError&&<p id="answer-error" className="input-error" role="alert">{inputError}</p>}{!progress.submitted&&<button type="submit" disabled={!modelReady} className="primary full">確認答案<ArrowRight size={18}/></button>}</form>{progress.submitted&&<><div className={progress.submitted===pose?'answer-feedback correct-bg':'answer-feedback review-bg'} role="status"><div>{progress.submitted===pose?<CheckCircle2 size={21}/>:<BookOpen size={21}/>}<b>{progress.submitted===pose?'判讀正確':'一起核對方向'}</b></div><p>{explainAnswer(pose as typeof POSITIONS[number]['code'],progress.submitted)}</p></div><LetterBreakdown pose={pose}/><div className="feedback-actions"><button className="secondary" onClick={()=>{setProgress(p=>({...p,submitted:null}));setAnswer('');}}>重試本題</button><button className="primary" onClick={next}>{progress.index===5?'查看摘要':'下一題'}<ArrowRight size={17}/></button></div></>}</>}
          <div className="local-record-status"><span className={savingError?'status-dot error':'status-dot'}/>{savingError?'這次無法保存，請先下載練習摘要。':'練習進度保存在此裝置'}</div>
        </aside>
      </div>
    </main>}
    <footer className="site-footer"><span>產科學習室 · 教學試用版</span><button onClick={()=>setDialog('credits')}>素材來源</button><span>不收集姓名與學號</span></footer>
    <dialog ref={dialogRef} onCancel={()=>setDialog(null)} onClick={e=>{if(e.target===e.currentTarget)setDialog(null);}}><div className="dialog-content"><button className="dialog-close icon-button" aria-label="關閉視窗" onClick={()=>setDialog(null)}><X size={21}/></button>{dialog==='clear'?<><h2>清除此裝置的練習紀錄？</h2><p>會刪除胎位辨識的教學進度、答題結果與重試紀錄。其他裝置的資料不受影響。</p><div className="dialog-actions"><button className="secondary" onClick={()=>setDialog(null)}>保留紀錄</button><button className="danger" onClick={clear}>確定清除</button></div></>:<><h2>模型來源與授權</h2><p><b>骨盆模型</b><br/>改編自 Human Reference Atlas 的女性解剖模型 v1.5，作者 Kristen Browne 與 Heidi Schlehlein（2023）。依 CC BY 4.0 授權，擷取八個骨盆組件並調整方向、比例、表面與材質。</p><a href="https://doi.org/10.48539/HBM352.BTSQ.586" target="_blank" rel="noreferrer">查看女性解剖模型原始資料 ↗</a><p><b>胎兒模型</b><br/>本專案以 Blender 製作的教學示意模型；分娩機轉另有校準出口形態的骨盆教學變體、頭頸及可彎曲軀幹骨架；可編輯來源隨專案保存。模型動作為單一路徑示範，角度、距離與時間不作臨床量測，待內容定稿者核對。</p><p><b>分娩機轉依據</b><br/>依提供的七步驟需求與分娩機轉教材，採下降、固定、屈曲、內轉、伸展、復位／外轉、娩出。以 LOA 示範，復位與外轉分兩段；真實機轉彼此重疊。</p><a href="https://assets.cambridge.org/97811071/58047/excerpt/9781107158047_excerpt.pdf" target="_blank" rel="noreferrer">正常分娩機轉參考資料 ↗</a><p><b>六種胎位依據</b><br/>依提供的「胎位的變化」教學圖例，採母體左右與枕部方向為基準。</p><a href="https://creativecommons.org/licenses/by/4.0/deed.zh-hant" target="_blank" rel="noreferrer">閱讀骨盆模型授權全文 ↗</a><button className="primary full" onClick={()=>setDialog(null)}>回到學習</button></>}</div></dialog>
  </>;
}
