import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const url = pathToFileURL(resolve('dist/persian-sort-contract.html')).href;
test.beforeEach(async({page})=>{
  const external:string[] = [];
  const errors:string[] = [];
  page.on('request',req=>{ if(/^https?:\/\//.test(req.url())) external.push(req.url()); });
  page.on('pageerror',err=>errors.push(err.message));
  await page.context().setOffline(true);
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'ترتیب درست؛ رکورد کامل.' })).toBeVisible();
  expect(await page.locator('html').getAttribute('dir')).toBe('rtl');
  expect(await page.locator('html').getAttribute('lang')).toBe('fa');
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
test('positive control, stable IDs on every page, and responsive fit', async({page})=>{
  await page.getByTestId('consistent').click();
  await expect(page.getByTestId('status')).toHaveText('PASS');
  await expect(page.getByTestId('received')).toHaveText('16/16');
  await expect(page.getByTestId('unique')).toHaveText('16');
  await expect(page.getByTestId('duplicate-count')).toHaveText('0');
  await expect(page.getByTestId('missing-count')).toHaveText('0');
  const actual = page.getByRole('region', {name:'پاسخ API آزمایشی'});
  const ids:string[]=[];
  for(let i=0;i<4;i++) {
    await expect(page.getByTestId('page-index')).toHaveText(`${i+1} / 4`);
    ids.push(...await actual.locator('td:nth-child(3)').allTextContents());
    if(i<3) await page.getByRole('button',{name:'صفحه بعد'}).click();
  }
  expect(ids).toEqual(['C01','C02','C03','C04','C05','C06','C07','C08','C11','C09','C10','C12','C13','C14','C15','C16']);
  await expect(page.getByRole('button',{name:'صفحه بعد'})).toBeDisabled();
  const dims=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  expect(dims.scroll).toBeLessThanOrEqual(dims.w);
});
test('locale drift counts still match, but audit finds exact duplicate and missing IDs', async({page})=>{
  await expect(page.getByTestId('locale-drift')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('status')).toHaveText('FAIL');
  await expect(page.getByTestId('received')).toHaveText('16/16');
  await expect(page.getByTestId('unique')).toHaveText('15');
  await expect(page.getByTestId('duplicate-count')).toHaveText('1');
  await expect(page.getByTestId('missing-count')).toHaveText('1');
  await expect(page.locator('.metrics article').nth(2)).toContainText('C04');
  await expect(page.locator('.metrics article').nth(3)).toContainText('C11');
  await page.getByRole('button',{name:'صفحه بعد'}).click();
  await expect(page.getByRole('region',{name:'پاسخ API آزمایشی'})).toContainText('code unit + ID');
  await page.getByRole('button',{name:'صفحه بعد'}).click();
  await expect(page.getByRole('region',{name:'پاسخ API آزمایشی'}).locator('tr.duplicate')).toContainText('C04');
});
test('code-unit-only has coverage pass but order fail, not a missing-row bug', async({page})=>{
  await page.getByTestId('code-unit-only').click();
  await expect(page.getByTestId('status')).toHaveText('FAIL');
  await expect(page.getByTestId('unique')).toHaveText('16');
  await expect(page.getByTestId('duplicate-count')).toHaveText('0');
  await expect(page.getByTestId('missing-count')).toHaveText('0');
  await expect(page.getByTestId('coverage')).toContainText('درست');
  await expect(page.getByTestId('order')).toContainText('خطا');
});
test('tie drift and keyboard scenario control', async({page})=>{
  const button = page.getByTestId('tie-drift');
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('status')).toHaveText('FAIL');
  await expect(page.locator('.metrics article').nth(2)).toContainText('C04');
  await expect(page.locator('.metrics article').nth(3)).toContainText('C07');
  await page.getByRole('button',{name:'صفحه بعد'}).click();
  await expect(page.getByRole('region',{name:'پاسخ API آزمایشی'}).locator('tr.duplicate')).toContainText('C04');
});
test('page size change resets view, tail page is reachable and details open without overflow', async({page})=>{
  await page.getByTestId('consistent').click();
  await page.getByRole('button',{name:'صفحه بعد'}).click();
  await page.getByRole('combobox',{name:'تعداد در صفحه'}).selectOption('5');
  await expect(page.getByTestId('page-index')).toHaveText('1 / 4');
  for(let i=0;i<3;i++) await page.getByRole('button',{name:'صفحه بعد'}).click();
  await expect(page.getByRole('region',{name:'پاسخ API آزمایشی'}).locator('tbody tr')).toHaveCount(1);
  await expect(page.getByRole('region',{name:'پاسخ API آزمایشی'}).locator('tbody tr')).toContainText('C16');
  await page.locator('summary').click();
  await expect(page.locator('.trace li')).toHaveCount(4);
  const dims=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
  expect(dims.scroll).toBeLessThanOrEqual(dims.w);
});
