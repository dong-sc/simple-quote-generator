import type { QuoteData } from '../types/quote';
import { CollapsibleFieldGroup } from './CollapsibleFieldGroup';
import { ImageFileInput } from './ImageFileInput';

interface IssuerSectionProps {
  data: QuoteData;
  onChange: (data: QuoteData) => void;
}

const signatureImageMaxWidth = 900;
const signatureImageMaxHeight = 360;
const logoImageMaxWidth = 720;
const logoImageMaxHeight = 360;

export function IssuerSection({ data, onChange }: IssuerSectionProps) {
  function update<K extends keyof QuoteData>(key: K, value: QuoteData[K]) {
    onChange({ ...data, [key]: value });
  }

  return (
    <section className="form-section">
      <h2>報價方資訊</h2>
      <div className="field-grid two-columns">
        <label>
          聯絡人 / 姓名
          <input
            value={data.issuerName}
            onChange={(event) => update('issuerName', event.target.value)}
          />
        </label>
        <label>
          公司名稱
          <input
            value={data.issuerCompany}
            onChange={(event) => update('issuerCompany', event.target.value)}
          />
        </label>
        <label>
          統編
          <input
            value={data.issuerTaxId}
            onChange={(event) => update('issuerTaxId', event.target.value)}
          />
        </label>
        <label>
          聯絡 Email
          <input
            type="email"
            value={data.issuerEmail}
            onChange={(event) => update('issuerEmail', event.target.value)}
          />
        </label>
        <label>
          聯絡電話
          <input
            value={data.issuerPhone}
            onChange={(event) => update('issuerPhone', event.target.value)}
          />
        </label>
        <CollapsibleFieldGroup title="LOGO、簽名檔、地址、網站">
          <div className="field-grid two-columns nested-field-grid">
            <div className="image-upload-card span-two">
              <ImageFileInput
                label="報價方 Logo"
                maxWidth={logoImageMaxWidth}
                maxHeight={logoImageMaxHeight}
                onImage={(dataUrl) => update('issuerLogoImage', dataUrl)}
              />
              <p className="upload-note">
                建議使用橫式或透明背景 Logo，系統會限制在預覽格內。
              </p>
              <div className="logo-upload-preview" aria-label="報價方 Logo 預覽">
                {data.issuerLogoImage ? (
                  <img src={data.issuerLogoImage} alt="報價方 Logo" />
                ) : (
                  <span>尚未上傳</span>
                )}
              </div>
              <button
                className="button quiet danger small"
                type="button"
                disabled={!data.issuerLogoImage}
                onClick={() => update('issuerLogoImage', '')}
              >
                移除 Logo
              </button>
            </div>
            <div className="signature-upload-card span-two">
              <ImageFileInput
                label="報價方簽名檔"
                maxWidth={signatureImageMaxWidth}
                maxHeight={signatureImageMaxHeight}
                onImage={(dataUrl) => update('issuerSignatureImage', dataUrl)}
              />
              <div className="signature-upload-preview" aria-label="報價方簽名預覽">
                {data.issuerSignatureImage ? (
                  <img src={data.issuerSignatureImage} alt="報價方簽名" />
                ) : (
                  <span>尚未上傳</span>
                )}
              </div>
              <button
                className="button quiet danger small"
                type="button"
                disabled={!data.issuerSignatureImage}
                onClick={() => update('issuerSignatureImage', '')}
              >
                移除簽名檔
              </button>
            </div>
            <label className="span-two">
              地址
              <input
                value={data.issuerAddress}
                onChange={(event) => update('issuerAddress', event.target.value)}
              />
            </label>
            <label className="span-two">
              網站
              <input
                value={data.issuerWebsite}
                onChange={(event) => update('issuerWebsite', event.target.value)}
              />
            </label>
          </div>
        </CollapsibleFieldGroup>
      </div>
    </section>
  );
}
