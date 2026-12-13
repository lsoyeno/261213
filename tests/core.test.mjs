// 핵심 정서 모델링 로직 단위 테스트: node tests/core.test.mjs
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const core = html.split('/* CORE-START */')[1].split('/* CORE-END */')[0];
const M = new Function(core + '; return {EMO_KEYS,EMO,featuresFrom,classify,topEmotion,probsToVA,quadrantOf,analyzeText,detectIncongruence,fuseVA,choosePersona,CRISIS_RE};')();
const SIM = {
  neutral:{}, joy:{ mouthSmileLeft:.78, mouthSmileRight:.74, cheekSquintLeft:.5, cheekSquintRight:.48, eyeSquintLeft:.3, eyeSquintRight:.3 },
  sad:{ mouthFrownLeft:.56, mouthFrownRight:.52, browInnerUp:.62, mouthPressLeft:.2, mouthPressRight:.2, eyeSquintLeft:.1, eyeSquintRight:.1 },
  surprise:{ jawOpen:.55, eyeWideLeft:.6, eyeWideRight:.6, browOuterUpLeft:.62, browOuterUpRight:.6, browInnerUp:.4 },
  anger:{ browDownLeft:.7, browDownRight:.7, noseSneerLeft:.45, noseSneerRight:.42, mouthPressLeft:.5, mouthPressRight:.5, eyeSquintLeft:.35, eyeSquintRight:.35 },
  fear:{ eyeWideLeft:.5, eyeWideRight:.5, browInnerUp:.55, mouthStretchLeft:.5, mouthStretchRight:.48, browOuterUpLeft:.2, browOuterUpRight:.2 },
};
let pass = 0, fail = 0; const out = [];
const ok = (c, msg) => { (c ? pass++ : fail++); out.push(`${c ? 'PASS' : 'FAIL'}  ${msg}`); };
out.push('## A. 표정 프리셋 → 6-class 분류 / VA 사분면');
const expQ = { joy:1, sad:3, surprise:1, anger:2, fear:2, neutral:4 };
for (const [k, bs] of Object.entries(SIM)) {
  const p = M.classify(M.featuresFrom(bs, null)); const top = M.topEmotion(p); const va = M.probsToVA(p); const q = M.quadrantOf(va.V, va.A);
  ok(top === k && q.id === expQ[k], `${k.padEnd(8)} → ${top} (p=${p[top].toFixed(3)}), V=${va.V.toFixed(2)} A=${va.A.toFixed(2)}, Q${q.id}`);
}
out.push('## B. 강도별 미소(부분 표정) 확률 변화');
for (const s of [0.05, 0.1, 0.2, 0.3, 0.5]) { const p = M.classify(M.featuresFrom({ mouthSmileLeft:s, mouthSmileRight:s }, null)); out.push(`      smile Δ=${s.toFixed(2)} → joy ${(p.joy*100).toFixed(1)}%, neutral ${(p.neutral*100).toFixed(1)}%`); }
out.push('## C. 기준선 보정 효과 (평소 미간이 찌푸려진 얼굴 browDown=0.35)');
{ const rest = { browDownLeft:.35, browDownRight:.35 };
  const p0 = M.classify(M.featuresFrom(rest, null)), p1 = M.classify(M.featuresFrom(rest, rest));
  ok(M.topEmotion(p0) === 'anger' && M.topEmotion(p1) === 'neutral', `보정 전 ${M.topEmotion(p0)} ${(p0[M.topEmotion(p0)]*100).toFixed(0)}% → 보정 후 ${M.topEmotion(p1)} ${(p1.neutral*100).toFixed(0)}%`); }
out.push('## D. 한국어 텍스트 정서 분석');
const T = [['요즘 너무 지치고 우울해', -1], ['나 완전 괜찮아, 아무렇지 않아', 1], ['내일 발표라 너무 긴장돼', -1], ['드디어 과제 다 끝냈어!', 1], ['괜찮지 않아', -1], ['안 좋아', -1], ['힘들지 않아', 1], ['시험 완전 망했어 최악이야', -1], ['합격했어 너무 행복해', 1], ['오늘 점심은 김밥', 0]];
for (const [t, sign] of T) { const a = M.analyzeText(t); const sg = a.conf ? Math.sign(a.v) : 0; ok(sg === sign, `"${t}" → V=${a.v.toFixed(2)} A=${a.a.toFixed(2)} conf=${a.conf.toFixed(2)} [${a.hits.map(h => h.word + (h.neg ? '¬' : '')).join(',')}]`); }
out.push('## E. 언어-비언어 불일치 탐지');
const vaOf = k => M.probsToVA(M.classify(M.featuresFrom(SIM[k], null))).V;
const C = [['sad', '나 완전 괜찮아, 아무렇지 않아', 'masking'], ['joy', '요즘 너무 지치고 우울해', 'smiling'], ['sad', '요즘 너무 지치고 우울해', 'congruent'], ['joy', '드디어 과제 다 끝냈어!', 'congruent'], ['neutral', '나 완전 괜찮아, 아무렇지 않아', 'congruent'], ['anger', '괜찮아', 'masking'], ['sad', '오늘 점심은 김밥', 'no-text-affect']];
for (const [f, t, exp] of C) { const r = M.detectIncongruence(vaOf(f), M.analyzeText(t)); ok(r.type === exp, `표정 ${f}(V=${vaOf(f).toFixed(2)}) + "${t}" → ${r.type}${r.gap != null ? ` (ΔV=${r.gap.toFixed(2)})` : ''}`); }
out.push('## F. 페르소나 선택');
const P = [[-0.6, -0.4, null, false, 'comfort'], [-0.5, 0.6, null, false, 'coach'], [0.7, 0.4, null, false, 'resonate'], [0.0, -0.4, null, false, 'energize'], [0.2, -0.2, null, false, 'companion'], [0.2, -0.2, { is:true }, false, 'deep'], [0.5, 0.3, null, true, 'safety']];
for (const [V, A, inc, cr, exp] of P) { const r = M.choosePersona(V, A, inc, cr); ok(r === exp, `V=${V} A=${A} inc=${!!(inc && inc.is)} crisis=${cr} → ${r}`); }
out.push('## G. 위기 표현 감지');
for (const [t, e] of [['그냥 사라지고 싶어', true], ['죽고 싶다', true], ['시험 때문에 죽겠다 ㅋㅋ', false], ['너무 피곤해', false]]) ok(M.CRISIS_RE.test(t) === e, `"${t}" → ${M.CRISIS_RE.test(t)}`);
console.log(out.join('\n')); console.log(`\n결과: ${pass} PASS / ${fail} FAIL (총 ${pass + fail})`);
process.exit(fail ? 1 : 0);
