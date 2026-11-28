import {afterEach,describe,expect,it,vi} from 'vitest';
import {SCENE_KEY,addSceneEvent,assessScene,freshScene,missingRanges,readScene,readSceneEntry,restartScene,sceneSample,sceneTrace,signalAt,submitScene,type SceneProgress} from './fhr-scene';
describe('床邊觀察情境',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('所有視圖可從相同病例與時間重現數值，人物收緊與宮縮對齊',()=>{
  const trace=sceneTrace('room-a'),peak=trace.contractions[0].bottom[0];
  expect(sceneSample('room-a',peak)).toEqual(sceneSample('room-a',peak));
  expect(sceneSample('room-a',peak).contraction).toBeCloseTo(1);
  expect(sceneSample('room-a',0).contraction).toBe(0);
 });
 it('接觸遺失留下真實時間空缺，修正探頭不改原始波形，也不回填空缺',()=>{
  let p=freshScene();const before=sceneSample(p.caseId,140);
  expect(signalAt(p,114)).toBe(true);expect(signalAt(p,115)).toBe(false);
  expect(signalAt(p,420)).toBe(false);expect(missingRanges(p).some(([a,b])=>420>=a&&420<b)).toBe(true);
  p=addSceneEvent(p,'probe',150);
  expect(signalAt(p,140)).toBe(false);expect(signalAt(p,150)).toBe(true);
  expect(missingRanges(p)).toEqual([[115,150]]);expect(sceneSample(p.caseId,140)).toEqual(before);
  expect(addSceneEvent(p,'probe',160)).toBe(p);
 });
 it('紀錄宮縮必須成對且依秒數判定，完整觀察後才串連各項技能',()=>{
  let p=freshScene();const c=sceneTrace(p.caseId).contractions[0];
  expect(addSceneEvent(p,'end-contraction',c.end)).toBe(p);
  p=addSceneEvent(p,'start-contraction',c.start+8);
  expect(addSceneEvent(p,'start-contraction',c.start+9)).toBe(p);
  p=addSceneEvent(p,'end-contraction',c.end-8);
  p=addSceneEvent(p,'ask',110);p=addSceneEvent(p,'pulse',112);p=addSceneEvent(p,'probe',150);
  p={...p,time:420,choice:'late'};
  expect(assessScene(p).correct).toBe(true);
  expect(assessScene({...p,time:40}).sufficient).toBe(false);
  expect(assessScene({...p,choice:'early'})).toMatchObject({typeCorrect:false,intervalCorrect:true,asked:true,pulseChecked:true});
 });
 it('首次判讀不能重複提交，重練保留歷次快照',()=>{
  const p=submitScene({...freshScene(),time:420,choice:'early'});
  expect(p.attempts).toHaveLength(1);expect(submitScene(p)).toBe(p);
  expect(addSceneEvent(p,'ask',420)).toBe(p);
  let retry=restartScene(p);expect(retry.events).toEqual([]);expect(retry.attempts).toHaveLength(1);
  retry=submitScene({...retry,time:420,choice:'late'});
  expect(retry.attempts.map(a=>a.choice)).toEqual(['early','late']);
  expect(retry.attempts[0].events).not.toBe(retry.events);
 });
 it('拒絕無效時間與損壞儲存，保留的草稿不能自動恢復播放',()=>{
  const p=freshScene();for(const t of [NaN,Infinity,-1,421])expect(addSceneEvent(p,'ask',t)).toBe(p);
  vi.stubGlobal('localStorage',{getItem:(key:string)=>key===SCENE_KEY?'invalid':null});expect(readScene().time).toBe(0);
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({...p,time:150,events:[{id:'ok',kind:'ask',time:100,text:'已詢問'},{id:'bad',kind:'pulse',time:151,text:'未發生'}]})});
  const restored=readScene();expect(restored.time).toBe(150);expect(restored.events.map(e=>e.id)).toEqual(['ok']);expect('running' in restored).toBe(false);
 });
 it('情境 C 後段持續低心率，訊號沒有遺失，須觀察持續時間並判讀延長減速',()=>{
  let p=restartScene(freshScene(),'room-c');const trace=sceneTrace(p.caseId),low=trace.persistentLow!;
  const c=trace.contractions[0];p=addSceneEvent(p,'start-contraction',c.start);p=addSceneEvent(p,'end-contraction',c.end);p=addSceneEvent(p,'ask',110);p=addSceneEvent(p,'pulse',112);
  const early={...p,time:low.start+119,choice:'prolonged' as const};expect(assessScene(early).sufficient).toBe(false);expect(submitScene(early)).toBe(early);
  p={...p,time:420,choice:'prolonged'};expect(assessScene(p).correct).toBe(true);expect(assessScene({...p,choice:'variable'}).typeCorrect).toBe(false);
  expect(sceneSample('room-c',420).fhr).toBeLessThan(100);expect(signalAt(p,420)).toBe(true);expect(missingRanges(p)).toEqual([]);
  const submitted=submitScene(p);expect(submitted.attempts[0]).toMatchObject({traceVersion:'persistent-low-1',choice:'prolonged',correct:true});
 });
 it('舊情境 C 的結果保留為舊版快照，已提交的舊波形不會冒充新版完成',()=>{
  const current=submitScene({...restartScene(freshScene(),'room-c'),time:420,choice:'prolonged'});
  const old={...current,version:'fhr-room-1',choice:'variable',attempts:current.attempts.map(a=>({...a,traceVersion:undefined,choice:'variable',correct:true}))};
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(old)});
  const restored=readScene();expect(restored).toMatchObject({caseId:'room-c',time:0,submitted:false,choice:null});
  expect(restored.events).toEqual([]);expect(restored.attempts[0]).toMatchObject({choice:'variable',correct:true,traceVersion:'transient-1'});
 });
 it('明確情境連結可開啟 C，相同情境重新整理保留進度，不自動播放',()=>{
  const p={...freshScene(),time:150};vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(p)});
  expect(readSceneEntry('?case=room-c')).toMatchObject({caseId:'room-c',time:0});
  expect(readSceneEntry('?case=room-a')).toMatchObject({caseId:'room-a',time:150});
  const c={...restartScene(p,'room-c'),time:350};vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(c)});
  expect(readSceneEntry('?case=room-c').time).toBe(350);
 });
});
