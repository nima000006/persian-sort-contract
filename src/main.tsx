import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { inspectScenario, ROWS, locale, supported, type Page, type Policy, type Scenario } from './contract.ts';
import './style.css';

const SCENARIOS: readonly { key: Scenario; title: string; tag: string; detail: string }[] = [
  { key: 'consistent', title: 'قرارداد یکسان', tag: 'Stable', detail: 'همهٔ درخواست‌ها: ترتیب فارسی و شناسهٔ ثابت' },
  { key: 'code-unit-only', title: 'ترتیب پیش‌فرض', tag: 'Code unit', detail: 'همهٔ صفحات یکسان‌اند، اما ترتیب فارسی نیست.' },
  { key: 'locale-drift', title: 'تغییر ترتیب بین صفحات', tag: 'Locale drift', detail: 'صفحهٔ اول فارسی؛ از صفحهٔ دوم ترتیب پیش‌فرض' },
  { key: 'tie-drift', title: 'تغییر ترتیب نام‌های برابر', tag: 'Tie drift', detail: 'ترتیب شناسهٔ نام‌های برابر از صفحهٔ دوم معکوس می‌شود.' },
];
const policy: Record<Policy, string> = {
  'fa-id': 'fa + ID ↑', 'code-unit': 'code unit + ID ↑', 'fa-reverse-id': 'fa + ID ↓',
};
function Ids({ ids }: { ids: string[] }) {
  return ids.length ? <span className="ids" dir="ltr">{ids.join(' · ')}</span> : <span className="none">هیچ</span>;
}
function PageTable({ page, expected, duplicateIds, label }: {
  page: Page; expected: Page; duplicateIds: string[]; label: string;
}) {
  return <section className="page-card" aria-label={label}>
    <header className="table-head">
      <h3>{label}</h3>
      <code className="policy" dir="ltr">{policy[page.policy]}</code>
    </header>
    <table>
      <thead><tr><th scope="col">ردیف</th><th scope="col">نام</th><th scope="col">شناسه</th><th scope="col">وضعیت</th></tr></thead>
      <tbody>{page.rows.map((row, i) => {
        const duplicate = duplicateIds.includes(row.id);
        const mismatch = expected.rows[i]?.id !== row.id;
        return <tr key={row.id} className={duplicate ? 'duplicate' : mismatch ? 'mismatch' : ''}>
          <td className="num">{page.offset + i + 1}</td>
          <td>{row.name}</td>
          <td><code dir="ltr">{row.id}</code></td>
          <td><span className={duplicate ? 'marker bad' : mismatch ? 'marker warn' : 'marker good'}>{duplicate ? 'تکراری' : mismatch ? 'جابجا' : 'درست'}</span></td>
        </tr>;
      })}</tbody>
    </table>
  </section>;
}
function App() {
  const [scenario, setScenario] = useState<Scenario>('locale-drift');
  const [pageSize, setPageSize] = useState(4);
  const [pageIndex, setPageIndex] = useState(0);
  const [lang, setLang] = useState<'fa' | 'en'>('fa');
  const { actualPages, expectedPages, audit } = inspectScenario(ROWS, pageSize, scenario);
  const title = SCENARIOS.find(s => s.key === scenario)!;
  const unique = new Set(audit.actual).size;
  const page = actualPages[pageIndex];
  const expected = expectedPages[pageIndex];
  const status = supported && audit.pass ? 'PASS' : 'FAIL';
  return <main className="workspace">
    <header className="hero">
      <div className="eyebrow"><span className="logo" aria-hidden="true">پ</span><span lang="en" dir="ltr">PERSIAN SORT CONTRACT</span><span className="badge">آزمایشگاه آفلاین</span></div>
      <h1>ترتیب درست؛ <span>رکورد کامل.</span></h1>
      <p>اگر قرارداد مرتب‌سازی در درخواست‌های صفحه‌بندی تغییر کند، حتی زمانی که تعداد سطرها درست است، ممکن است یک مشتری دو بار نمایش داده شود و مشتری دیگری ناپدید شود.</p>
      <div className="meta"><span>دادهٔ ساختگی · ۱۶ رکورد</span><span dir="ltr">Intl.Collator('fa-IR') · {locale}</span><span>بدون اتصال شبکه</span></div>
    </header>
    {!supported && <p role="alert" className="warning">این مرورگر locale فارسی را پشتیبانی نمی‌کند؛ نتیجهٔ مثبت معتبر نیست.</p>}
    <section className="panel" aria-labelledby="scenario-heading">
      <div className="section-title"><div><p className="step">01 / SCENARIO</p><h2 id="scenario-heading">سناریوی درخواست‌ها</h2></div>
        <label className="page-size">تعداد در صفحه <select aria-label="تعداد در صفحه" value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPageIndex(0); }}>
          {[3,4,5,8].map(n => <option key={n}>{n}</option>)}
        </select></label>
      </div>
      <div className="scenarios" role="group" aria-labelledby="scenario-heading">
        {SCENARIOS.map(s => <button key={s.key} data-testid={s.key} type="button" aria-pressed={scenario === s.key} onClick={() => {setScenario(s.key);setPageIndex(0);}}>
          <span className="scenario-tag" dir="ltr">{s.tag}</span><strong>{s.title}</strong><span>{s.detail}</span>
        </button>)}
      </div>
    </section>
    <section className="panel audit" aria-label="نتیجهٔ بررسی">
      <div className="section-title"><div><p className="step">02 / CONTRACT</p><h2>بررسی کل صفحات</h2></div><output data-testid="status" aria-live="polite" className={status === 'PASS' ? 'status pass' : 'status fail'}>{status}</output></div>
      <div className="metrics" aria-live="polite">
        <article><span>سطرهای دریافتی</span><strong data-testid="received">{audit.actual.length}/{ROWS.length}</strong><small>شمار سطرها به تنهایی کافی نیست.</small></article>
        <article><span>شناسه‌های یکتا</span><strong data-testid="unique">{unique}</strong><small>{audit.coveragePass ? 'پوشش کامل' : 'پوشش ناقص'}</small></article>
        <article className={audit.duplicates.length ? 'flag' : ''}><span>تکراری</span><strong data-testid="duplicate-count">{audit.duplicates.length}</strong><Ids ids={audit.duplicates}/></article>
        <article className={audit.missing.length ? 'flag' : ''}><span>جاافتاده</span><strong data-testid="missing-count">{audit.missing.length}</strong><Ids ids={audit.missing}/></article>
      </div>
      <div className="audit-line">
        <span data-testid="coverage" className={audit.coveragePass ? 'good' : 'bad'}>پوشش: {audit.coveragePass ? 'درست' : 'خطا'}</span>
        <span data-testid="order" className={audit.orderPass ? 'good' : 'bad'}>ترتیب: {audit.orderPass ? 'درست' : 'خطا'} ({audit.mismatches.length})</span>
        <span>شناسهٔ ناشناخته: <Ids ids={audit.unexpected}/></span>
      </div>
      <p className="explanation">{title.detail} {audit.coveragePass && !audit.orderPass ? 'تمام شناسه‌ها حاضرند؛ تنها قرارداد ترتیب نقض شده.' : !audit.coveragePass ? 'با وجود شمار سطرهای کامل، پوشش شناسه‌ها خطا دارد.' : 'شناسه‌های مورد انتظار دقیقاً یک‌بار و با ترتیب مشخص دیده می‌شوند.'}</p>
    </section>
    <section className="panel">
      <div className="section-title"><div><p className="step">03 / TRACE</p><h2>ردیابی صفحه‌ها</h2></div>
        <nav className="pagination" aria-label="صفحه‌ها">
          <button type="button" aria-label="صفحه قبل" disabled={pageIndex===0} onClick={()=>setPageIndex(p=>p-1)}>→</button>
          <span data-testid="page-index">{pageIndex + 1} / {actualPages.length}</span>
          <button type="button" aria-label="صفحه بعد" disabled={pageIndex===actualPages.length-1} onClick={()=>setPageIndex(p=>p+1)}>←</button>
        </nav>
      </div>
      <div className="tables"><PageTable page={expected} expected={expected} duplicateIds={[]} label="ترتیب مورد انتظار"/>
        <PageTable page={page} expected={expected} duplicateIds={audit.duplicates} label="پاسخ API آزمایشی"/></div>
      <details>
        <summary>مشاهدهٔ تمامی شناسه‌ها و سیاست هر صفحه</summary>
        <ol className="trace">{actualPages.map((p,i)=><li key={i}><span>صفحه {i+1}</span><code dir="ltr">{policy[p.policy]}</code><Ids ids={p.rows.map(r=>r.id)}/></li>)}</ol>
        <p>ترتیب مرجع: <Ids ids={audit.expected}/></p>
      </details>
    </section>
    <footer><p>این آزمایشگاه صرفاً دادهٔ ساختگی و API شبیه‌سازی‌شده دارد؛ پایگاه‌داده، شبکه یا سرویس واقعی آزمایش نشده است. ترتیب مرجع قرارداد نمونه است، نه تعریف جهانی ترتیب تمام متن‌های فارسی.</p>
      <button type="button" className="about" aria-expanded={lang==='en'} onClick={()=>setLang(lang==='fa'?'en':'fa')}>English notes {lang==='en'?'−':'+'}</button>
      {lang==='en' && <p dir="ltr" lang="en">A fixed synthetic dataset demonstrates code-unit versus Persian collation and deterministic ID tie-breaking. Offset pagination requires one consistent ordering across requests; the audit checks full IDs and order, not row totals. No database or live API was tested.</p>}
    </footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App />);
