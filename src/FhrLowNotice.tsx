import {persistentLowStatus,timeLabel,type TraceCase} from './fhr';
import './fhr-low.css';

export default function FhrLowNotice({trace,time,summary=false}:{trace:TraceCase;time:number;summary?:boolean}){
 const status=persistentLowStatus(trace,time);
 if(!status)return null;
 return <section className="fhr-low-notice" aria-label="持續低心率觀察"><div><strong>{summary?'後段持續低心率／延長減速':status.heading}</strong><span>{summary?`至 ${timeLabel(trace.duration)}，下降已持續 ${timeLabel(status.seconds)}`:`自下降起 ${timeLabel(status.seconds)} · 至目前未恢復`}</span></div><p>{status.detail}</p><small>此處為教學情境；低於 100 bpm 不等於直接決定剖腹。</small></section>;
}
