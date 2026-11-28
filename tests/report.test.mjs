import test from 'node:test';import assert from 'node:assert/strict';
import {buildAppointmentReport,escapeHtml} from '../lib/report.ts';
test('report filters dates, escapes text and excludes notes by default',()=>{
 const now=new Date(2026,10,28,12),day='2026-11-28';
 const input={profile:null,doses:[],weights:[{id:1,weightLb:200,loggedAt:new Date(2026,0,1).toISOString()},{id:2,weightLb:199,loggedAt:now.toISOString()}],checkins:[{day,recordedAt:now.toISOString(),appetite:2,energy:3,symptoms:['Nausea'],notes:'<script>secret & notes</script>'}],days:30,includeNotes:false,now};
 const html=buildAppointmentReport(input);assert.ok(html.includes('1 weigh-ins'));assert.ok(!html.includes('200</td>'));assert.ok(!html.includes('secret'));assert.ok(html.includes('Nausea'));
 const withNotes=buildAppointmentReport({...input,includeNotes:true});assert.ok(withNotes.includes('&lt;script&gt;secret &amp; notes&lt;/script&gt;'));assert.ok(!withNotes.includes('<script>'));assert.equal(escapeHtml('"'), '&quot;');
});
