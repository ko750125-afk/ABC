import "@fontsource/jua";
import "@fontsource-variable/nunito";
import "@fontsource-variable/noto-sans-kr";
import "./style.css";
export const metadata = {
  title: "ABC 아일랜드 · 첫 번째 모험",
  description: "루미와 코코의 영어 모험",
  icons: { icon: "/art/egg.webp" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
