import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
} from '@playwright/test/reporter';

interface ReportEntry {
  moduleName: string;
  description: string;
  status: string;
  durationMs: number;
  failedStep?: string;
  screenshotDataUri?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripAnsi(value: string): string {
  const esc = String.fromCharCode(27);
  return value.replace(new RegExp(`${esc}\\[[0-9;]*m`, 'g'), '');
}

export default class SummaryReporter implements Reporter {
  private readonly entries: ReportEntry[] = [];
  private outputFile = path.resolve(process.cwd(), 'reports', 'test-summary-report.html');

  onBegin(_config: FullConfig, _suite: Suite): void {
    this.entries.length = 0;
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const titlePath = test.titlePath();
    // titlePath: ['', projectName, fileName, ...describeTitles, testTitle]
    const projectName = titlePath[1] || 'default';
    const describeTitles = titlePath.slice(3, -1).filter(Boolean);
    const moduleName =
      describeTitles.length > 0 ? `${projectName} / ${describeTitles.join(' > ')}` : projectName;

    const isFailure =
      result.status === 'failed' ||
      result.status === 'timedOut' ||
      result.status === 'interrupted';
    let failedStep: string | undefined;
    let screenshotDataUri: string | undefined;

    if (isFailure) {
      const failedStepObj = [...result.steps].reverse().find((s) => s.error);
      const rawError =
        failedStepObj?.error?.message ||
        result.error?.message ||
        result.errors.map((e) => e.message).filter(Boolean).join('\n') ||
        'Test failed';
      const stepPrefix = failedStepObj ? `Step: ${failedStepObj.title}\n` : '';
      failedStep = stripAnsi(`${stepPrefix}${rawError}`).trim();

      const screenshot = result.attachments.find(
        (a) => a.name === 'screenshot' || a.contentType?.startsWith('image/'),
      );
      if (screenshot?.path && fs.existsSync(screenshot.path)) {
        const base64 = fs.readFileSync(screenshot.path).toString('base64');
        screenshotDataUri = `data:${screenshot.contentType || 'image/png'};base64,${base64}`;
      } else if (screenshot?.body) {
        const base64 = screenshot.body.toString('base64');
        screenshotDataUri = `data:${screenshot.contentType || 'image/png'};base64,${base64}`;
      }
    }

    this.entries.push({
      moduleName,
      description: test.title,
      status: result.status,
      durationMs: result.duration,
      failedStep,
      screenshotDataUri,
    });
  }

  onEnd(result: FullResult): void {
    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });

    const passed = this.entries.filter((e) => e.status === 'passed').length;
    const failed = this.entries.filter((e) => e.status === 'failed' || e.status === 'timedOut').length;
    const skipped = this.entries.filter((e) => e.status === 'skipped').length;

    const rows = this.entries
      .map((entry) => {
        const isFail =
          entry.status === 'failed' ||
          entry.status === 'timedOut' ||
          entry.status === 'interrupted';
        const rowClass = isFail ? ' class="row-fail"' : '';
        const badgeClass =
          entry.status === 'passed'
            ? 'badge-pass'
            : entry.status === 'skipped'
              ? 'badge-skip'
              : 'badge-fail';

        const failureDetails =
          entry.failedStep || entry.screenshotDataUri
            ? `<div class="failure-box">
                ${entry.failedStep ? `<pre class="error-text">${escapeHtml(entry.failedStep)}</pre>` : ''}
                ${entry.screenshotDataUri ? `<a href="${entry.screenshotDataUri}" target="_blank"><img src="${entry.screenshotDataUri}" alt="Failure screenshot" class="thumb" /></a>` : ''}
               </div>`
            : '<span class="muted">—</span>';

        return `<tr${rowClass}>
          <td>${escapeHtml(entry.moduleName)}</td>
          <td>${escapeHtml(entry.description)}</td>
          <td><span class="badge ${badgeClass}">${escapeHtml(entry.status.toUpperCase())}</span></td>
          <td>${(entry.durationMs / 1000).toFixed(2)}s</td>
          <td>${failureDetails}</td>
        </tr>`;
      })
      .join('\n');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Test Execution Summary Report</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 24px; color: #1f2937; background: #f9fafb; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    .meta { margin-bottom: 18px; font-size: 14px; color: #4b5563; display: flex; gap: 16px; flex-wrap: wrap; }
    .meta span strong { color: #111827; }
    table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; text-align: left; vertical-align: top; font-size: 13px; }
    th { background: #f3f4f6; font-weight: 600; color: #374151; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; }
    .badge-pass { background: #dcfce7; color: #166534; }
    .badge-fail { background: #fee2e2; color: #991b1b; }
    .badge-skip { background: #fef3c7; color: #92400e; }
    tr.row-fail { background: #fef2f2; border-left: 4px solid #dc2626; }
    .muted { color: #9ca3af; }
    .failure-box { display: flex; flex-direction: column; gap: 8px; max-width: 520px; }
    .error-text { margin: 0; padding: 8px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px; white-space: pre-wrap; font-size: 12px; color: #7f1d1d; }
    .thumb { max-width: 260px; border: 1px solid #d1d5db; border-radius: 4px; }
  </style>
</head>
<body>
  <h1>Test Execution Summary Report</h1>
  <div class="meta">
    <span>Overall: <strong>${escapeHtml(result.status.toUpperCase())}</strong></span>
    <span>Total: <strong>${this.entries.length}</strong></span>
    <span>Passed: <strong>${passed}</strong></span>
    <span>Failed: <strong>${failed}</strong></span>
    <span>Skipped: <strong>${skipped}</strong></span>
    <span>Generated: <strong>${new Date().toISOString()}</strong></span>
  </div>
  <table>
    <thead>
      <tr>
        <th>Module Name</th>
        <th>Test Case Description</th>
        <th>Status</th>
        <th>Duration</th>
        <th>Failure Step &amp; Screenshot</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;

    fs.writeFileSync(this.outputFile, html, 'utf-8');
    console.log(`\nSummary report generated: ${this.outputFile}`);

    if (!process.env.CI) {
      openReportInBrowser(this.outputFile);
    }
  }
}

function openReportInBrowser(filePath: string): void {
  const command =
    process.platform === 'win32'
      ? 'cmd'
      : process.platform === 'darwin'
        ? 'open'
        : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', filePath] : [filePath];

  const child = spawn(command, args, {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
}
