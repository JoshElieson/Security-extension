import type { FormFinding, RiskLevel } from '../types';



type FormBase = Pick<

  FormFinding,

  | 'hasPasswordField'

  | 'hasFileUpload'

  | 'hasEmailField'

  | 'submitsToThirdParty'

  | 'isSecureAction'

  | 'hiddenInputCount'

>;



export function assessFormRisk(form: FormBase): { formType: string; riskLevel: RiskLevel } {

  let formType = 'General';

  if (form.hasPasswordField) formType = 'Login / Authentication';

  else if (form.hasFileUpload) formType = 'File upload';

  else if (form.hasEmailField) formType = 'Contact / Email';



  let score = 0;

  if (form.hasPasswordField) score += 3;

  if (form.hasFileUpload) score += 2;

  if (form.submitsToThirdParty) score += 4;

  if (!form.isSecureAction) score += 3;

  if ((form.hiddenInputCount ?? 0) > 3) score += 1;



  let riskLevel: RiskLevel = 'low';

  if (score >= 6) riskLevel = 'critical';

  else if (score >= 4) riskLevel = 'high';

  else if (score >= 2) riskLevel = 'medium';



  return { formType, riskLevel };

}

