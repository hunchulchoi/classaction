/**
 * 데모 페이지용 개인정보/사업자정보 마스킹 유틸리티
 */

/**
 * 인명(대표자명 등) 마스킹
 * 2글자: 홍*
 * 3글자: 홍*동
 * 4글자 이상: 홍**순
 */
export function maskName(name?: string | null): string {
  if (!name) return ''
  const trimmed = name.trim()
  if (trimmed.length <= 1) return trimmed
  if (trimmed.length === 2) return `${trimmed[0]}*`
  return `${trimmed[0]}${'*'.repeat(trimmed.length - 2)}${trimmed[trimmed.length - 1]}`
}

/**
 * 전화번호 마스킹
 * 02-3476-6002 -> 02-****-6002
 * 010-1234-5678 -> 010-****-5678
 * 1588-1234 -> 1588-****
 */
export function maskPhone(phone?: string | null): string {
  if (!phone) return ''
  const trimmed = phone.trim()
  const parts = trimmed.split('-')
  if (parts.length === 3) {
    return `${parts[0]}-${'*'.repeat(parts[1].length)}-${parts[2]}`
  }
  if (parts.length === 2) {
    return `${parts[0]}-${'*'.repeat(parts[1].length)}`
  }
  // 하이픈 없는 경우 또는 기타 형식
  if (trimmed.length >= 7) {
    const midStart = Math.floor(trimmed.length / 3)
    const midEnd = Math.floor((trimmed.length * 2) / 3)
    return `${trimmed.slice(0, midStart)}${'*'.repeat(midEnd - midStart)}${trimmed.slice(midEnd)}`
  }
  return trimmed
}

/**
 * 사업자등록번호 마스킹
 * 214-88-75769 -> 214-88-*****
 */
export function maskBusinessNumber(num?: string | null): string {
  if (!num) return ''
  const cleaned = num.trim().replace(/[^0-9]/g, '')
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 5)}-*****`
  }
  const parts = num.trim().split('-')
  if (parts.length === 3) {
    return `${parts[0]}-${parts[1]}-${'*'.repeat(parts[2].length)}`
  }
  return num
}

/**
 * 주소 마스킹
 * 시/도/구/군/도로명/동까지만 노출하고 상세번지 및 건물/호수 등은 마스킹
 */
export function maskAddress(address?: string | null): string {
  if (!address) return ''
  const trimmed = address.trim()

  // 1. 쉼표(,)가 있는 경우 상세 주소 앞까지만 두고 뒤는 마스킹
  // 예: "서울특별시 서초구 남부순환로 2583, 7층(안내), 8층(서초동, 서희타워)"
  // -> "서울특별시 서초구 남부순환로 **** (상세주소 마스킹)"
  // 정규식으로 번지수(숫자 또는 숫자-숫자) 이후를 마스킹
  const roadMatch = trimmed.match(/^([가-힣\w\s]+(?:로|길|동|읍|면|리|가))\s+(\d+(?:-\d+)?)(.*)$/)
  if (roadMatch) {
    const prefix = roadMatch[1]
    return `${prefix} ****`
  }

  // 쉼표 기준 분리
  if (trimmed.includes(',')) {
    const main = trimmed.split(',')[0].trim()
    const mainRoadMatch = main.match(/^([가-힣\w\s]+(?:로|길|동|읍|면|리|가))\s+(.*)$/)
    if (mainRoadMatch) {
      return `${mainRoadMatch[1]} ****`
    }
    return `${main} ****`
  }

  // 끝자리 숫자 또는 상세 마스킹
  return trimmed.replace(/\d+/g, '***')
}

/**
 * 임의 텍스트(예: 법인 고지 문구) 내의 전화번호, 주소 번지 등 마스킹
 */
export function maskText(text?: string | null): string {
  if (!text) return ''
  // 전화번호/팩스 패턴 마스킹: 0\d{1,2}-\d{3,4}-\d{4}
  let res = text.replace(/(0\d{1,2})-(\d{3,4})-(\d{4})/g, (_match, p1, p2, p3) => `${p1}-${'*'.repeat(p2.length)}-${p3}`)
  // 도로명 뒤 번지수 마스킹
  res = res.replace(/([가-힣]+(?:로|길))\s+(\d+(?:-\d+)?)/g, '$1 ****')
  // 층수/호수 마스킹
  res = res.replace(/\d+층/g, '**층')
  return res
}
