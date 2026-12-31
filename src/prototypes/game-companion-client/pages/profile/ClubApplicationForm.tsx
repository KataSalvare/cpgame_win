import { type ChangeEvent, type ReactNode } from 'react'
import { emptyClubApplication } from './profileUtils'

function ApplicationSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="club-onboarding-section"><h3>{title}</h3><div className="club-onboarding-section__fields">{children}</div></section>
}

function ApplicationTextField({ label, value, onChange, type = 'text', required = false, min }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string }) {
  return <label className="club-onboarding-field"><span>{label}{required && <span className="club-onboarding-required" aria-hidden="true">*</span>}</span><input type={type} min={min} value={value} placeholder="请输入" onChange={(event) => onChange(event.target.value)} /></label>
}

function ApplicationFileField({ label, value, onChange, accept, required = false, description, allowedExtensions, maxSizeBytes, onInvalidFile }: { label: string; value: string; onChange: (value: string) => void; accept: string; required?: boolean; description?: string; allowedExtensions?: string[]; maxSizeBytes?: number; onInvalidFile?: (message: string) => void }) {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const extension = file.name.split('.').pop()?.toLocaleLowerCase() ?? ''
    if (allowedExtensions && !allowedExtensions.includes(extension)) {
      input.value = ''
      onInvalidFile?.(`${label}仅支持${allowedExtensions.join('/')}格式。`)
      return
    }
    if (maxSizeBytes !== undefined && file.size > maxSizeBytes) {
      input.value = ''
      onInvalidFile?.(`${label}单个文件大小不能超过20MB。`)
      return
    }
    onChange(file.name)
  }
  return <label className="club-onboarding-field"><span>{label}{required && <span className="club-onboarding-required" aria-hidden="true">*</span>}</span><span className={`club-onboarding-file${value ? ' has-file' : ''}`}><span className="club-onboarding-file__name">{value || '请选择'}</span><span className="club-onboarding-file__action">浏览</span><input type="file" accept={accept} aria-label={label} onChange={handleFileChange} /></span>{description && <small className="club-onboarding-field__description">{description}</small>}</label>
}

export function ClubApplicationForm({ clubApplication, setClubApplication, onNotify, submitApplication }: { submitApplication: (event: React.FormEvent<HTMLFormElement>) => void; clubApplication: typeof emptyClubApplication; setClubApplication: React.Dispatch<React.SetStateAction<typeof emptyClubApplication>>; onNotify: (message: string) => void }) {
  return <form id="onboarding-application" className="club-onboarding-form" noValidate onSubmit={submitApplication}>
    <ApplicationSection title="经营主体">
      <ApplicationTextField label="经营主体名称" value={clubApplication.entityName} required onChange={(value) => setClubApplication((current) => ({ ...current, entityName: value }))} />
      <ApplicationTextField label="法人手机号" value={clubApplication.legalPhone} required type="tel" onChange={(value) => setClubApplication((current) => ({ ...current, legalPhone: value }))} />
      <ApplicationFileField label="入驻申请表" value={clubApplication.applicationForm} description="仅支持PDF格式，需加盖公章，单个文件大小限制≤20MB" required accept=".pdf" allowedExtensions={['pdf']} maxSizeBytes={20 * 1024 * 1024} onInvalidFile={(message) => onNotify(message)} onChange={(value) => setClubApplication((current) => ({ ...current, applicationForm: value }))} />
      <ApplicationFileField label="营业执照" value={clubApplication.businessLicense} description="上传营业执照原件，需完整展示执照边框，文字、印章等清晰、无遮挡、无反光，支持jpg/jpeg/png" required accept=".jpg,.jpeg,.png" allowedExtensions={['jpg', 'jpeg', 'png']} onChange={(value) => setClubApplication((current) => ({ ...current, businessLicense: value }))} />
      <ApplicationFileField label="法人身份证（人像面）" value={clubApplication.legalIdFront} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, legalIdFront: value }))} />
      <ApplicationFileField label="法人身份证（国徽面）" value={clubApplication.legalIdBack} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, legalIdBack: value }))} />
      <ApplicationFileField label="授权委托书" value={clubApplication.authorizationLetter} accept=".pdf,.doc,.docx" onChange={(value) => setClubApplication((current) => ({ ...current, authorizationLetter: value }))} />
      <ApplicationFileField label="服务价目表" value={clubApplication.servicePriceList} accept=".pdf,.xls,.xlsx,.doc,.docx" onChange={(value) => setClubApplication((current) => ({ ...current, servicePriceList: value }))} />
      <ApplicationFileField label="售后服务标准" value={clubApplication.afterSalesStandard} accept=".pdf,.doc,.docx" onChange={(value) => setClubApplication((current) => ({ ...current, afterSalesStandard: value }))} />
    </ApplicationSection>
    <ApplicationSection title="俱乐部信息">
      <ApplicationTextField label="俱乐部名称" value={clubApplication.clubName} required onChange={(value) => setClubApplication((current) => ({ ...current, clubName: value }))} />
      <ApplicationTextField label="当月流水（元）" value={clubApplication.monthlyTurnover} required type="number" min="0" onChange={(value) => setClubApplication((current) => ({ ...current, monthlyTurnover: value }))} />
      <ApplicationTextField label="店长姓名" value={clubApplication.managerName} required onChange={(value) => setClubApplication((current) => ({ ...current, managerName: value }))} />
      <ApplicationTextField label="店长手机号" value={clubApplication.managerPhone} required type="tel" onChange={(value) => setClubApplication((current) => ({ ...current, managerPhone: value }))} />
      <ApplicationTextField label="店长微信" value={clubApplication.managerWeChat} required onChange={(value) => setClubApplication((current) => ({ ...current, managerWeChat: value }))} />
      <ApplicationFileField label="店长身份证（人像面）" value={clubApplication.managerIdFront} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, managerIdFront: value }))} />
      <ApplicationFileField label="店长身份证（国徽面）" value={clubApplication.managerIdBack} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, managerIdBack: value }))} />
    </ApplicationSection>
  </form>
}
