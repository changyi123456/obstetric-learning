import {describe,it,expect} from 'vitest';
import {checkOrder,checkStage,newBirthProgress,practiceTime,readBirth,sampleBirth,birthAnatomyAt,submitOrder,submitStage} from './birth';
describe('分娩機轉動作契約',()=>{
  it('七段的邊界姿態連續且不超過合法時間範圍',()=>{for(let i=1;i<7;i++){const a=sampleBirth(i-1e-6),b=sampleBirth(i+1e-6);a.position.forEach((v,j)=>expect(Math.abs(v-b.position[j])).toBeLessThan(.00001));expect(Math.abs(a.headYaw-b.headYaw)).toBeLessThan(.0001);}expect(practiceTime(4,-100,0)).toBe(4);expect(practiceTime(6,100,100)).toBe(7);});
  it('復位先解除頭肩相對旋轉，再由肩部轉向帶動外轉',()=>{expect(sampleBirth(5).headYaw).toBe(-45);expect(sampleBirth(5.5).headYaw).toBe(0);expect(sampleBirth(5.5).bodyYaw).toBe(45);expect(sampleBirth(6).bodyYaw).toBe(90);expect(practiceTime(5,0,100)).toBe(5);});
  it('錯方向、未完成與兩段未完成分別回饋',()=>{expect(checkStage(0,-20,0).message).toContain('方向相反');expect(checkStage(2,40,0).correct).toBe(false);expect(checkStage(5,100,0).message).toContain('肩部');expect(checkStage(6,100,0).message).toContain('後肩');expect(checkStage(6,100,100).correct).toBe(true);});
  it('示範和重複提交不算操作完成，重試保留首次結果',()=>{let p=newBirthProgress();p.cursor=7;expect(p.completed).toEqual([]);p.mode='practice';p.primary=-20;p=submitStage(p);expect(submitStage(p)).toBe(p);p={...p,submitted:false,primary:100};p=submitStage(p);expect(p.attempts.map(a=>a.correct)).toEqual([false,true]);expect(p.completed).toEqual([0]);});
  it('排序必須七種各一次，無空缺；同一輪只記一次',()=>{expect(checkOrder([0,1,2]).valid).toBe(false);expect(checkOrder([0,0,2,3,4,5,6]).valid).toBe(false);let p=newBirthProgress();p.order=[0,1,2,3,4,6,5];p=submitOrder(p);expect(p.orderHistory[0].matches).toBe(5);expect(submitOrder(p)).toBe(p);p={...p,orderSubmitted:false,order:[0,1,2,3,4,5,6]};expect(submitOrder(p).orderHistory.map(a=>a.correct)).toEqual([false,true]);});
  it('新模組保存與胎位模組分離，拒絕毀損或不相容資料',()=>{const p={...newBirthProgress(),stage:5,primary:100,secondary:30};expect(readBirth({getItem:()=>JSON.stringify(p)})).toEqual(p);expect(readBirth({getItem:()=>'{'}).stage).toBe(0);expect(readBirth({getItem:()=>JSON.stringify({...p,version:'bad'})}).stage).toBe(0);expect(readBirth({getItem:()=>JSON.stringify({...p,order:[1,1]})}).order).toEqual([]);});
});

describe('解剖關係與改版紀錄',()=>{
 it('固定階段的雙頂徑兩端跨過同一入口平面',()=>{
  const above=birthAnatomyAt(1).inletDistances,engaged=birthAnatomyAt(2).inletDistances;
  expect(above.every(d=>d>0)).toBe(true);expect(engaged.every(d=>d<0)).toBe(true);
 });
 it('屈曲縮短下巴至胸部的距離，伸展沿出口往前繞行',()=>{
  const distance=(t:number)=>{const a=birthAnatomyAt(t);return Math.hypot(...a.chin.map((x,i)=>x-a.chest[i]));};
  expect(distance(3)).toBeLessThan(distance(2));
  expect(sampleBirth(5).headPitch).toBeLessThan(sampleBirth(4).headPitch);
  expect(sampleBirth(5).position[2]-sampleBirth(4).position[2]).toBeGreaterThan(.3);
  expect(sampleBirth(5).position[1]).toBeLessThan(sampleBirth(4).position[1]);
 });
 it('肩部完成內轉時軀幹尚未跟著一起旋轉',()=>{
  expect(sampleBirth(6).bodyYaw).toBe(90);expect(sampleBirth(6).trunkYaw).toBeLessThan(sampleBirth(6).bodyYaw-20);
  expect(sampleBirth(6.65).trunkYaw).toBe(90);
 });
 it('舊版已完成作答保留下載但不冒充新版完成，且只轉換一次',()=>{
  const old={...newBirthProgress(),version:'birth-1',mode:'practice',primary:100,submitted:true,completed:[0],attempts:[{id:'original',stage:0,primary:100,secondary:0,correct:true,hinted:false,at:'2026-10-15'}]};
  const restored=readBirth({getItem:()=>JSON.stringify(old)});
  expect(restored.completed).toEqual([]);expect(restored.attempts).toEqual([]);expect(restored.submitted).toBe(false);
  expect(restored.previousAttempts).toEqual(old.attempts);expect(restored.legacy).toBe(true);
  expect(readBirth({getItem:()=>JSON.stringify(restored)})).toEqual(restored);
 });
});

describe('產道出口與前後肩',()=>{
 it('前肩操作終點是前肩先通過，後肩仍位於出口內側',()=>{
  const t=practiceTime(6,100,0),a=birthAnatomyAt(t),front=a.shoulders[0][2]>a.shoulders[1][2]?0:1;
  expect(a.outletShoulderDistances[front]).toBeGreaterThan(0);
  expect(a.outletShoulderDistances[1-front]).toBeLessThan(0);
  expect(birthAnatomyAt(6.65).outletShoulderDistances.every(d=>d>0)).toBe(true);
 });
 it('軀幹轉向逐漸跟進，不在產道內來回扭轉',()=>{
  let last=sampleBirth(5.5).trunkYaw;for(let t=5.5;t<=6.65;t+=.01){const yaw=sampleBirth(t).trunkYaw;expect(yaw).toBeGreaterThanOrEqual(last-1e-8);last=yaw;}
 });
});
