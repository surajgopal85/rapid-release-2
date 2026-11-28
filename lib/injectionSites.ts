// Descriptive choices for already-administered injections, not advice about where to inject.
export const INJECTION_SITES = ['Abdomen · left','Abdomen · right','Thigh · left','Thigh · right','Upper arm · left','Upper arm · right','Other'];
export function supportsSite(form: string | null) { return form === 'Weekly shot' || form === 'Compounded vial'; }
export function validSite(site: string | null | undefined, form: string | null) {
  return site == null || (supportsSite(form) && INJECTION_SITES.includes(site));
}
