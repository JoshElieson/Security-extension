import type { FormFinding, ScriptFinding, TimelineEvent } from '../shared/types';
import { createTimelineEvent } from '../shared/types';
import { isSecureUrl, isThirdParty } from '../shared/domains';
import { assessFormRisk } from '../shared/scoring/form-risk';

const PAYMENT_FIELD_PATTERN =
  /card|cvv|cvc|cc-num|credit|billing|iban|account.?num|routing/i;

export function scanScripts(pageOrigin: string): ScriptFinding[] {
  return Array.from(document.querySelectorAll('script')).map((script) => {
    const src = script.getAttribute('src');
    return {
      src,
      isThirdParty: src ? isThirdParty(pageOrigin, src) : false,
      async: script.async,
      type: script.type || undefined,
    };
  });
}

function classifyInput(input: HTMLInputElement): string {
  const type = (input.type || 'text').toLowerCase();
  if (type === 'password') return 'password';
  if (type === 'file') return 'file';
  if (type === 'email') return 'email';
  if (type === 'hidden') return 'hidden';
  const meta = `${input.name} ${input.id} ${input.autocomplete}`.toLowerCase();
  if (PAYMENT_FIELD_PATTERN.test(meta)) return 'payment';
  if (/user|login|signin/.test(meta) && type === 'text') return 'username';
  return type;
}

function scanFormElement(form: HTMLFormElement, pageOrigin: string, inIframe: boolean): FormFinding {
  const action = form.getAttribute('action') || window.location.href;
  const method = (form.getAttribute('method') || 'GET').toUpperCase();
  const fieldTypes: string[] = [];
  let hasPasswordField = false;
  let hasFileUpload = false;
  let hasEmailField = false;
  let hasPaymentLikeField = false;
  let hiddenInputCount = 0;

  form.querySelectorAll('input, select, textarea').forEach((el) => {
    if (el instanceof HTMLInputElement) {
      const kind = classifyInput(el);
      if (kind === 'hidden') hiddenInputCount += 1;
      if (kind === 'password') hasPasswordField = true;
      if (kind === 'file') hasFileUpload = true;
      if (kind === 'email') hasEmailField = true;
      if (kind === 'payment') hasPaymentLikeField = true;
      if (!fieldTypes.includes(kind)) fieldTypes.push(kind);
    } else if (!fieldTypes.includes(el.tagName.toLowerCase())) {
      fieldTypes.push(el.tagName.toLowerCase());
    }
  });

  let actionUrl = action;
  try {
    actionUrl = new URL(action, window.location.href).href;
  } catch {
    actionUrl = action;
  }

  const base = {
    action: actionUrl,
    method,
    fieldTypes,
    submitsToThirdParty: isThirdParty(pageOrigin, actionUrl),
    hasPasswordField,
    hasFileUpload,
    hasEmailField,
    hasPaymentLikeField,
    isSecureAction: isSecureUrl(actionUrl),
    hiddenInputCount,
    inIframe,
    isLoginLike:
      hasPasswordField && (hasEmailField || fieldTypes.includes('username') || fieldTypes.includes('text')),
  };

  const { formType, riskLevel } = assessFormRisk(base);
  return { ...base, formType, riskLevel };
}

function scanFormsInDocument(doc: Document, pageOrigin: string, inIframe: boolean): FormFinding[] {
  return Array.from(doc.querySelectorAll('form')).map((form) =>
    scanFormElement(form, pageOrigin, inIframe),
  );

}

export function scanForms(pageOrigin: string): { forms: FormFinding[]; timeline: TimelineEvent[] } {
  const timeline: TimelineEvent[] = [];
  const forms = scanFormsInDocument(document, pageOrigin, false);

  for (const iframe of document.querySelectorAll('iframe')) {
    try {
      const doc = iframe.contentDocument;
      if (doc) forms.push(...scanFormsInDocument(doc, pageOrigin, true));
    } catch {
      // Cross-origin iframe — not accessible (same-origin policy).
    }
  }

  for (const form of forms) {
    const sensitive =
      form.hasPasswordField ||
      form.hasPaymentLikeField ||
      form.hasFileUpload ||
      form.submitsToThirdParty;
    if (sensitive) {
      timeline.push(
        createTimelineEvent(
          'form',
          form.isLoginLike ? 'Login form detected' : 'Sensitive form detected',
          form.action,
        ),
      );
    }
  }

  return { forms, timeline };
}

export function getPageOrigin(): string {
  return window.location.origin;
}

export function getPageUrl(): string {
  return window.location.href;
}
