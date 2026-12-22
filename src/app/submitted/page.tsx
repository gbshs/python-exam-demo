import SubmittedScreen from "@/components/design/SubmittedScreen";

export default function SubmittedPage() {
  // 제출 시각은 SubmittedScreen이 마운트될 때 SubmittedScreen 내부에서 표시
  // submittedAt은 examStore에서 가져올 수 있으나,
  // SubmittedScreen은 서버 컴포넌트로 유지해도 무방하므로 기본값 사용
  return <SubmittedScreen />;
}
