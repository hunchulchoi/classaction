export function DemoNotice({ placement }: { placement: 'header' | 'footer' }) {
  return (
    <p className={`demo-notice demo-notice--${placement}`} role="note">
      <span>데모용 페이지입니다. 실제 법률 상담·사건 접수는</span>
      {' '}
      <a href="https://www.jihyanglaw.com/" target="_blank" rel="noopener noreferrer">
        법무법인 지향 공식 홈페이지
      </a>
      <span>를 이용해 주세요.</span>
    </p>
  )
}
