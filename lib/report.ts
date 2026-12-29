import type { Profile } from '../store/profile';
import type { Dose } from '../store/doses';
import type { WeightEntry } from '../store/weights';
import type { CheckIn } from '../store/checkins';

export type ReportInput={meals?:import("./nourish").MealLog[];profile:Profile|null;doses:Dose[];weights:WeightEntry[];checkins:CheckIn[];days:30|90;includeNotes:boolean;now?:Date};
export function escapeHtml(value:unknown):string {
  const entities: Record<string,string> = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  return String(value??'Not recorded').replace(/[&<>"']/g,c=>entities[c]);
}
export function buildAppointmentReport(input:ReportInput):string{
  const now=input.now??new Date(),start=new Date(now);
  start.setHours(0,0,0,0);start.setDate(start.getDate()-input.days+1);
  const day=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const within=(iso:string)=>Date.parse(iso)>=start.getTime()&&Date.parse(iso)<=now.getTime();
  const doses=input.doses.filter(d=>within(d.takenAt)).slice().sort((a,b)=>a.takenAt.localeCompare(b.takenAt));
  const weights=input.weights.filter(w=>within(w.loggedAt)).slice().sort((a,b)=>a.loggedAt.localeCompare(b.loggedAt));
  const checks=input.checkins.filter(c=>c.day>=day(start)&&c.day<=day(now)).slice().sort((a,b)=>a.day.localeCompare(b.day));
  const date=(iso:string)=>new Date(iso).toLocaleString();
  const table=(headers:string[],rows:unknown[][])=>rows.length
    ?'<table><thead><tr>'+headers.map(x=>'<th>'+escapeHtml(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+escapeHtml(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
    :'<p class="muted">No records in this period.</p>';
  const change=weights.length>=2?((weights[weights.length-1].weightLb-weights[0].weightLb).toFixed(1)+' lb'):'Not enough entries';
  const profile=input.profile;
  const counts:Record<string,number>={};
  for(const c of checks)for(const symptom of new Set(c.symptoms))counts[symptom]=(counts[symptom]??0)+1;
  const symptomSummary=Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([s,n])=>escapeHtml(s)+': '+n+' recorded day'+(n===1?'':'s')).join(' · ');
  return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>Appointment journal</title><style>'+
  '@page{size:letter;margin:16mm}*{box-sizing:border-box}body{font:13px -apple-system,BlinkMacSystemFont,Arial,sans-serif;color:#20372e;margin:0;padding:18px;line-height:1.5}h1{font-size:30px;margin:5px 0}h2{font-size:18px;color:#176b55;margin:22px 0 8px;break-after:avoid}p{margin:5px 0 10px}.kicker{font-size:11px;letter-spacing:2px;color:#176b55;font-weight:bold}.muted{color:#58675f}.summary{background:#edf4ed;border:1px solid #d3e4d5;border-radius:10px;padding:12px}.stat{font-size:16px;font-weight:bold}table{border-collapse:collapse;width:100%;font-size:11px;table-layout:fixed}th,td{padding:7px;border-bottom:1px solid #dbe5db;text-align:left;vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap}th{background:#edf4ed}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}.foot{font-size:11px;margin-top:24px;border-top:1px solid #dbe5db;padding-top:8px}@media print{body{padding:0}}'+
  '</style></head><body><div class="kicker">PERSONAL MEDICATION JOURNAL</div><h1>Appointment summary</h1><p class="muted">'+escapeHtml(day(start))+' to '+escapeHtml(day(now))+' · Patient-recorded information</p>'+
  '<div class="summary"><div class="stat">'+doses.length+' dose records · '+weights.length+' weigh-ins · '+checks.length+' check-in days</div><p>Weight change between first and last recorded weigh-ins: '+escapeHtml(change)+'</p><p>'+ (symptomSummary||'No symptom entries recorded in this period.')+'</p></div>'+
  '<h2>Current recorded plan</h2>'+ (profile?'<p>'+escapeHtml(profile.brand)+' · '+escapeHtml(profile.medication)+' · '+escapeHtml(profile.form)+' · '+escapeHtml(profile.doseMg)+' mg · '+escapeHtml(profile.scheduleDay)+'</p>':'<p>No current plan recorded.</p>')+
  '<p class="muted">The current plan may differ from the historical records below.</p>'+
  '<h2>Medication history</h2>'+table(['Recorded time','Medication / brand','Dose (mg)','Form / site'],doses.map(d=>[date(d.takenAt),(d.medication??'Unknown')+' / '+(d.brand??'Unknown'),d.doseMg,(d.form??'Unknown')+' / '+(d.site??'Not recorded')]))+
  '<h2>Weight history</h2>'+table(['Recorded time','Weight (lb)'],weights.map(w=>[date(w.loggedAt),w.weightLb]))+
  '<h2>Daily check-ins</h2>'+table(['Local date','Appetite / energy (1–5)','Symptoms','Water (mL) / protein (g) / waist (cm)','Fiber (g) / kcal / sleep (h) / mood (1–5)',...(input.includeNotes?['Notes']:[])],checks.map(c=>[c.day,(c.appetite??'—')+' / '+(c.energy??'—'),c.symptoms.join(', ')||'None recorded',[c.waterMl,c.proteinG,c.waistCm].map(n=>n??'—').join(' / '),[c.fiberG,c.calories,c.sleepHours,c.mood].map(n=>n??'—').join(' / '),...(input.includeNotes?[c.notes]:[])]))+
  (input.meals?.length?'<h2>Meal journal</h2>'+table(['Day','Meal','Comfort','Energy afterward'],input.meals.filter(m=>m.day>=day(start)&&m.day<=day(now)).map(m=>[m.day,m.name,m.rating,m.energy])):'')+
  '<p class="foot">Generated from self-reported records. Missing entries do not indicate absence of symptoms or missed medication. This is not a medical assessment, measured drug level, treatment recommendation, or prescription. Dates are shown in the device’s time zone. '+(input.includeNotes?'Personal notes included.':'Personal notes excluded by request.')+'</p></body></html>';
}
