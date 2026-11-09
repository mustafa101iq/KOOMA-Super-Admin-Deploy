/** Temporarily disabled by team decision. Do not poll network telemetry endpoints. */
export function CompanyNetworkPanel({companyId,token}:{companyId:string;token:string}){
  void companyId;void token;
  return <div style={{padding:'14px 0',color:'var(--muted,#687789)',fontSize:'.9rem'}}>
    مراقبة MikroTik مؤجّلة لمرحلة مستقبلية حسب خطة الفريق. معلومات الاشتراك والأبراج المسجلة تبقى ضمن ملف الشركة.
  </div>;
}
