import { toolConfig } from '../tool.config';

// 頁首只放工具名與標題；用法收在頁尾的「使用說明與常見問題」。
export function Header() {
  return (
    <header className="cw-hero cw-shell">
      <p className="cw-tool">
        <img src="/identity/logo.svg" alt="" width="28" height="28" />
        <span>{toolConfig.name}</span>
      </p>
      <h1>{toolConfig.title}</h1>
    </header>
  );
}
